import type { PlanRow } from './commercialPlan';
import { commercialEffort, workingDaysInMonth } from './commercialEfficiency';
import { campaignEffort, withCampaignPremises, type CampaignBenchmarks } from './campaignBenchmarks';
import { ORIGIN_LABELS, originSplitForMonth, type AnnualSettings } from './commercialTopDown';

export interface OriginConversionSpec {
  index: number;
  label: string;
  path: string;
  usesFreetrial: boolean;
  /** Campanhas convertem a partir de leads, pelas médias do Histórico de Campanhas. */
  usesLeads: boolean;
}

/**
 * Novo · Sem campanha usa a régua Freetrial → venda; Novo · Campanha usa
 * Lead → venda com as médias do Histórico de Campanhas. As demais origens
 * continuam visíveis, mas não são convertidas artificialmente em volume.
 */
export const ORIGIN_CONVERSION_SPECS: readonly OriginConversionSpec[] = [
  { index: 0, label: ORIGIN_LABELS[0], path: 'Campanha → Lead → venda', usesFreetrial: false, usesLeads: true },
  { index: 1, label: ORIGIN_LABELS[1], path: 'Freetrial → WhatsApp → venda', usesFreetrial: true, usesLeads: false },
  { index: 2, label: ORIGIN_LABELS[2], path: 'Recuperação de cliente', usesFreetrial: false, usesLeads: false },
  { index: 3, label: ORIGIN_LABELS[3], path: 'Base existente → expansão', usesFreetrial: false, usesLeads: false },
  { index: 4, label: ORIGIN_LABELS[4], path: 'Base existente → Time Financeiro', usesFreetrial: false, usesLeads: false },
  { index: 5, label: ORIGIN_LABELS[5], path: 'Parceria → venda', usesFreetrial: false, usesLeads: false },
];

export interface OriginConversionMonth {
  month: string;
  originIndex: number;
  origin: string;
  path: string;
  usesFreetrial: boolean;
  usesLeads: boolean;
  mrr: number;
  sharePct: number | null;
  /** Vendas ÷ Freetrials ou vendas ÷ leads, conforme o caminho da origem. */
  conversionPct: number | null;
  sales: number | null;
  freetrials: number | null;
  freetrialsPerDay: number | null;
  leads: number | null;
  cpl: number | null;
  investment: number | null;
  workingDays: number;
}

export interface OriginConversionSummary {
  originIndex: number;
  origin: string;
  path: string;
  usesFreetrial: boolean;
  usesLeads: boolean;
  mrr: number;
  sharePct: number | null;
  conversionPct: number | null;
  sales: number | null;
  freetrials: number | null;
  leads: number | null;
  cpl: number | null;
  investment: number | null;
}

export interface OriginConversionAnalysis {
  monthly: OriginConversionMonth[];
  origins: OriginConversionSummary[];
  totalMrr: number;
  freetrialMrr: number;
  /** Vendas das origens de novas vendas (campanha + sem campanha). */
  totalSales: number | null;
  totalFreetrials: number | null;
  campaignMrr: number;
  campaignSales: number | null;
  campaignLeads: number | null;
  campaignInvestment: number | null;
}

const sum = (values: Array<number | null | undefined>) => values.reduce((total, value) => total + (value ?? 0), 0);

const allOrNull = (values: Array<number | null>) => (values.every((value) => value != null) ? sum(values) : null);

/**
 * Quebra o New MRR (incluindo Upsell, como no Split por origem) por origem e
 * aplica a conversão comercial somente às origens de novas vendas. Sem as
 * médias do histórico, leads e investimento de campanha ficam indisponíveis.
 */
export function originConversionAnalysis(rows: PlanRow[], settings: AnnualSettings, history: CampaignBenchmarks | null = null): OriginConversionAnalysis {
  const benchmarks = withCampaignPremises(history, settings.campaignLeadSalesPct, settings.campaignCpl);
  const arpa = settings.commercialArpa ?? 200;
  const conversionPct = settings.freetrialSalesPct ?? 12;
  const monthly = rows.flatMap((row) => {
    const monthIndex = Number(row.yearMonth.slice(5)) - 1;
    const total = row.newMrrTarget ?? 0;
    const split = originSplitForMonth(settings, monthIndex, total);
    return ORIGIN_CONVERSION_SPECS.map((spec): OriginConversionMonth => {
      const mrr = split[spec.index] ?? 0;
      const effort = spec.usesFreetrial ? commercialEffort(mrr, arpa, conversionPct, row.yearMonth) : null;
      const campaign = spec.usesLeads ? campaignEffort(mrr, benchmarks) : null;
      return {
        month: row.yearMonth,
        originIndex: spec.index,
        origin: spec.label,
        path: spec.path,
        usesFreetrial: spec.usesFreetrial,
        usesLeads: spec.usesLeads,
        mrr,
        sharePct: total > 0 ? (mrr / total) * 100 : null,
        conversionPct: spec.usesFreetrial ? conversionPct : spec.usesLeads ? benchmarks?.leadConversionPct ?? null : null,
        sales: effort?.sales ?? campaign?.sales ?? null,
        freetrials: effort?.freetrials ?? null,
        freetrialsPerDay: effort?.freetrialsPerDay ?? null,
        leads: campaign?.leads ?? null,
        cpl: spec.usesLeads ? benchmarks?.cpl ?? null : null,
        investment: campaign?.investment ?? null,
        workingDays: workingDaysInMonth(row.yearMonth),
      };
    });
  });

  const totalMrr = sum(rows.map((row) => row.newMrrTarget));
  const origins = ORIGIN_CONVERSION_SPECS.map((spec): OriginConversionSummary => {
    const entries = monthly.filter((entry) => entry.originIndex === spec.index);
    const sales = spec.usesFreetrial || spec.usesLeads ? allOrNull(entries.map((entry) => entry.sales)) : null;
    const freetrials = spec.usesFreetrial ? allOrNull(entries.map((entry) => entry.freetrials)) : null;
    const mrr = sum(entries.map((entry) => entry.mrr));
    return {
      originIndex: spec.index,
      origin: spec.label,
      path: spec.path,
      usesFreetrial: spec.usesFreetrial,
      usesLeads: spec.usesLeads,
      mrr,
      sharePct: totalMrr > 0 ? (mrr / totalMrr) * 100 : null,
      conversionPct: spec.usesFreetrial ? conversionPct : spec.usesLeads ? benchmarks?.leadConversionPct ?? null : null,
      sales,
      freetrials,
      leads: spec.usesLeads ? allOrNull(entries.map((entry) => entry.leads)) : null,
      cpl: spec.usesLeads ? benchmarks?.cpl ?? null : null,
      investment: spec.usesLeads ? allOrNull(entries.map((entry) => entry.investment)) : null,
    };
  });
  const freetrialOrigins = origins.filter((origin) => origin.usesFreetrial);
  const newSalesOrigins = origins.filter((origin) => origin.usesFreetrial || origin.usesLeads);
  const campaign = origins.find((origin) => origin.usesLeads);
  return {
    monthly,
    origins,
    totalMrr,
    freetrialMrr: sum(freetrialOrigins.map((origin) => origin.mrr)),
    totalSales: allOrNull(newSalesOrigins.map((origin) => origin.sales)),
    totalFreetrials: allOrNull(freetrialOrigins.map((origin) => origin.freetrials)),
    campaignMrr: campaign?.mrr ?? 0,
    campaignSales: campaign?.sales ?? null,
    campaignLeads: campaign?.leads ?? null,
    campaignInvestment: campaign?.investment ?? null,
  };
}
