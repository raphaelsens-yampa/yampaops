import { describe, expect, it } from 'vitest';
import { areaGoal, originPlanMatrix, planGoalMonths, planQuantity, planTotals, sellerPlanGoals, suggestedPlanMix } from '@/lib/planGoalDistribution';
import { buildAnnualPlan, type AnnualSettings } from '@/lib/commercialTopDown';

const total = (l: number[]) => Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100;
const mix = [20, 40, 10, 10, 20];
const settings: AnnualSettings = { enabled: true, startMrr: 320000, churnMrr: 18000, weights: Array(12).fill(1), shares: [20, 30, 20, 10, 10, 10], sellerIds: ['a', 'b'], capacity: null, rampPct: 100, planMixByMonth: Array.from({ length: 12 }, () => mix) };

describe('meta da área por plano', () => {
  it('meta da área soma todas as origens menos a Origem Parcerias (4blue e outros)', () => {
    expect(areaGoal([2000, 3000, 2000, 1000, 1000, 1000])).toBe(9000);
  });
  it('cross-sell entra inteiro em Time Financeiro e as demais seguem o mix, conservando o total', () => {
    const matrix = originPlanMatrix([2000, 3000, 2000, 1000, 1000, 1000], mix);
    expect(matrix[4]).toEqual([0, 0, 0, 0, 1000]);
    expect(matrix[0]).toEqual([400, 800, 200, 200, 400]);
    expect(total(planTotals(matrix))).toBe(9000);
    expect(planTotals(matrix)[4]).toBe(8000 * 0.2 + 1000);
  });
  it('cada mês do plano fecha com a meta da área, inclusive mês sem campanha', () => {
    const on = Array(12).fill(true); on[5] = false;
    const s = { ...settings, campaignByMonth: on };
    const months = planGoalMonths(buildAnnualPlan(2027, 462000, s), s);
    expect(months).toHaveLength(12);
    for (const m of months) { expect(m).not.toBeNull(); expect(total(m!.plans)).toBe(m!.area); expect(m!.area).toBeCloseTo(total(m!.split) - m!.split[5], 2); }
    expect(months[5]!.split[0]).toBe(0);
    expect(months[5]!.matrix[0]).toEqual([0, 0, 0, 0, 0]);
    expect(months[5]!.split[5]).toBeCloseTo(total(months[5]!.split) * 10 / 80, 1);
  });
  it('sem mix informado não inventa distribuição', () => {
    const { planMixByMonth, ...without } = settings;
    expect(planGoalMonths(buildAnnualPlan(2027, 462000, without), without).every((m) => m === null)).toBe(true);
  });
  it('rateia cada plano pela participação nas quotas; sem quotas divide por igual', () => {
    const goals = sellerPlanGoals([1000, 2000, 0, 0, 500], [{ sellerId: 'a', value: 7500 }, { sellerId: 'b', value: 2500 }]);
    expect(goals[0].plans).toEqual([750, 1500, 0, 0, 375]);
    expect(total(goals.map((g) => g.total))).toBe(3500);
    expect(sellerPlanGoals([1000, 0, 0, 0, 0], [{ sellerId: 'a', value: 0 }, { sellerId: 'b', value: 0 }]).map((g) => g.total)).toEqual([500, 500]);
    expect(sellerPlanGoals([1000, 0, 0, 0, 0], [])).toEqual([]);
  });
  it('quantidade usa o ticket do plano com arredondamento universal', () => {
    expect(planQuantity(1050, 200)).toBe(5);
    expect(planQuantity(1100, 200)).toBe(6);
    expect(planQuantity(1000, null)).toBeNull();
  });
  it('sugestão do histórico ignora 4blue, Bônus Iluminismo, cross-sell no mix e plano não enquadrado', () => {
    const { mix: suggested, tickets } = suggestedPlanMix([
      { index: 1, value: 300, plan: 'PROFIT - Mensal' }, { index: 0, value: 100, plan: 'Control' },
      { index: 5, value: 9000, plan: 'Profit' }, { index: 1, value: 65, plan: 'Bônus Iluminismo' },
      { index: 4, value: 500, plan: 'BPO Fiscal' }, { index: 1, value: 700, plan: 'Plano desconhecido' },
      { index: 3, value: 100, plan: 'Profit' },
    ]);
    expect(suggested).toEqual([20, 80, 0, 0, 0]);
    expect(tickets).toEqual([100, 300, null, null, 500]);
    expect(suggestedPlanMix([]).mix).toBeNull();
  });
});
