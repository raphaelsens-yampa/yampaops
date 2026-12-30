import { describe, expect, it } from 'vitest';
import { buildAnnualPlan, type AnnualSettings } from '@/lib/commercialTopDown';
import { planMrrBreakdown, mrrBreakdownTotals } from '@/lib/planMrrBreakdown';
const settings: AnnualSettings = { enabled: true, scope: 'general', startMrr: 330000, churnMrr: 20000, weights: Array(12).fill(1), shares: [20, 40, 15, 10, 5, 10], sellerIds: [], capacity: 15000, rampPct: 100, campaignLeadSalesPct: 10, campaignCpl: 80, commercialArpa: 200, freetrialSalesPct: 12 };
describe('Plano MRR por operação', () => {
  it('abre cinco partes do New MRR, sem duplicar Upsell, e conserva Net MRR', () => {
    const rows = buildAnnualPlan(2027, 462000, { ...settings, downsellMrr: 1000 });
    for (const b of planMrrBreakdown(rows, settings, null)) {
      const v = b.values;
      expect(v.campaignTarget + v.trialTarget + v.recoveryTarget + v.crossTarget + v.partnersTarget).toBeCloseTo(v.newTarget, 2);
      expect(v.newTarget + v.upsellTarget - v.churnTarget - v.downsellTarget).toBeCloseTo(v.netTarget, 2);
    }
  });
  it('aplica conversões das Premissas a leads e Freetrials, não à recuperação/cross-sell', () => {
    const b = planMrrBreakdown(buildAnnualPlan(2027, 462000, settings), settings, null)[0].values;
    expect(b.campaignConvTarget).toBe(10);
    expect(b.leadsTarget).toBe(Math.ceil(Math.ceil(b.campaignTarget / 200) / 0.1));
    expect(b.trialsTarget).toBe(Math.ceil(Math.ceil(b.trialTarget / 200) / 0.12));
  });
  it('abre recuperação oficial e informa a diferença, sem atribuir resíduo a Parcerias', () => {
    const rows = buildAnnualPlan(2027, 462000, settings);
    rows[0].realized = { yearMonth: '2027-01', newMrr: 1300, recoveredMrr: 300, upsellMrr: 100, churnMrr: 20, netMrr: 1380, totalMrr: 331380, ativos: null };
    const [b] = planMrrBreakdown(rows, settings, null, { '2027-01': { mrr: [400, 200, 300, 100, 100, 250], sales: [2, 1, 1, 1, 1, 1], leads: 20, freetrials: 10 } });
    expect(b.values.recoveryReal).toBe(300);
    expect(b.values.crossReal).toBe(100);
    expect(b.values.partnersReal).toBe(250);
    expect(b.values.campaignConvReal).toBe(10);
    expect(b.values.trialConvReal).toBe(10);
    expect(b.difference).toBe(50);
  });
  it('conserva o total realizado quando a abertura está completa e mostra ausência como null', () => {
    const rows = buildAnnualPlan(2027, 462000, settings);
    rows[0].realized = { yearMonth: '2027-01', newMrr: 1250, recoveredMrr: 300, churnMrr: null, netMrr: null, totalMrr: null, ativos: null };
    const bs = planMrrBreakdown(rows, settings, null, { '2027-01': { mrr: [400, 200, 300, 0, 100, 250], sales: [2, 1, 1, 0, 1, 1], leads: 0, freetrials: null } });
    expect(bs[0].difference).toBe(0);
    expect(bs[0].values.campaignConvReal).toBeNull();
    expect(bs[1].values.crossReal).toBeNull();
    expect(mrrBreakdownTotals(bs).crossReal).toBe(100);
    expect(mrrBreakdownTotals(bs).churnReal).toBeNull();
  });
  it('médias percentuais e fechamento usam meses disponíveis, não soma de estoques', () => {
    const bs = planMrrBreakdown(buildAnnualPlan(2027, 462000, settings), settings, null);
    const totals = mrrBreakdownTotals(bs);
    expect(totals.campaignConvTarget).toBe(10);
    expect(totals.trialConvTarget).toBe(12);
    expect(totals.endTarget).toBe(462000);
  });
});