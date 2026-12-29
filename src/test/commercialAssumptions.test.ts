import { describe, expect, it } from 'vitest';
import { buildAnnualPlan, validateAnnual, type AnnualSettings } from '@/lib/commercialTopDown';
import {
  ASSUMPTION_SETTING_KEYS, PLAN_GOAL_CATEGORIES, assumptionEffect, buildAssumptionCatalog, compareWithGoals,
  defaultAnnualDraft, officialMonthlyGoals, resolveExpansion,
} from '@/lib/commercialAssumptions';

const settings: AnnualSettings = { enabled: true, scope: 'general', startMrr: 320000, churnMrr: 18000, weights: Array(12).fill(1), shares: [30, 30, 20, 10, 10, 0], sellerIds: ['a', 'b'], capacity: 10000, rampPct: 100, extraHeadcount: 0 };
const ctx = { activeSellerCount: 3, scenarioPct: 0, baselinePct: 1, avgChurn: 17500, lastOfficialMrr: { yearMonth: '2026-11', value: 326894.84 }, historyMixTotal: 100000, funnelTitle: 'Funil', winRate: 20, avgTicket: 250 };
const goal = (category_id: string, month: string, target_mrr: number, extra = {}) => ({ scope: 'company', category_id, period_start: `${month}-01`, period_end: `${month}-28`, target_mrr, ...extra });

