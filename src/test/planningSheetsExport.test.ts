import { describe, expect, it } from 'vitest';
import { buildPlanningSheets, type PlanningExportInput } from '@/lib/planningSheetsExport';
import { buildAnnualPlan, type AnnualSettings } from '@/lib/commercialTopDown';
import { MRR_COLUMNS } from '@/lib/planMrrBreakdown';
import { annualQuotaView, plannedHires } from '@/lib/annualQuotas';

const settings: AnnualSettings = {
  enabled: true, scope: 'general', startMrr: 330000, churnMrr: 20000, weights: Array(12).fill(1),
  shares: [20, 40, 15, 10, 5, 10], sellerIds: ['a', 'b'], capacity: 15000, rampPct: 100, fourBlueTicket: 65,
  hiresByMonth: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hireQuotas: [[null, 5000, 5000, 5000, 5000, 5000, 5000, 5000, 5000, 5000, 5000, 5000]],
  campaignByMonth: [false, ...Array(11).fill(true)], campaignMrrByMonth: Array(12).fill(null),
  planMixByMonth: Array.from({ length: 12 }, () => [30, 30, 20, 10, 10]), planTickets: [100, 200, 300, 400, 1000],
};
const sellers = [{ id: 'a', name: 'Izadora' }, { id: 'b', name: 'Kaique' }];
function input(extra: Partial<PlanningExportInput> = {}): PlanningExportInput {
  const rows = buildAnnualPlan(2027, 462000, settings);
  const hires = plannedHires(settings);
  return {
    year: 2027, target: 462000, settings, rows, sellers, hires,
    quotaView: annualQuotaView(rows, sellers, [], {}, '2027-01', 6, {}, hires, settings.hireQuotas),
    assumptions: [{ id: 'target', group: 'Meta', label: 'Meta de MRR', value: 'R$ 462.000', source: 'Informada', editable: true, impact: 'x' }],
    expansion: null, unsavedAssumptions: false, generatedAt: '29/12/2026', ...extra,
  };
}
const col = (name: string) => 1 + MRR_COLUMNS.findIndex(c => c.label === name);
const byTitle = (tabs: ReturnType<typeof buildPlanningSheets>, title: string) => tabs.find((t) => t.title === title)!;
const body = (t: ReturnType<typeof buildPlanningSheets>[number]) => t.rows.slice(t.headerRow + 1);

