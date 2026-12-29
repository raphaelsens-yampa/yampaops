import type { PlanRow } from './commercialPlan';
import { commercialEffort, workingDaysInMonth } from './commercialEfficiency';
import { ORIGIN_LABELS, originSplitForMonth, type AnnualSettings } from './commercialTopDown';

export interface OriginConversionSpec {
  index: number;
  label: string;
  path: string;
  usesFreetrial: boolean;
}

/**
 * Origens de novas vendas usam a régua Freetrial → venda. As demais origens
 * continuam visíveis, mas não são convertidas artificialmente em Freetrials.
 */
export const ORIGIN_CONVERSION_SPECS: readonly OriginConversionSpec[] = [
  { index: 0, label: ORIGIN_LABELS[0], path: 'Campanha → Freetrial → venda', usesFreetrial: true },
  { index: 1, label: ORIGIN_LABELS[1], path: 'Freetrial → WhatsApp → venda', usesFreetrial: true },
  { index: 2, label: ORIGIN_LABELS[2], path: 'Recuperação de cliente', usesFreetrial: false },
  { index: 3, label: ORIGIN_LABELS[3], path: 'Base existente → expansão', usesFreetrial: false },
  { index: 4, label: ORIGIN_LABELS[4], path: 'Base existente → Time Financeiro', usesFreetrial: false },
  { index: 5, label: ORIGIN_LABELS[5], path: 'Parceria → venda', usesFreetrial: false },
];

export interface OriginConversionMonth {
  month: string;
  originIndex: number;
  origin: string;
  path: string;
  usesFreetrial: boolean;
  mrr: number;
  sharePct: number | null;
  conversionPct: number | null;
  sales: number | null;
  freetrials: number | null;
  freetrialsPerDay: number | null;
  workingDays: number;
}

export interface OriginConversionSummary {
  originIndex: number;
  origin: string;
  path: string;
  usesFreetrial: boolean;
  mrr: number;
  sharePct: number | null;
  conversionPct: number | null;
  sales: number | null;
  freetrials: number | null;
}

export interface OriginConversionAnalysis {
  monthly: OriginConversionMonth[];
  origins: OriginConversionSummary[];
  totalMrr: number;
  freetrialMrr: number;
  totalSales: number | null;
  totalFreetrials: number | null;
}

const sum = (values: Array<number | null | undefined>) => values.reduce((total, value) => total + (value ?? 0), 0);

/**
 * Quebra o New MRR (incluindo Upsell, como no Split por origem) por origem e
 * aplica a conversão comercial somente às origens de novas vendas.
 */
export function originConversionAnalysis(rows: PlanRow[], settings: AnnualSettings): OriginConversionAnalysis {
  const arpa = settings.commercialArpa ?? 200;
  const conversionPct = settings.freetrialSalesPct ?? 12;
  const monthly = rows.flatMap((row) => {
    const monthIndex = Number(row.yearMonth.slice(5)) - 1;
    const total = row.newMrrTarget ?? 0;
    const split = originSplitForMonth(settings, monthIndex, total);
    return ORIGIN_CONVERSION_SPECS.map((spec): OriginConversionMonth => {
      const mrr = split[spec.index] ?? 0;
      const effort = spec.usesFreetrial ? commercialEffort(mrr, arpa, conversionPct, row.yearMonth) : null;
      return {
        month: row.yearMonth,
        originIndex: spec.index,
        origin: spec.label,
        path: spec.path,
        usesFreetrial: spec.usesFreetrial,
        mrr,
        sharePct: total > 0 ? (mrr / total) * 100 : null,
        conversionPct: spec.usesFreetrial ? conversionPct : null,
        sales: effort?.sales ?? null,
        freetrials: effort?.freetrials ?? null,
        freetrialsPerDay: effort?.freetrialsPerDay ?? null,
        workingDays: workingDaysInMonth(row.yearMonth),
      };
    });
  });

  const totalMrr = sum(rows.map((row) => row.newMrrTarget));
  const origins = ORIGIN_CONVERSION_SPECS.map((spec): OriginConversionSummary => {
    const entries = monthly.filter((entry) => entry.originIndex === spec.index);
    const sales = spec.usesFreetrial && entries.every((entry) => entry.sales != null) ? sum(entries.map((entry) => entry.sales)) : null;
    const freetrials = spec.usesFreetrial && entries.every((entry) => entry.freetrials != null) ? sum(entries.map((entry) => entry.freetrials)) : null;
    const mrr = sum(entries.map((entry) => entry.mrr));
    return {
      originIndex: spec.index,
      origin: spec.label,
      path: spec.path,
      usesFreetrial: spec.usesFreetrial,
      mrr,
      sharePct: totalMrr > 0 ? (mrr / totalMrr) * 100 : null,
      conversionPct: spec.usesFreetrial ? conversionPct : null,
      sales,
      freetrials,
    };
  });
  const freetrialOrigins = origins.filter((origin) => origin.usesFreetrial);
  return {
    monthly,
    origins,
    totalMrr,
    freetrialMrr: sum(freetrialOrigins.map((origin) => origin.mrr)),
    totalSales: freetrialOrigins.every((origin) => origin.sales != null) ? sum(freetrialOrigins.map((origin) => origin.sales)) : null,
    totalFreetrials: freetrialOrigins.every((origin) => origin.freetrials != null) ? sum(freetrialOrigins.map((origin) => origin.freetrials)) : null,
  };
}