describe('Premissas do Planejamento Comercial', () => {
  it('lista todas as premissas salvas e as de referência', () => {
    const items = buildAssumptionCatalog({ ...ctx, draft: { target: 462000, settings } });
    const keys = new Set(items.map((i) => i.settingsKey));
    for (const key of ASSUMPTION_SETTING_KEYS) expect(keys.has(key), key).toBe(true);
    expect(items.find((i) => i.id === 'target')!.value).toBe('R$ 462.000');
    expect(items.find((i) => i.id === 'sellerIds')!.value).toBe('2 de 3');
    for (const id of ['baseline', 'avgChurn', 'lastMrr', 'winRate', 'avgTicket']) expect(items.find((i) => i.id === id)!.editable).toBe(false);
    expect(items.find((i) => i.id === 'lastMrr')!.value).toBe('R$ 326.895 (2026-11)');
  });

  it('usa os padrões atuais quando as premissas salvas não têm os campos novos', () => {
    const draft = defaultAnnualDraft({ savedTarget: 462000, saved: settings, seed: 333433, avgChurn: 20000, sellerIds: ['a', 'b', 'c'] });
    expect(draft.settings.targetCoverage).toBe(1);
    expect(draft.settings.quotaWindowMonths).toBe(6);
    expect(draft.settings.commercialArpa).toBe(200);
    expect(draft.settings.freetrialSalesPct).toBe(12);
    expect(draft.settings.extraHeadcountStartMonth).toBe(1);
    expect(draft.settings.hiresByMonth).toEqual(Array(12).fill(0));
    expect(draft.settings.expansion).toMatchObject({ origin: 'todas', scenario: 'realista', rampMonths: 6 });
    expect(draft.settings.expansion!.tracks!.length).toBeGreaterThan(0);
    expect(draft.settings.startMrr).toBe(320000);
    expect(validateAnnual(draft.target, draft.settings)).toBeNull();
    expect(resolveExpansion({ scenario: 'x' as never, rampMonths: 0 })).toMatchObject({ scenario: 'realista', rampMonths: 6 });
  });

  it('sem premissas salvas sugere base e churn inteiros e só vendedores ativos', () => {
    const draft = defaultAnnualDraft({ saved: { sellerIds: ['a', 'ex'] }, seed: 333432.5, avgChurn: 20000.4, sellerIds: ['a', 'b'] });
    expect(draft.target).toBe(462000);
    expect(draft.settings.startMrr).toBe(333433);
    expect(draft.settings.churnMrr).toBe(20000);
    expect(draft.settings.sellerIds).toEqual(['a']);
  });
  it('converte contratação antiga para calendário e preserva múltiplos meses salvos', () => {
    const input={seed:333433,avgChurn:18000,sellerIds:['a','b']};
    expect(defaultAnnualDraft({...input,saved:{...settings,extraHeadcount:2,extraHeadcountStartMonth:7}}).settings.hiresByMonth).toEqual([0,0,0,0,0,0,2,0,0,0,0,0]);
    const hiresByMonth=[0,2,0,0,1,0,0,0,0,0,0,3];
    const draft=defaultAnnualDraft({...input,saved:{...settings,hiresByMonth}});
    expect(draft.settings.hiresByMonth).toEqual(hiresByMonth);
    const comparison=compareWithGoals(buildAnnualPlan(2027,draft.target,draft.settings),officialMonthlyGoals([],2027));
    expect(comparison[1].metrics.newMrr.plan).toBeGreaterThan(comparison[0].metrics.newMrr.plan!);
    expect(comparison[11].metrics.mrrEnd.plan).toBe(462000);
  });

  it('rejeita cobertura, janela e rampa inválidas', () => {
    expect(validateAnnual(462000, { ...settings, targetCoverage: 0 })).not.toBeNull();
    expect(validateAnnual(462000, { ...settings, quotaWindowMonths: 2.5 })).not.toBeNull();
    expect(validateAnnual(462000, { ...settings, expansion: { rampMonths: 0 } })).not.toBeNull();
    expect(validateAnnual(462000, { ...settings, downsellMrr: -100 })).not.toBeNull();
    expect(validateAnnual(462000, { ...settings, targetCoverage: 1.5, quotaWindowMonths: 3, expansion: { rampMonths: 12 } })).toBeNull();
  });

  it('downsell mensal previsto soma nas entradas necessárias sem alterar o Net MRR nem o fechamento', () => {
    const rows = buildAnnualPlan(2027, 462000, { ...settings, downsellMrr: 1000 });
    expect(rows[11].mrrEnd).toBe(462000);
    for (const r of rows) {
      expect(r.downsellMrrTarget).toBe(1000);
      expect((r.newMrrTarget! - r.upsellTarget!) + r.upsellTarget! - r.churnMrrTarget! - r.downsellMrrTarget!).toBeCloseTo(r.netMrrTarget!, 2);
    }
    expect(rows.reduce((a, r) => a + r.newMrrTarget!, 0)).toBeCloseTo(358000 + 12000, 2);
  });

  it('mostra o efeito do ajuste antes de salvar', () => {
    const effect = assumptionEffect({ target: 462000, settings });
    expect(effect).toEqual({ issue: null, mrrEnd: 462000, newMrrYear: 358000, newMrrMonthlyAvg: 29833, requiredSellers: 3, campaignMrrYear: 107400, monthsWithoutCampaign: 0 });
    expect(assumptionEffect({ target: 462000, settings: { ...settings, capacity: null } }).requiredSellers).toBeNull();
    expect(assumptionEffect({ target: 300000, settings }).issue).not.toBeNull();
  });
  it('o mês de contratação altera o rateio e a comparação mensal, preservando dezembro', () => {
    const jan = {...settings,extraHeadcount:2,extraHeadcountStartMonth:1};
    const jul = {...jan,extraHeadcountStartMonth:7};
    const rows = buildAnnualPlan(2027,462000,jul);
    const comparison = compareWithGoals(rows,officialMonthlyGoals([],2027));
    expect(comparison[0].metrics.newMrr.plan).toBeLessThan(compareWithGoals(buildAnnualPlan(2027,462000,jan),officialMonthlyGoals([],2027))[0].metrics.newMrr.plan!);
    expect(comparison[11].metrics.mrrEnd.plan).toBe(462000);
    expect(assumptionEffect({target:462000,settings:jul}).newMrrYear).toBe(358000);
  });

  it('compara plano e meta oficial: meta ausente fica sem diferença', () => {
    const rows = buildAnnualPlan(2027, 462000, settings);
    const goals = officialMonthlyGoals([
      goal(PLAN_GOAL_CATEGORIES.mrrEnd, '2027-01', rows[0].mrrEnd!),
      goal(PLAN_GOAL_CATEGORIES.newMrr, '2027-01', 20000),
      goal(PLAN_GOAL_CATEGORIES.newMrr, '2027-02', 99999, { origem_cliente: 'yampa' }),
      goal(PLAN_GOAL_CATEGORIES.newMrr, '2027-02', 99999, { user_id: 'u1' }),
      { ...goal(PLAN_GOAL_CATEGORIES.churnMrr, '2027-01', 60000), period_end: '2027-03-31' },
      goal('outra-categoria', '2027-01', 1),
    ], 2027);
    const out = compareWithGoals(rows, goals);
    expect(out).toHaveLength(12);
    expect(out[0].metrics.mrrEnd).toMatchObject({ diff: 0, diffPct: 0 });
    expect(out[0].metrics.newMrr).toEqual({ plan: 29833, goal: 20000, diff: 9833, diffPct: 49.2 });
    expect(out[0].metrics.churnMrr).toEqual({ plan: 18000, goal: null, diff: null, diffPct: null });
    expect(out[1].metrics.newMrr.goal).toBeNull();
  });

  it('arredonda os valores comparados pela regra universal', () => {
    const rows = buildAnnualPlan(2027, 462000, settings).slice(0, 1).map((r) => ({ ...r, newMrrTarget: 1000.5 }));
    const out = compareWithGoals(rows, officialMonthlyGoals([goal(PLAN_GOAL_CATEGORIES.newMrr, '2027-01', 900.5)], 2027));
    expect(out[0].metrics.newMrr).toMatchObject({ plan: 1001, goal: 901, diff: 100 });
  });

  it('conversão das campanhas vem da média do histórico e pode ser trocada', () => {
    const history = { leadConversionPct: 6.74, campaigns: 10 };
    const item = (s: AnnualSettings) => buildAssumptionCatalog({ ...ctx, campaignHistory: history, draft: { target: 462000, settings: s } }).find((i) => i.id === 'campaignLeadSalesPct')!;
    expect(item(settings)).toMatchObject({ value: '6,74%', source: 'Histórico', editable: true });
    expect(item(settings).impact).toContain('média de 10 campanhas do Histórico de Campanhas: 6,74%');
    expect(item({ ...settings, campaignLeadSalesPct: 8 })).toMatchObject({ value: '8%', source: 'Informada' });
    expect(validateAnnual(462000, { ...settings, campaignLeadSalesPct: 0 })).toContain('Leads → venda');
    expect(validateAnnual(462000, { ...settings, campaignLeadSalesPct: null })).toBeNull();
  });

  it('CPL alvo das campanhas vem da média do histórico e pode ser trocado', () => {
    const history = { leadConversionPct: 6.74, campaigns: 10, cpl: 97.466, cplCampaigns: 10 };
    const item = (s: AnnualSettings) => buildAssumptionCatalog({ ...ctx, campaignHistory: history, draft: { target: 462000, settings: s } }).find((i) => i.id === 'campaignCpl')!;
    expect(item(settings)).toMatchObject({ value: 'R$ 97,47', source: 'Histórico', editable: true });
    expect(item(settings).impact).toContain('média do CPL realizado de 10 campanhas do Histórico de Campanhas: R$ 97,47');
    expect(item({ ...settings, campaignCpl: 80 })).toMatchObject({ value: 'R$ 80,00', source: 'Informada' });
    expect(validateAnnual(462000, { ...settings, campaignCpl: 0 })).toContain('CPL');
    expect(validateAnnual(462000, { ...settings, campaignCpl: null })).toBeNull();
  });
});