describe('Exportação do Planejamento Comercial', () => {
  it('gera uma aba por parte do planejamento, sem Potencial da Base quando indisponível', () => {
    expect(buildPlanningSheets(input()).map((t) => t.title)).toEqual(['Plano de MRR', 'Split por origem', 'Resumo anual por origem', 'Origem vs Conversão', 'Premissas', 'Quotas por vendedor', 'Meta por plano e mes', 'Meta por origem e plano', 'Meta por vendedor e mes', 'Equipe e esforco']);
  });
  it('plano de MRR parte da base inicial e chega à meta de R$ 462.000 em dezembro', () => {
    const rows = body(byTitle(buildPlanningSheets(input()), 'Plano de MRR'));
    expect(rows).toHaveLength(13);
    expect(rows[0][1]).toBe(330000);
    expect(rows[11][col('MRR fim previsto')]).toBe(462000);
    expect(rows[12][col('Net MRR alvo')]).toBe(132000);
  });
  it('plano de MRR separa New MRR do Upsell, inclui Downsell e fecha Net MRR = New + Upsell − Churn − Downsell', () => {
    const withDownsell = { ...settings, downsellMrr: 1000 };
    const rows = buildAnnualPlan(2027, 462000, withDownsell);
    const t = byTitle(buildPlanningSheets(input({ settings: withDownsell, rows })), 'Plano de MRR');
    expect(t.rows[t.headerRow]).toEqual(['Mês', ...MRR_COLUMNS.map(c => c.label)]);
    const jan = body(t)[0];
    expect(jan[col('Downsell alvo')]).toBe(1000);
    expect((jan[col('New MRR alvo')] as number) + (jan[col('Upsell alvo')] as number) - (jan[col('Churn MRR alvo')] as number) - (jan[col('Downsell alvo')] as number)).toBe(jan[col('Net MRR alvo')]);
  });
  it('Churn % alvo de janeiro usa o fechamento de dezembro das Premissas; os demais, o MRR fim previsto do mês anterior', () => {
    const base = input();
    const realized = { yearMonth: '2027-01', newMrr: 30000, churnMrr: 16500, downsellMrr: 500, netMrr: 13000, upsellMrr: null, totalMrr: 343500, ativos: null };
    const rows = body(byTitle(buildPlanningSheets({ ...base, rows: base.rows.map((x, i) => (i === 0 ? { ...x, realized } : x)) }), 'Plano de MRR'));
    expect(rows[0][col('Churn % alvo')]).toBe(6.06); // 20.000 ÷ 330.000
    expect(rows[1][col('Churn % alvo')]).toBe(Math.round((20000 / base.rows[0].mrrEnd!) * 10000) / 100);
    expect(rows[0][col('Real. Churn %')]).toBe(5); // 16.500 ÷ 330.000
    expect(rows[0][col('Real. New MRR')]).toBe(30000);
    expect(rows[0][col('Real. Downsell')]).toBe(500);
  });
  it('mês sem campanha zera Novo · Campanha e o split conserva o New MRR do mês', () => {
    const t = byTitle(buildPlanningSheets(input()), 'Split por origem');
    const jan = body(t)[0];
    expect(jan[1]).toBe('Não');
    expect(jan[2]).toBe(0);
    const origins = jan.slice(2, 8) as number[];
    expect(Math.abs(origins.reduce((a, b) => a + b, 0) - (jan[9] as number))).toBeLessThanOrEqual(3);
  });
  it('marca como moeda só as colunas de dinheiro (MRR), nunca percentuais, quantidades ou textos', () => {
    const tabs = buildPlanningSheets(input());
    const planTab = byTitle(tabs, 'Plano de MRR');
    for (const i of planTab.moneyColumns) expect(MRR_COLUMNS[i - 1].unit).toBe('money');
    for (const name of ['New MRR Campanhas alvo', 'Recuperação MRR alvo', 'Cross-sell alvo', 'Parcerias MRR alvo']) expect(planTab.moneyColumns).toContain(col(name));
    expect(byTitle(tabs, 'Split por origem').moneyColumns).toEqual([2, 3, 4, 5, 6, 7, 9]);
    expect(byTitle(tabs, 'Premissas').moneyColumns).toEqual([]);
    expect(byTitle(tabs, 'Quotas por vendedor').moneyColumns).toEqual([1, 2, 3, 4, 5, 6]);
    expect(byTitle(tabs, 'Meta por plano e mes').moneyColumns).toEqual([1, 3, 5, 7, 9, 11]);
    expect(byTitle(tabs, 'Origem vs Conversão').moneyColumns).toEqual([4]);
    expect(byTitle(tabs, 'Equipe e esforco').moneyColumns).toEqual([2, 3, 7, 8]);
    for (const t of tabs) for (const row of t.rows) for (const v of row) expect(v === null || typeof v !== 'object').toBe(true);
  });
  it('contratação fica vazia antes do mês de entrada e aparece como coluna nas quotas', () => {
    const t = byTitle(buildPlanningSheets(input()), 'Quotas por vendedor');
    expect(t.rows[t.headerRow]).toEqual(['Mês', 'Izadora', 'Kaique', 'Contratação 1 · entra em Fev', 'Total distribuído', 'Alvo do plano', 'Diferença']);
    expect(body(t)[0][3]).toBeNull();
    expect(body(t)[1][3]).toBe(5000);
  });
  it('régua por vendedor usa a equipe disponível do mês', () => {
    const rows = body(byTitle(buildPlanningSheets(input()), 'Equipe e esforco'));
    expect(rows[0][1]).toBe(2);
    expect(rows[1][1]).toBe(3);
  });
  it('exporta Origem vs Conversão com resumo anual e detalhe mensal separados', () => {
    const t = byTitle(buildPlanningSheets(input({ campaignBenchmarks: { campaigns: 1, leadConversionPct: 5, conversionCampaigns: 1, cpl: 100, cplCampaigns: 1 } })), 'Origem vs Conversão');
    expect(t.rows[t.headerRow]).toEqual(['Período', 'Mês', 'Origem', 'Caminho de conversão', 'MRR alvo', '% do total', 'Conversão %', 'Vendas estimadas', 'Freetrials', 'Freetrials / dia útil', 'Leads alvo', 'CPL alvo', 'Investimento projetado']);
    const rows = body(t);
    expect(rows).toHaveLength(78);
    expect(rows[0][2]).toBe('Novo · Campanha');
    expect(rows[0][8]).toBeNull();
    expect(rows[0][10]).toBe((rows[0][7] as number) * 20);
    expect(rows[0][12]).toBe((rows[0][10] as number) * 100);
    expect(rows[1][8]).not.toBeNull();
    expect(rows[1][10]).toBeNull();
    expect(t.moneyColumns).toEqual([4, 11, 12]);
    expect(rows[5][2]).toBe('Origem Parcerias (4blue e outros)');
    expect(rows[5][8]).toBeNull();
    expect(rows[6][0]).toBe('Mensal');
  });
  it('inclui o Potencial da Base quando disponível e avisa sobre premissas não salvas', () => {
    const tabs = buildPlanningSheets(input({ unsavedAssumptions: true, expansion: { originLabel: 'Yampa', scenario: 'realista', rampMonths: 6, clients: 10, baseMrr: 2000, plans: [{ plano: 'PROFIT', clientes: 10, mrr: 2000, ticket: 200 }], projections: [] } }));
    expect(tabs.slice(-2).map((t) => t.title)).toEqual(['Potencial da Base', 'Base ativa por plano']);
    expect(tabs[tabs.length - 1].moneyColumns).toEqual([2, 3]);
    expect(tabs[0].rows.some((row) => String(row[0]).includes('ainda não salvas'))).toBe(true);
  });

  it('marca as linhas de totais e traz a média de Taxa e Churn % no total do Plano de MRR', () => {
    const tabs = buildPlanningSheets(input());
    const plano = byTitle(tabs, 'Plano de MRR');
    expect(plano.totalRows).toEqual([plano.headerRow + 13]);
    const rows = body(plano);
    const mean = (col: number) => Math.round((rows.slice(0, 12).reduce((a, row) => a + (row[col] as number), 0) / 12) * 100) / 100;
    expect(rows[12][2]).toBeCloseTo(mean(2), 1);
    expect(rows[12][col('Churn % alvo')]).toBeCloseTo(mean(col('Churn % alvo')), 1);
    expect(rows[12][col('Real. Churn %')]).toBeNull();
    for (const t of tabs) for (const i of t.totalRows) expect(String(t.rows[i][0])).toMatch(/^Total/);
    expect(byTitle(tabs, 'Split por origem').totalRows).toHaveLength(1);
    expect(byTitle(tabs, 'Equipe e esforco').totalRows).toEqual([]);
  });

  it('exporta o Resumo anual por origem em aba própria, com total', () => {
    const t = byTitle(buildPlanningSheets(input({ campaignBenchmarks: { campaigns: 1, leadConversionPct: 5, conversionCampaigns: 1, cpl: 100, cplCampaigns: 1 } })), 'Resumo anual por origem');
    expect(t.rows[t.headerRow]).toEqual(['Origem', 'Caminho de conversão', 'MRR alvo', '% do total', 'Conversão %', 'Vendas estimadas', 'Freetrials', 'Leads alvo', 'CPL alvo', 'Investimento projetado']);
    const rows = body(t);
    expect(rows.map((row) => row[0])).toEqual(['Novo · Campanha', 'Novo · Sem campanha', 'Recuperações', 'Upsell', 'Cross-sell', 'Origem Parcerias (4blue e outros)', 'Total do ano']);
    expect(rows[6][2]).toBe(rows.slice(0, 6).reduce((a, row) => a + (row[2] as number), 0));
    expect(rows[6][5]).toBe((rows[0][5] as number) + (rows[1][5] as number));
    expect(rows[6][9]).toBe(rows[0][9]);
    expect(t.totalRows).toEqual([t.headerRow + 7]);
  });
});
