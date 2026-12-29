import { describe, expect, it } from 'vitest';
import { buildAnnualPlan, type AnnualSettings } from '@/lib/commercialTopDown';
import { originConversionAnalysis } from '@/lib/originConversion';
import { campaignBenchmarks, campaignEffort } from '@/lib/campaignBenchmarks';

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
  it('usa Freetrial só em Novo · Sem campanha e não cria Freetrials para as demais', () => {
    const analysis = originConversionAnalysis(buildAnnualPlan(2027, 462000, settings), settings);
    expect(analysis.origins).toHaveLength(6);
    expect(analysis.monthly).toHaveLength(72);
    expect(analysis.origins[0]).toMatchObject({ originIndex: 0, usesFreetrial: false, usesLeads: true, freetrials: null, leads: null, investment: null });
    expect(analysis.origins[1]).toMatchObject({ originIndex: 1, usesFreetrial: true, conversionPct: 12 });
    expect(analysis.origins[2].freetrials).toBeNull();
    expect(analysis.origins[3].freetrials).toBeNull();
    expect(analysis.origins[4].freetrials).toBeNull();
    expect(analysis.origins[5]).toMatchObject({ originIndex: 5, usesFreetrial: false, freetrials: null, conversionPct: null });
    expect(analysis.monthly.filter((row) => row.usesFreetrial)).toHaveLength(12);
  });

  it('soma os Freetrials mensais arredondados para cima no total anual', () => {
    const analysis = originConversionAnalysis(buildAnnualPlan(2027, 462000, settings), settings);
    const expected = analysis.monthly.reduce((total, row) => total + (row.freetrials ?? 0), 0);
    expect(analysis.totalFreetrials).toBe(expected);
    expect(analysis.totalSales).toBe(analysis.monthly.reduce((total, row) => total + (row.sales ?? 0), 0));
    expect(analysis.freetrialMrr).toBe(analysis.origins[1].mrr);
  });

  it('mês sem campanha zera somente a origem Campanha', () => {
    const withoutCampaign = { ...settings, campaignByMonth: [false, ...Array(11).fill(true)] };
    const analysis = originConversionAnalysis(buildAnnualPlan(2027, 462000, withoutCampaign), withoutCampaign);
    const januaryCampaign = analysis.monthly.find((row) => row.month === '2027-01' && row.originIndex === 0);
    const januaryWithoutCampaign = analysis.monthly.find((row) => row.month === '2027-01' && row.originIndex === 1);
    expect(januaryCampaign).toMatchObject({ mrr: 0, sales: 0, freetrials: null });
    expect(januaryWithoutCampaign!.mrr).toBeGreaterThan(0);
  });

  it('médias do histórico: conversão = média de vendas ÷ leads e CPL = média do CPL realizado', () => {
    const b = campaignBenchmarks([
      { name: 'A', leads: 1000, sales: 100, investment: 80000, cpl: 80 },
      { name: 'B', leads: 500, sales: 25, investment: 60000, cpl: null },
      { name: 'Sem dados', leads: null, sales: null, investment: null, cpl: null },
    ]);
    expect(b).toMatchObject({ campaigns: 3, conversionCampaigns: 2, cplCampaigns: 2, cpl: 100 });
    expect(b.leadConversionPct).toBeCloseTo(7.5, 10);
  });

  it('campanha: vendas = MRR ÷ R$200, leads = vendas ÷ conversão histórica, investimento = leads × CPL médio', () => {
    const b = campaignBenchmarks([{ name: 'A', leads: 1000, sales: 50, investment: 100000, cpl: 100 }]);
    expect(campaignEffort(10000, b)).toEqual({ sales: 50, leads: 1000, investment: 100000 });
    expect(campaignEffort(10100, b)).toEqual({ sales: 51, leads: 1020, investment: 102000 });
    expect(campaignEffort(0, b)).toEqual({ sales: 0, leads: 0, investment: 0 });
    expect(campaignEffort(10000, null)).toEqual({ sales: 50, leads: null, investment: null });
  });

  it('aplica as médias a cada mês de campanha e soma o ano', () => {
    const b = campaignBenchmarks([{ name: 'A', leads: 1000, sales: 50, investment: 100000, cpl: 100 }]);
    const analysis = originConversionAnalysis(buildAnnualPlan(2027, 462000, settings), settings, b);
    const months = analysis.monthly.filter((row) => row.usesLeads);
    expect(months).toHaveLength(12);
    for (const m of months) {
      expect(m.sales).toBe(Math.ceil(m.mrr / 200));
      expect(m.leads).toBe(m.sales! * 20);
      expect(m.investment).toBe(m.leads! * 100);
      expect(m.conversionPct).toBe(5);
    }
    expect(analysis.campaignLeads).toBe(months.reduce((t, m) => t + m.leads!, 0));
    expect(analysis.campaignInvestment).toBe(months.reduce((t, m) => t + m.investment!, 0));
    expect(analysis.campaignSales).toBe(months.reduce((t, m) => t + m.sales!, 0));
  });

  it('conversão informada nas Premissas vale sobre a média do histórico; sem ela, usa a média', () => {
    const b = campaignBenchmarks([{ name: 'A', leads: 1000, sales: 50, investment: 100000, cpl: 100 }]);
    const rows = buildAnnualPlan(2027, 462000, settings);
    const informed = originConversionAnalysis(rows, { ...settings, campaignLeadSalesPct: 10 }, b).monthly.filter((row) => row.usesLeads);
    for (const m of informed) {
      expect(m.conversionPct).toBe(10);
      expect(m.leads).toBe(m.sales! * 10);
      expect(m.investment).toBe(m.leads! * 100);
    }
    const average = originConversionAnalysis(rows, { ...settings, campaignLeadSalesPct: null }, b).monthly.find((row) => row.usesLeads)!;
    expect(average.conversionPct).toBe(5);
    const noHistory = originConversionAnalysis(rows, { ...settings, campaignLeadSalesPct: 10 }, null).monthly.find((row) => row.usesLeads)!;
    expect(noHistory.leads).toBe(noHistory.sales! * 10);
    expect(noHistory.investment).toBeNull();
  });

  it('CPL informado nas Premissas vale sobre a média e o investimento acompanha conversão e CPL', () => {
    const b = campaignBenchmarks([{ name: 'A', leads: 1000, sales: 50, investment: 100000, cpl: 100 }]);
    const rows = buildAnnualPlan(2027, 462000, settings);
    const months = originConversionAnalysis(rows, { ...settings, campaignLeadSalesPct: 10, campaignCpl: 80 }, b).monthly.filter((row) => row.usesLeads);
    for (const m of months) {
      expect(m.cpl).toBe(80);
      expect(m.leads).toBe(m.sales! * 10);
      expect(m.investment).toBe(m.leads! * 80);
    }
    const noHistory = originConversionAnalysis(rows, { ...settings, campaignLeadSalesPct: 10, campaignCpl: 80 }, null).monthly.find((row) => row.usesLeads)!;
    expect(noHistory.investment).toBe(noHistory.sales! * 10 * 80);
    const averageCpl = originConversionAnalysis(rows, { ...settings, campaignCpl: null }, b).monthly.find((row) => row.usesLeads)!;
    expect(averageCpl.cpl).toBe(100);
  });
});
