import { addMonths, buildQuotaShares } from './commercialPlan';
import type { PlanRow } from './commercialPlan';
import type { QuotaRow, SellerLite } from '@/hooks/useCommercialPlan';
import { monthlyHires, type AnnualSettings } from './commercialTopDown';

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
/** Contratação prevista nas Premissas, tratada como vendedor a partir do mês de entrada. */
export interface PlannedHire { id: string; index: number; month: number; name: string }
export function plannedHires(s: Partial<AnnualSettings>): PlannedHire[] {
  const list: PlannedHire[] = [];
  monthlyHires(s).forEach((n, i) => { for (let k = 0; k < (Number.isInteger(n) && n > 0 ? n : 0); k++) list.push({ id: `hire:${list.length + 1}`, index: list.length, month: i + 1, name: `Contratação ${list.length + 1} · entra em ${MONTHS[i]}` }); });
  return list;
}
export interface HiringStage { from: number; to: number; extra: number }
/** Uma etapa por mês em que a equipe cresce; a etapa sem contratações (extra 0) não exige redistribuição. */
export function hiringStages(hires: PlannedHire[]): HiringStage[] {
  const starts = [...new Set(hires.map(h => h.month))].sort((a, b) => a - b);
  const stages: HiringStage[] = starts.map((from, i) => ({ from, to: (starts[i + 1] ?? 13) - 1, extra: hires.filter(h => h.month <= from).length }));
  return starts.length && starts[0] > 1 ? [{ from: 1, to: starts[0] - 1, extra: 0 }, ...stages] : stages;
}

export const quotaKey = (month: string, seller: string) => `${month}|${seller}`;
export function enabledEfficiencySellers(sellers: SellerLite[], enabledIds: string[]) {
  const ids = new Set(enabledIds);
  return sellers.filter(s => ids.has(s.id));
}
export function annualQuotaView(rows: PlanRow[], sellers: SellerLite[], saved: QuotaRow[], history: Record<string, Record<string, number>>, anchor: string, window: number, edits: Record<string, string>, hires: PlannedHire[] = [], hireQuotas: Array<Array<number | null>> = []) {
  const reference = Object.fromEntries(sellers.map(s => [s.id, Array.from({length: window}, (_, i) => history[addMonths(anchor, -i - 1)]?.[s.id] || 0).reduce((a,b) => a+b, 0)]));
  return rows.map(row => {
    const month = row.yearMonth;
    const monthNumber = Number(month.slice(5));
    // Quota de contratação: null enquanto não informada; indisponível antes do mês de entrada.
    const hireCells = hires.map(h => {
      const available = monthNumber >= h.month;
      const edit = available ? edits[quotaKey(month, h.id)] : undefined;
      const stored = hireQuotas[h.index]?.[monthNumber - 1];
      const value = !available ? null : edit !== undefined ? Number(edit) : stored == null ? null : stored;
      return {sellerId:h.id, weight:0, quotaNewMrr:value ?? 0, isManual:true, value, edited:edit !== undefined, realized:null as number | null, available, isHire:true};
    });
    const hireSum = hireCells.reduce((a,c) => a + (Number.isFinite(c.value) ? c.value! : 0), 0);
    const savedBySeller = Object.fromEntries(saved.filter(q => q.year_month.slice(0,7) === month).map(q => [q.seller_id, {quota_new_mrr:q.quota_new_mrr, is_manual:!!q.is_manual}]));
    const sellerCells = buildQuotaShares({sellers, history:reference, totalQuota:Math.max(0, (row.newMrrTarget ?? 0) - hireSum), saved:savedBySeller}).map(c => {
      const edit = edits[quotaKey(month, c.sellerId)];
      return {...c, value:(edit === undefined ? Math.round(c.quotaNewMrr) : Number(edit)) as number | null, edited:edit !== undefined, realized:history[month]?.[c.sellerId] ?? null, available:true, isHire:false};
    });
    const cells = [...sellerCells, ...hireCells];
    return {month, target: row.newMrrTarget ?? 0, targetKnown: row.newMrrTarget != null, cells, total:cells.reduce((a,c) => a+(c.value ?? 0),0)};
  });
}
export type QuotaMonthView = ReturnType<typeof annualQuotaView>[number];
/** blocking: falta para o alvo ou novo vendedor sem quota. Exceder o alvo só gera aviso. */
export interface RedistributionIssue { month: string; diff: number; missing: boolean; blocking: boolean }
/** Do mês da primeira contratação em diante, cada novo vendedor precisa de quota e a soma não pode ficar abaixo do alvo (tolerância de R$ 1); acima do alvo é permitido, com aviso. */
export function quotaRedistributionIssues(view: QuotaMonthView[], hires: PlannedHire[]): RedistributionIssue[] {
  if (!hires.length) return [];
  const first = Math.min(...hires.map(h => h.month));
  return view.filter(v => Number(v.month.slice(5)) >= first && v.targetKnown).map(v => ({
    month: v.month, diff: v.total - v.target,
    missing: v.cells.some(c => c.isHire && c.available && (c.value == null || !Number.isFinite(c.value))),
  })).filter(i => i.missing || Math.abs(i.diff) > 1).map(i => ({...i, blocking: i.missing || i.diff < -1}));
}
/** Sugestão: mantém a proporção atual entre os vendedores existentes e dá a cada contratação a média deles, somando o alvo do mês. */
export function suggestRedistribution(view: QuotaMonthView[], stage: HiringStage, edits: Record<string, string> = {}) {
  const next = {...edits};
  for (const v of view) {
    const m = Number(v.month.slice(5));
    const cells = v.cells.filter(c => c.available);
    if (m < stage.from || m > stage.to || !v.targetKnown || !cells.length) continue;
    const existing = cells.filter(c => !c.isHire);
    const current = existing.map(c => Math.max(c.value ?? 0, 0));
    const base = current.some(x => x > 0) ? current : existing.map(() => 1);
    const mean = base.length ? base.reduce((a,b) => a+b, 0) / base.length : 1;
    const weights = cells.map(c => c.isHire ? mean : base[existing.indexOf(c)]);
    const sum = weights.reduce((a,b) => a+b, 0);
    const total = Math.round(v.target);
    const exact = weights.map(w => total * w / sum);
    const parts = exact.map(Math.floor);
    const order = exact.map((x,i) => ({i, r:x-parts[i]})).sort((a,b) => b.r-a.r || a.i-b.i);
    for (let i = 0, left = total - parts.reduce((a,b) => a+b, 0); i < left; i++) parts[order[i % order.length].i]++;
    cells.forEach((c,i) => { next[quotaKey(v.month, c.sellerId)] = String(parts[i]); });
  }
  return next;
}
/** Atualiza apenas os vendedores e meses escolhidos, sem apagar outras células. */
export function bulkQuotaEdits(edits: Record<string,string>, months: string[], sellerIds: string[], from: string, to: string, value: string, allowed: (month: string, sellerId: string) => boolean = () => true) {
  const n = Number(value);
  if (value.trim() === '' || !Number.isFinite(n) || n < 0 || from > to) throw new Error('Informe uma quota não negativa e um intervalo de meses válido.');
  const next = {...edits};
  for (const month of months.filter(m => m >= from && m <= to)) for (const id of sellerIds) if (allowed(month, id)) next[quotaKey(month,id)] = String(Math.round(n));
  return next;
}