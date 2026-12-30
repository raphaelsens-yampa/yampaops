import { churnPctByMonth, newMrrExclUpsell, type PlanRow } from './commercialPlan';
import { originConversionAnalysis } from './originConversion';
import type { AnnualSettings } from './commercialTopDown';
import type { CampaignBenchmarks } from './campaignBenchmarks';

export interface MarketingActual {
  mrr: Array<number | null>;
  sales: number[];
  leads: number | null;
  freetrials: number | null;
}
export type MarketingActuals = Record<string, MarketingActual>;
export type MrrView = 'resumo' | 'marketing' | 'receita' | 'saidas' | 'completa';
export interface MrrColumn { key: string; label: string; group: string; unit: 'money' | 'number' | 'pct'; view: 'marketing' | 'receita' | 'saidas' }
const pair = (key: string, label: string, group: string, view: MrrColumn['view'], unit: MrrColumn['unit'] = 'money'): MrrColumn[] => [
  { key: key + 'Target', label: label + ' alvo', group, unit, view },
  { key: key + 'Real', label: 'Real. ' + label, group, unit, view },
];
export const MRR_COLUMNS: MrrColumn[] = [
  { key: 'start', label: 'MRR inicial', group: 'Resultado', unit: 'money', view: 'saidas' },
  { key: 'growth', label: 'Taxa de crescimento %', group: 'Resultado', unit: 'pct', view: 'saidas' },
  ...pair('leads', 'Leads Campanhas', 'Campanhas', 'marketing', 'number'),
  ...pair('campaignConv', 'Conv. Campanhas %', 'Campanhas', 'marketing', 'pct'),
  ...pair('campaign', 'New MRR Campanhas', 'Campanhas', 'marketing'),
  ...pair('trials', 'Freetrials', 'Freetrials', 'marketing', 'number'),
  ...pair('trialConv', 'Conv. Freetrials %', 'Freetrials', 'marketing', 'pct'),
  ...pair('trial', 'New MRR Freetrials', 'Freetrials', 'marketing'),
  ...pair('recovery', 'Recuperação MRR', 'Recuperação', 'receita'),
  { key: 'recoveryAch', label: 'Ating. Recuperação %', group: 'Recuperação', unit: 'pct', view: 'receita' },
  ...pair('cross', 'Cross-sell', 'Cross-sell · Complementos', 'receita'),
  { key: 'crossAch', label: 'Ating. Cross-sell %', group: 'Cross-sell · Complementos', unit: 'pct', view: 'receita' },
  ...pair('partners', 'Parcerias MRR', 'Parcerias (4blue e outros)', 'receita'),
  { key: 'partnersAch', label: 'Ating. Parcerias %', group: 'Parcerias (4blue e outros)', unit: 'pct', view: 'receita' },
  ...pair('new', 'New MRR', 'New MRR total', 'receita'),
  { key: 'newAch', label: 'Atingimento %', group: 'New MRR total', unit: 'pct', view: 'receita' },
  ...pair('upsell', 'Upsell', 'Upsell', 'receita'),
  { key: 'upsellAch', label: 'Ating. Upsell %', group: 'Upsell', unit: 'pct', view: 'receita' },
  ...pair('churn', 'Churn MRR', 'Churn', 'saidas'),
  ...pair('churnPct', 'Churn %', 'Churn', 'saidas', 'pct'),
  ...pair('downsell', 'Downsell', 'Downsell', 'saidas'),
  ...pair('net', 'Net MRR', 'Resultado', 'saidas'),
  { key: 'endTarget', label: 'MRR fim previsto', group: 'Resultado', unit: 'money', view: 'saidas' },
  { key: 'endReal', label: 'Real. MRR fim', group: 'Resultado', unit: 'money', view: 'saidas' },
];
export const SUMMARY_BLOCKS = [
  ['campaign', 'Campanhas'], ['trial', 'Freetrials'], ['recovery', 'Recuperação'],
  ['cross', 'Cross-sell'], ['partners', 'Parcerias'], ['upsell', 'Upsell'], ['churn', 'Churn'], ['downsell', 'Downsell'], ['net', 'Net MRR'],
] as const;
export interface MrrBreakdown { month: string; values: Record<string, number | null>; difference: number | null }
const ratio = (a: number | null | undefined, b: number | null | undefined) => a == null || b == null || b <= 0 ? null : a / b * 100;
export function planMrrBreakdown(rows: PlanRow[], settings: AnnualSettings, history: CampaignBenchmarks | null, actuals: MarketingActuals = {}, annual = true): MrrBreakdown[] {
  const conversion = originConversionAnalysis(rows, settings, history);
  const churn = churnPctByMonth(rows);
  return rows.map((row, i) => {
    const origins = conversion.monthly.filter(x => x.month === row.yearMonth);
    const campaign = origins.find(x => x.originIndex === 0), trial = origins.find(x => x.originIndex === 1);
    const target = (index: number) => annual ? origins.find(x => x.originIndex === index)?.mrr ?? null : null;
    const a = actuals[row.yearMonth];
    const real = row.realized;
    const values: Record<string, number | null> = {
      start: row.mrrStart, growth: row.growthPct,
      leadsTarget: annual ? campaign?.leads ?? null : null, leadsReal: a?.leads ?? null,
      campaignConvTarget: annual ? campaign?.conversionPct ?? null : null, campaignConvReal: ratio(a?.sales[0], a?.leads),
      campaignTarget: target(0), campaignReal: a?.mrr[0] ?? null,
      trialsTarget: annual ? trial?.freetrials ?? null : null, trialsReal: a?.freetrials ?? null,
      trialConvTarget: annual ? trial?.conversionPct ?? null : null, trialConvReal: ratio(a?.sales[1], a?.freetrials),
      trialTarget: target(1), trialReal: a?.mrr[1] ?? null,
      recoveryTarget: target(2), recoveryReal: real?.recoveredMrr ?? null,
      crossTarget: target(4), crossReal: a?.mrr[4] ?? null,
      partnersTarget: target(5), partnersReal: a?.mrr[5] ?? null,
      recoveryAch: ratio(real?.recoveredMrr, target(2)), crossAch: ratio(a?.mrr[4], target(4)), partnersAch: ratio(a?.mrr[5], target(5)),
      newTarget: newMrrExclUpsell(row), newReal: real?.newMrr ?? null,
      newAch: ratio(real?.newMrr, newMrrExclUpsell(row)),
      upsellTarget: row.upsellTarget, upsellReal: real?.upsellMrr ?? null, upsellAch: ratio(real?.upsellMrr, row.upsellTarget),
      churnTarget: row.churnMrrTarget, churnReal: real?.churnMrr ?? null,
      churnPctTarget: churn[i]?.target ?? null, churnPctReal: churn[i]?.realized ?? null,
      downsellTarget: row.downsellMrrTarget ?? null, downsellReal: real?.downsellMrr ?? null,
      netTarget: row.netMrrTarget, netReal: real?.netMrr ?? null,
      endTarget: row.mrrEnd, endReal: real?.totalMrr ?? null,
    };
    const parts = ['campaignReal', 'trialReal', 'recoveryReal', 'crossReal', 'partnersReal'].map(k => values[k]);
    const difference = values.newReal != null && parts.every(x => x != null) ? values.newReal - parts.reduce((s, x) => s + x!, 0) : null;
    return { month: row.yearMonth, values, difference };
  });
}
/** Percentuais usam média dos meses disponíveis; estoque não é somado. */
export function mrrBreakdownTotals(rows: MrrBreakdown[]): Record<string, number | null> {
  return Object.fromEntries(MRR_COLUMNS.map(c => {
    const available = rows.map(r => r.values[c.key]).filter((v): v is number => v != null && Number.isFinite(v));
    const value = !available.length ? null : c.key === 'start' ? rows[0]?.values.start ?? null
      : c.key.startsWith('end') ? available[available.length - 1]
      : available.reduce((s, v) => s + v, 0) / (c.unit === 'pct' ? available.length : 1);
    return [c.key, value];
  }));
}