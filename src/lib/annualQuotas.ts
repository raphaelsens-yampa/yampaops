import { addMonths, buildQuotaShares } from './commercialPlan';
import type { PlanRow } from './commercialPlan';
import type { QuotaRow, SellerLite } from '@/hooks/useCommercialPlan';

export const quotaKey = (month: string, seller: string) => `${month}|${seller}`;
export function enabledEfficiencySellers(sellers: SellerLite[], enabledIds: string[]) {
  const ids = new Set(enabledIds);
  return sellers.filter(s => ids.has(s.id));
}
export function annualQuotaView(rows: PlanRow[], sellers: SellerLite[], saved: QuotaRow[], history: Record<string, Record<string, number>>, anchor: string, window: number, edits: Record<string, string>) {
  const reference = Object.fromEntries(sellers.map(s => [s.id, Array.from({length: window}, (_, i) => history[addMonths(anchor, -i - 1)]?.[s.id] || 0).reduce((a,b) => a+b, 0)]));
  return rows.map(row => {
    const month = row.yearMonth;
    const savedBySeller = Object.fromEntries(saved.filter(q => q.year_month.slice(0,7) === month).map(q => [q.seller_id, {quota_new_mrr:q.quota_new_mrr, is_manual:!!q.is_manual}]));
    const cells = buildQuotaShares({sellers, history:reference, totalQuota:row.newMrrTarget ?? 0, saved:savedBySeller}).map(c => {
      const edit = edits[quotaKey(month, c.sellerId)];
      return {...c, value:edit === undefined ? Math.round(c.quotaNewMrr) : Number(edit), edited:edit !== undefined, realized:history[month]?.[c.sellerId] ?? null};
    });
    return {month, target: row.newMrrTarget ?? 0, cells, total:cells.reduce((a,c) => a+c.value,0)};
  });
}
/** Atualiza apenas os vendedores e meses escolhidos, sem apagar outras células. */
export function bulkQuotaEdits(edits: Record<string,string>, months: string[], sellerIds: string[], from: string, to: string, value: string) {
  const n = Number(value);
  if (value.trim() === '' || !Number.isFinite(n) || n < 0 || from > to) throw new Error('Informe uma quota não negativa e um intervalo de meses válido.');
  const next = {...edits};
  for (const month of months.filter(m => m >= from && m <= to)) for (const id of sellerIds) next[quotaKey(month,id)] = String(Math.round(n));
  return next;
}