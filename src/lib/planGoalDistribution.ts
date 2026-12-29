/**
 * Meta da área por plano, por mês e por vendedor, cruzada com o split por origem.
 * Meta da área = todas as origens menos a Origem Parcerias (4blue e outros). Cross-sell entra inteiro
 * em Time Financeiro; as demais origens seguem o mix de planos do mês.
 */
import type { PlanRow } from './commercialPlan';
import { allocateMoney, originSplitForMonth, type AnnualSettings } from './commercialTopDown';
import { PLAN_FAMILY_NAMES, isExcludedPlan, planFamily } from './planFamilies';

/** Índices das origens (ORIGIN_LABELS) que formam a meta da área. */
export const AREA_ORIGIN_INDEXES = [0, 1, 2, 3, 4] as const;
const CROSS_SELL = 4;
const TEAM_FIN = PLAN_FAMILY_NAMES.indexOf('Time Financeiro');
const sum = (list: number[]) => Math.round(list.reduce((a, b) => a + Math.round(b * 100), 0)) / 100;

export const areaGoal = (split: number[]) => sum(AREA_ORIGIN_INDEXES.map((i) => split[i] || 0));

/** Linhas = origens da área; colunas = famílias de plano. Conserva cada centavo. */
export function originPlanMatrix(split: number[], mix: number[]): number[][] {
  return AREA_ORIGIN_INDEXES.map((origin) => {
    const value = split[origin] || 0;
    if (origin === CROSS_SELL) return PLAN_FAMILY_NAMES.map((_, i) => (i === TEAM_FIN ? value : 0));
    return value > 0 ? allocateMoney(value, mix) : PLAN_FAMILY_NAMES.map(() => 0);
  });
}
export const planTotals = (matrix: number[][]) => PLAN_FAMILY_NAMES.map((_, plan) => sum(matrix.map((row) => row[plan])));

export interface PlanGoalMonth { month: string; split: number[]; matrix: number[][]; plans: number[]; area: number }

/** Um item por mês com meta; mês sem meta, sem mix ou com premissa inválida fica nulo. */
export function planGoalMonths(rows: PlanRow[], s: Partial<AnnualSettings>): Array<PlanGoalMonth | null> {
  return rows.map((row) => {
    const index = Number(row.yearMonth.slice(5)) - 1;
    const mix = s.planMixByMonth?.[index];
    if (row.newMrrTarget == null || !Array.isArray(mix) || mix.length !== PLAN_FAMILY_NAMES.length || !(mix.reduce((a, b) => a + b, 0) > 0)) return null;
    try {
      const split = originSplitForMonth(s, index, row.newMrrTarget);
      const matrix = originPlanMatrix(split, mix);
      return { month: row.yearMonth, split, matrix, plans: planTotals(matrix), area: areaGoal(split) };
    } catch {
      return null;
    }
  });
}

export interface SellerPlanGoal { sellerId: string; plans: number[]; total: number }
/** Rateia cada plano pela participação do vendedor nas quotas do mês; sem quotas, divide por igual. */
export function sellerPlanGoals(plans: number[], quotas: Array<{ sellerId: string; value: number }>): SellerPlanGoal[] {
  if (!quotas.length) return [];
  const positive = quotas.map((q) => (Number.isFinite(q.value) && q.value > 0 ? q.value : 0));
  const weights = positive.some((v) => v > 0) ? positive : quotas.map(() => 1);
  const byPlan = plans.map((value) => (value > 0 ? allocateMoney(value, weights) : weights.map(() => 0)));
  return quotas.map((q, seller) => {
    const row = byPlan.map((list) => list[seller]);
    return { sellerId: q.sellerId, plans: row, total: sum(row) };
  });
}

export const planQuantity = (mrr: number, ticket: number | null | undefined) => (ticket != null && ticket > 0 ? Math.round(mrr / ticket) : null);

export interface PlanHistoryOperation { index: number; value: number; plan: string | null | undefined }
/**
 * Sugestão a partir das operações pagas: mix (%) das origens da área sem cross-sell
 * e ticket por família (sem upsell, que é delta). Fora: 4blue, Bônus Iluminismo e planos não enquadrados.
 */
export function suggestedPlanMix(operations: PlanHistoryOperation[]): { mix: number[] | null; tickets: Array<number | null> } {
  const totals = PLAN_FAMILY_NAMES.map(() => 0);
  const ticketSum = PLAN_FAMILY_NAMES.map(() => 0);
  const ticketCount = PLAN_FAMILY_NAMES.map(() => 0);
  for (const op of operations) {
    const name = (op.plan || '').trim();
    if (op.index === 5 || !name || isExcludedPlan(name) || !(op.value > 0)) continue;
    const family = planFamily(name);
    if (!family) continue;
    const i = PLAN_FAMILY_NAMES.indexOf(family);
    if (op.index !== CROSS_SELL) totals[i] += op.value;
    if (op.index !== 3) { ticketSum[i] += op.value; ticketCount[i]++; }
  }
  const total = totals.reduce((a, b) => a + b, 0);
  const tickets = ticketSum.map((v, i) => (ticketCount[i] ? Math.round(v / ticketCount[i]) : null));
  if (!(total > 0)) return { mix: null, tickets };
  const mix = totals.map((v) => Math.round((v / total) * 10000) / 100);
  const top = mix.indexOf(Math.max(...mix));
  mix[top] = Math.round((mix[top] + 100 - mix.reduce((a, b) => a + b, 0)) * 100) / 100;
  return { mix, tickets };
}
