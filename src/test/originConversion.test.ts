import { describe, expect, it } from 'vitest';
import { buildAnnualPlan, type AnnualSettings } from '@/lib/commercialTopDown';
import { originConversionAnalysis } from '@/lib/originConversion';

const settings: AnnualSettings = {
  enabled: true,
  scope: 'general',
  startMrr: 330000,
  churnMrr: 20000,
  weights: Array(12).fill(1),
  shares: [20, 40, 15, 10, 5, 10],
  sellerIds: ['a', 'b'],
  capacity: null,
  rampPct: 100,
  commercialArpa: 200,
  freetrialSalesPct: 12,
  campaignByMonth: Array(12).fill(true),
  campaignMrrByMonth: Array(12).fill(null),
};

describe('Origem vs Conversão', () => {
  it('separa as duas origens de novas vendas e não cria Freetrials para as demais', () => {
    const analysis = originConversionAnalysis(buildAnnualPlan(2027, 462000, settings), settings);
    expect(analysis.origins).toHaveLength(6);
    expect(analysis.monthly).toHaveLength(72);
    expect(analysis.origins[0]).toMatchObject({ originIndex: 0, usesFreetrial: true, conversionPct: 12 });
    expect(analysis.origins[1]).toMatchObject({ originIndex: 1, usesFreetrial: true, conversionPct: 12 });
    expect(analysis.origins[2].freetrials).toBeNull();
    expect(analysis.origins[3].freetrials).toBeNull();
    expect(analysis.origins[4].freetrials).toBeNull();
    expect(analysis.origins[5]).toMatchObject({ originIndex: 5, usesFreetrial: false, freetrials: null, conversionPct: null });
    expect(analysis.monthly.filter((row) => row.usesFreetrial)).toHaveLength(24);
  });

  it('soma os Freetrials mensais arredondados para cima no total anual', () => {
    const analysis = originConversionAnalysis(buildAnnualPlan(2027, 462000, settings), settings);
    const expected = analysis.monthly.reduce((total, row) => total + (row.freetrials ?? 0), 0);
    expect(analysis.totalFreetrials).toBe(expected);
    expect(analysis.totalSales).toBe(analysis.monthly.reduce((total, row) => total + (row.sales ?? 0), 0));
    expect(analysis.freetrialMrr).toBe(analysis.origins[0].mrr + analysis.origins[1].mrr);
  });

  it('mês sem campanha zera somente a origem Campanha', () => {
    const withoutCampaign = { ...settings, campaignByMonth: [false, ...Array(11).fill(true)] };
    const analysis = originConversionAnalysis(buildAnnualPlan(2027, 462000, withoutCampaign), withoutCampaign);
    const januaryCampaign = analysis.monthly.find((row) => row.month === '2027-01' && row.originIndex === 0);
    const januaryWithoutCampaign = analysis.monthly.find((row) => row.month === '2027-01' && row.originIndex === 1);
    expect(januaryCampaign).toMatchObject({ mrr: 0, sales: 0, freetrials: 0 });
    expect(januaryWithoutCampaign!.mrr).toBeGreaterThan(0);
  });
});
