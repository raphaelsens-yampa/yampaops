/**
 * Premissas do Planejamento Comercial: catálogo (o que o sistema usa, de onde
 * vem e o que afeta), rascunho padrão, efeito imediato e comparação do plano
 * simulado com as metas oficiais. Tudo puro para ser testado sem banco.
 */
import type { PlanRow } from './commercialPlan';
import { PLAN_FAMILY_NAMES } from './planFamilies';
import { DEFAULT_TRACKS, SCENARIOS, type ExpansionTrack } from './baseExpansion';
import {
  ORIGIN_LABELS, buildAnnualPlan, lockedGrowth, monthlyGrowthRates, capacityForMonth, headcountForMonth, monthlyHires, originSplitForMonth, roundMrr, validateAnnual,
  type AnnualSettings, type ExpansionAssumptions,
} from './commercialTopDown';

export const ASSUMPTION_DEFAULTS = { targetCoverage: 1, quotaWindowMonths: 6, rampMonths: 6 } as const;
const ORIGINS = ['todas', 'yampa', '4blue'] as const;

/** Completa as premissas do Potencial da Base com os padrões atuais do painel. */
export function resolveExpansion(e: ExpansionAssumptions | null | undefined): Required<ExpansionAssumptions> {
  return {
    origin: e && ORIGINS.includes(e.origin as never) ? e.origin! : 'todas',
    scenario: e && SCENARIOS.includes(e.scenario as never) ? e.scenario! : 'realista',
    rampMonths: e && Number.isInteger(e.rampMonths) && e.rampMonths! > 0 ? e.rampMonths! : ASSUMPTION_DEFAULTS.rampMonths,
    tracks: e && Array.isArray(e.tracks) ? (e.tracks as ExpansionTrack[]) : DEFAULT_TRACKS,
  };
}

export interface AnnualDraft { target: number; settings: AnnualSettings }

/** Rascunho inicial: o que está salvo, completado pelas sugestões do histórico. */
export function defaultAnnualDraft(input: {
  savedTarget?: number | null;
  saved?: Partial<AnnualSettings> | null;
  seed: number | null;
  avgChurn: number | null;
  historyShares?: number[] | null;
  historyFourBlueTicket?: number | null;
  historyPlanMix?: number[] | null;
  historyPlanTickets?: Array<number | null> | null;
  sellerIds: string[];
}): AnnualDraft {
  const saved = input.saved || {};
  const general = saved.scope === 'general';
  const active = new Set(input.sellerIds);
  return {
    target: roundMrr(input.savedTarget || 462000),
    settings: {
      enabled: true,
      weights: Array(12).fill(1),
      shares: input.historyShares?.length === 6 ? input.historyShares : [100, 0, 0, 0, 0, 0],
      capacity: null,
      rampPct: 100,
      extraHeadcount: 0,
      extraHeadcountStartMonth: 1,
      targetCoverage: ASSUMPTION_DEFAULTS.targetCoverage,
      quotaWindowMonths: ASSUMPTION_DEFAULTS.quotaWindowMonths,
      ...saved,
      hiresByMonth: monthlyHires(saved),
      scope: 'general',
      sellerIds: (Array.isArray(saved.sellerIds) ? saved.sellerIds : input.sellerIds).filter((id) => active.has(id)),
      startMrr: roundMrr(general && saved.startMrr != null ? saved.startMrr : input.seed || 0),
      churnMrr: general && saved.churnMrr != null ? roundMrr(saved.churnMrr) : input.avgChurn == null ? NaN : roundMrr(input.avgChurn),
      downsellMrr: general && saved.downsellMrr != null ? roundMrr(saved.downsellMrr) : 0,
      fourBlueTicket: saved.fourBlueTicket ?? input.historyFourBlueTicket ?? null,
      expansion: resolveExpansion(saved.expansion),
      commercialArpa: saved.commercialArpa ?? 200,
      freetrialSalesPct: saved.freetrialSalesPct ?? 12,
      campaignByMonth: Array.isArray(saved.campaignByMonth) ? saved.campaignByMonth : Array(12).fill(true),
      campaignMrrByMonth: Array.isArray(saved.campaignMrrByMonth) ? saved.campaignMrrByMonth : Array(12).fill(null),
      ...(Array.isArray(saved.planMixByMonth) ? {} : input.historyPlanMix?.length === 5 ? { planMixByMonth: Array.from({ length: 12 }, () => [...input.historyPlanMix!]) } : {}),
      ...(Array.isArray(saved.planTickets) ? {} : input.historyPlanTickets?.length === 5 ? { planTickets: [...input.historyPlanTickets] } : {}),
    },
  };
}

export interface AssumptionEffect {
  issue: string | null;
  mrrEnd: number | null;
  newMrrYear: number | null;
  newMrrMonthlyAvg: number | null;
  /** Maior equipe necessária em um mês; null sem capacidade informada. */
  requiredSellers: number | null;
  /** MRR de Novo · Campanha no ano, já com os meses sem campanha zerados. */
  campaignMrrYear: number | null;
  monthsWithoutCampaign: number;
}

/** Resultado do plano com as premissas do rascunho, ainda sem salvar. */
export function assumptionEffect(draft: AnnualDraft, year = 2027): AssumptionEffect {
  const issue = validateAnnual(draft.target, draft.settings);
  const monthsWithoutCampaign = (draft.settings.campaignByMonth ?? []).filter((v) => v === false).length;
  if (issue) return { issue, mrrEnd: null, newMrrYear: null, newMrrMonthlyAvg: null, requiredSellers: null, campaignMrrYear: null, monthsWithoutCampaign };
  const rows = buildAnnualPlan(year, draft.target, draft.settings);
  const newMrrYear = rows.reduce((a, r) => a + (r.newMrrTarget || 0), 0);
  const required = rows.map((r, i) => capacityForMonth(r.newMrrTarget || 0, headcountForMonth(draft.settings, i + 1), draft.settings.capacity, draft.settings.rampPct).required);
  return {
    issue: null,
    mrrEnd: roundMrr(rows[11].mrrEnd || 0),
    newMrrYear: roundMrr(newMrrYear),
    newMrrMonthlyAvg: roundMrr(newMrrYear / 12),
    requiredSellers: required.some((v) => v == null) ? null : Math.max(...(required as number[])),
    campaignMrrYear: roundMrr(rows.reduce((a, r, i) => a + originSplitForMonth(draft.settings, i, r.newMrrTarget || 0)[0], 0)),
    monthsWithoutCampaign,
  };
}

export type AssumptionSource = 'Informada' | 'Histórico' | 'Calculada' | 'Cadastro de Metas';
export interface AssumptionItem {
  id: string;
  group: string;
  label: string;
  value: string;
  source: AssumptionSource;
  editable: boolean;
  /** O que muda no planejamento quando a premissa muda. */
  impact: string;
  /** Campo das premissas salvas que guarda o valor (quando houver). */
  settingsKey?: keyof AnnualSettings | 'target';
}

/** Campos salvos que precisam aparecer na aba Premissas. */
export const ASSUMPTION_SETTING_KEYS: Array<keyof AnnualSettings | 'target'> = [
  'target', 'startMrr', 'churnMrr', 'downsellMrr', 'growthPctByMonth', 'shares', 'fourBlueTicket', 'sellerIds', 'capacity',
  'rampPct', 'hiresByMonth', 'quotaWindowMonths', 'funnelId', 'expansion', 'commercialArpa', 'freetrialSalesPct', 'campaignLeadSalesPct', 'campaignCpl',
  'campaignByMonth', 'planMixByMonth', 'planTickets',
];

const money = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : `R$ ${roundMrr(v).toLocaleString('pt-BR')}`);
const pct = (v: number | null | undefined, digits = 2) => (v == null || !Number.isFinite(v) ? '—' : `${v.toLocaleString('pt-BR', { maximumFractionDigits: digits })}%`);
const SCENARIO_LABEL = { pessimista: 'Pessimista', realista: 'Realista', otimista: 'Otimista' } as const;
const ORIGIN_LABEL = { todas: 'Todas', yampa: 'Yampa', '4blue': '4blue' } as const;

export interface AssumptionContext {
  draft: AnnualDraft;
  year?: number;
  activeSellerCount: number;
  /** % a.m. simulado nas Metas (0 = metas cadastradas). */
  scenarioPct: number;
  /** % a.m. da base de crescimento cadastrada para o mês vigente. */
  baselinePct: number | null;
  avgChurn: number | null;
  lastOfficialMrr: { yearMonth: string; value: number | null } | null;
  historyMixTotal: number | null;
  funnelTitle: string | null;
  winRate: number | null;
  avgTicket: number | null;
  /** Média de vendas ÷ leads das campanhas do Histórico de Campanhas. */
  campaignHistory?: { leadConversionPct: number | null; campaigns: number; cpl?: number | null; cplCampaigns?: number } | null;
}

/** Texto do disclaimer da premissa de conversão das campanhas. */
export function campaignConversionNote(informed: number | null | undefined, history: AssumptionContext['campaignHistory']): string {
  const avg = history?.leadConversionPct;
  if (avg == null) return informed != null ? 'Valor informado. O Histórico de Campanhas não tem média disponível para comparar.' : 'Sem média disponível no Histórico de Campanhas; informe um percentual.';
  const base = `média de ${history!.campaigns} campanhas do Histórico de Campanhas: ${pct(avg)}`;
  return informed != null ? `Valor informado por você (${base}).` : `Preenchida com a ${base}. Acompanha o histórico até você informar outro valor.`;
}

const cplMoney = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Texto do disclaimer da premissa de CPL alvo das campanhas. */
export function campaignCplNote(informed: number | null | undefined, history: AssumptionContext['campaignHistory']): string {
  const avg = history?.cpl;
  if (avg == null) return informed != null ? 'Valor informado. O Histórico de Campanhas não tem CPL médio disponível para comparar.' : 'Sem CPL médio disponível no Histórico de Campanhas; informe um valor.';
  const base = `média do CPL realizado de ${history!.cplCampaigns ?? 0} campanhas do Histórico de Campanhas: ${cplMoney(avg)}`;
  return informed != null ? `Valor informado por você (${base}).` : `Preenchido com a ${base}. Acompanha o histórico até você informar outro valor.`;
}

export function buildAssumptionCatalog(ctx: AssumptionContext): AssumptionItem[] {
  const { draft } = ctx;
  const s = draft.settings;
  const year = ctx.year ?? 2027;
  const exp = resolveExpansion(s.expansion);
  const G = {
    meta: 'Meta e base (Geral)', saz: 'Sazonalidade', split: 'Split por origem', equipe: 'Equipe e capacidade',
    cresc: 'Crescimento mensal', hist: 'Histórico usado como referência', funil: 'Referência do CRM',
    quotas: 'Quotas', base: 'Potencial da Base', mix: 'Mix de planos da área',
  };
  const MON = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const mixJan = s.planMixByMonth?.[0];
  const sameMix = !!s.planMixByMonth && s.planMixByMonth.every((row) => row.join('|') === mixJan?.join('|'));
  const rates = monthlyGrowthRates(draft.target, s), locks = lockedGrowth(s);
  return [
    { id: 'target', group: G.meta, label: `Meta de MRR em 31/12/${year}`, value: money(draft.target), source: 'Informada', editable: true, settingsKey: 'target', impact: 'Ponto de chegada do plano: define o crescimento líquido do ano e o New MRR necessário.' },
    { id: 'startMrr', group: G.meta, label: `MRR inicial em 01/01/${year}`, value: money(s.startMrr), source: 'Informada', editable: true, settingsKey: 'startMrr', impact: 'Ponto de partida: quanto menor a base, maior o crescimento líquido a distribuir.' },
    { id: 'churnMrr', group: G.meta, label: 'Churn MRR mensal previsto', value: money(s.churnMrr), source: 'Informada', editable: true, settingsKey: 'churnMrr', impact: 'Somado ao crescimento líquido de cada mês para chegar ao New MRR necessário.' },
    { id: 'downsellMrr', group: G.meta, label: 'Downsell MRR mensal previsto', value: money(s.downsellMrr ?? 0), source: 'Informada', editable: true, settingsKey: 'downsellMrr', impact: 'Saída mensal separada do Churn MRR; somada ao crescimento líquido e ao churn para definir as entradas necessárias.' },
    { id: 'growthPctByMonth', group: G.saz, label: 'Taxa de crescimento por mês (% a.m.)', value: rates ? MON.map((m, i) => `${m} ${pct(rates[i])}${locks[i] != null ? ' (travado)' : ''}`).join(' · ') : '—', source: locks.some((v) => v != null) ? 'Informada' : 'Calculada', editable: true, settingsKey: 'growthPctByMonth', impact: 'Crescimento do MRR sobre o mês anterior. Vem preenchida com a distribuição atual do plano; ao informar a taxa de um mês ela fica travada e os demais meses se recalculam na mesma proporção para fechar a meta de dezembro.' },
    { id: 'campaignByMonth', group: G.saz, label: 'Campanha no mês e MRR esperado', value: MON.map((m, i) => `${m}: ${(s.campaignByMonth?.[i] ?? true) ? (s.campaignMrrByMonth?.[i] == null ? 'Sim' : `Sim, ${money(s.campaignMrrByMonth[i])}`) : 'Não'}`).join(' · '), source: 'Informada', editable: true, settingsKey: 'campaignByMonth', impact: 'Mês com campanha: o MRR informado vai para “Novo · Campanha” e o restante do New MRR é dividido entre as outras origens. Mês sem campanha zera “Novo · Campanha” e redistribui a meta do mês pelas outras origens, na proporção do split. O New MRR do mês não muda.' },
    ...ORIGIN_LABELS.map((label, i): AssumptionItem => ({ id: `share_${i}`, group: G.split, label, value: pct(s.shares?.[i]), source: 'Informada', editable: true, settingsKey: 'shares', impact: i === 3 ? 'Parte do New MRR vinda de upsell; alimenta a meta de Upsell do plano.' : 'Parte do New MRR de cada mês atribuída a esta origem.' })),
    { id: 'fourBlueTicket', group: G.split, label: 'Ticket médio Origem Parcerias (4blue e outros)', value: money(s.fourBlueTicket), source: 'Informada', editable: true, settingsKey: 'fourBlueTicket', impact: 'Converte o MRR da Origem Parcerias (4blue e outros) em quantidade estimada de clientes.' },
    { id: 'sellerIds', group: G.equipe, label: 'Vendedores ativos considerados', value: `${s.sellerIds.length} de ${ctx.activeSellerCount}`, source: 'Informada', editable: true, settingsKey: 'sellerIds', impact: 'Headcount usado na capacidade; só entram usuários com cadastro ativo.' },
    { id: 'capacity', group: G.equipe, label: 'New MRR por vendedor/mês', value: money(s.capacity), source: 'Informada', editable: true, settingsKey: 'capacity', impact: 'Capacidade da equipe, cobertura da meta e equipe necessária. Vazio = sem cálculo.' },
    { id: 'rampPct', group: G.equipe, label: 'Produtividade / rampa', value: pct(s.rampPct, 0), source: 'Informada', editable: true, settingsKey: 'rampPct', impact: 'Reduz a capacidade efetiva de cada vendedor (rampa ou ociosidade).' },
    { id: 'hiresByMonth', group: G.equipe, label: 'Calendário de contratações', value: monthlyHires(s).map((n, i) => `${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][i]}: ${n}`).join(' · '), source: 'Informada', editable: true, settingsKey: 'hiresByMonth', impact: 'Permite várias contratações por mês, em meses diferentes ou nenhuma no ano. Cada entrada aumenta a equipe a partir daquele mês e redistribui as metas por sazonalidade × equipe disponível, sem mudar o churn mensal ou a meta anual.' },
    { id: 'scenario', group: G.cresc, label: 'Cenário de crescimento', value: ctx.scenarioPct > 0 ? `+${pct(ctx.scenarioPct)} a.m.` : 'Cadastrado', source: 'Informada', editable: true, impact: 'Simula metas mais rígidas no plano mensal e nas Metas; fica sem efeito enquanto o Top-down está aplicado.' },
    { id: 'baseline', group: G.cresc, label: 'Base de crescimento cadastrada', value: ctx.baselinePct == null ? '—' : `${pct(ctx.baselinePct)} a.m.`, source: 'Cadastro de Metas', editable: false, impact: 'Taxa mensal usada para gerar o plano mensal quando o Top-down não está aplicado.' },
    { id: 'avgChurn', group: G.hist, label: 'Churn MRR médio (3 últimos meses fechados)', value: money(ctx.avgChurn), source: 'Histórico', editable: false, impact: 'Sugestão para o Churn MRR mensal e churn do plano mensal gerado.' },
    { id: 'lastMrr', group: G.hist, label: 'Último MRR oficial Geral', value: ctx.lastOfficialMrr ? `${money(ctx.lastOfficialMrr.value)} (${ctx.lastOfficialMrr.yearMonth})` : '—', source: 'Histórico', editable: false, impact: 'Ponto de partida do plano mensal e referência para a base inicial.' },
    { id: 'historyMix', group: G.hist, label: `MRR de operações pagas de ${year - 1}`, value: money(ctx.historyMixTotal), source: 'Histórico', editable: false, impact: 'Base do “mix histórico” sugerido para o split por origem.' },
    { id: 'funnelId', group: G.funil, label: 'Funil do CRM', value: ctx.funnelTitle || '—', source: 'Informada', editable: true, settingsKey: 'funnelId', impact: 'Define de qual funil vêm a taxa de ganho, o ticket médio e o pipeline aberto.' },
    { id: 'winRate', group: G.funil, label: 'Taxa de ganho (média de 3 meses)', value: pct(ctx.winRate, 1), source: 'Calculada', editable: false, impact: 'Entradas necessárias = meta de deals ÷ taxa de ganho.' },
    { id: 'avgTicket', group: G.funil, label: 'Ticket médio ganho (média de 3 meses)', value: money(ctx.avgTicket), source: 'Calculada', editable: false, impact: 'Converte New MRR em meta de deals e entradas em pipeline necessário.' },
    { id: 'commercialArpa', group: G.quotas, label: 'ARPA esperado das vendas do Comercial', value: money(s.commercialArpa ?? 200), source: 'Informada', editable: true, settingsKey: 'commercialArpa', impact: 'Referência informada de R$200. Converte a quota em vendas equivalentes; não altera o MRR anual nem as metas oficiais.' },
    { id: 'freetrialSalesPct', group: G.quotas, label: 'Conversão Vendas / Freetrials (%)', value: pct(s.freetrialSalesPct ?? 12), source: 'Informada', editable: true, settingsKey: 'freetrialSalesPct', impact: 'Referência histórica informada de 12%. Estima Freetrials necessários para as vendas, não mensagens WhatsApp ou reuniões.' },
    { id: 'campaignLeadSalesPct', group: G.quotas, label: 'Conversão Leads → venda das campanhas (%)', value: pct(s.campaignLeadSalesPct ?? ctx.campaignHistory?.leadConversionPct), source: s.campaignLeadSalesPct != null ? 'Informada' : 'Histórico', editable: true, settingsKey: 'campaignLeadSalesPct', impact: `Define os Leads alvo e o Investimento projetado de cada campanha em Origem vs Conversão. ${campaignConversionNote(s.campaignLeadSalesPct, ctx.campaignHistory)}` },
    { id: 'campaignCpl', group: G.quotas, label: 'CPL alvo das campanhas (R$)', value: (s.campaignCpl ?? ctx.campaignHistory?.cpl) == null ? '—' : cplMoney((s.campaignCpl ?? ctx.campaignHistory!.cpl)!), source: s.campaignCpl != null ? 'Informada' : 'Histórico', editable: true, settingsKey: 'campaignCpl', impact: `Investimento projetado de cada campanha = Leads alvo × CPL alvo, em Origem vs Conversão. ${campaignCplNote(s.campaignCpl, ctx.campaignHistory)}` },
    { id: 'quotaWindowMonths', group: G.quotas, label: 'Janela de histórico para rateio', value: `${s.quotaWindowMonths ?? ASSUMPTION_DEFAULTS.quotaWindowMonths} meses`, source: 'Informada', editable: true, settingsKey: 'quotaWindowMonths', impact: 'Período do histórico de cada vendedor usado para sugerir a divisão das quotas.' },
    { id: 'planMixByMonth', group: G.mix, label: 'Mix de planos por mês (%)', value: !s.planMixByMonth ? 'Não informado' : sameMix ? PLAN_FAMILY_NAMES.map((n, i) => `${n} ${pct(mixJan?.[i])}`).join(' · ') : 'Varia por mês', source: 'Informada', editable: true, settingsKey: 'planMixByMonth', impact: 'Divide a meta da área (todas as origens menos 4blue) entre os planos em cada mês. Cross-sell entra inteiro em Time Financeiro.' },
    { id: 'planTickets', group: G.mix, label: 'Ticket por plano', value: PLAN_FAMILY_NAMES.map((n, i) => `${n} ${money(s.planTickets?.[i])}`).join(' · '), source: 'Informada', editable: true, settingsKey: 'planTickets', impact: 'Converte o MRR de cada plano em quantidade estimada de vendas. Vazio = sem quantidade.' },
    { id: 'expOrigin', group: G.base, label: 'Origem da base', value: ORIGIN_LABEL[exp.origin], source: 'Informada', editable: true, settingsKey: 'expansion', impact: 'Quais clientes entram na projeção de upsell e cross-sell.' },
    { id: 'expScenario', group: G.base, label: 'Cenário de adoção', value: SCENARIO_LABEL[exp.scenario], source: 'Informada', editable: true, settingsKey: 'expansion', impact: 'Taxa de adoção aplicada a cada trilha.' },
    { id: 'expRamp', group: G.base, label: 'Meses de rampa', value: `${exp.rampMonths} meses`, source: 'Informada', editable: true, settingsKey: 'expansion', impact: 'Em quantos meses os contratos projetados são distribuídos.' },
    { id: 'expTracks', group: G.base, label: 'Trilhas de upsell e cross-sell', value: exp.tracks.length ? exp.tracks.map((t) => `${t.label}: ${t.adoptionPct.pessimista}/${t.adoptionPct.realista}/${t.adoptionPct.otimista}%`).join(' · ') : 'Nenhuma trilha', source: 'Informada', editable: true, settingsKey: 'expansion', impact: 'Planos elegíveis, tempo mínimo de casa e adoção (pessimista/realista/otimista) de cada trilha.' },
  ];
}

// ---- Comparação do plano simulado com as metas oficiais ----

/** Categorias oficiais (Cadastro de Metas) comparáveis ao plano. */
export const PLAN_GOAL_CATEGORIES = {
  mrrEnd: '9bf2da79-f47f-4215-b841-bbb3e91ee036', // Total de MRR
  newMrr: '87a3fa4f-2607-4fb8-a57a-80561c6cc686', // New MRR
  churnMrr: 'a6c3d4bc-559b-4d38-bd0f-9acbfebec01a', // Churn MRR
} as const;
export type ComparisonMetric = keyof typeof PLAN_GOAL_CATEGORIES;
export const COMPARISON_METRICS: Array<{ key: ComparisonMetric; label: string }> = [
  { key: 'mrrEnd', label: 'MRR final' }, { key: 'newMrr', label: 'New MRR' }, { key: 'churnMrr', label: 'Churn MRR' },
];

export interface OfficialGoalLike {
  scope?: string | null; user_id?: string | null; team_id?: string | null; campaign_id?: string | null;
  category_id: string | null; period_start: string; period_end: string;
  target_mrr: number | string | null; origem_cliente?: string | null;
}
export type MonthlyGoals = Record<string, Record<ComparisonMetric, number | null>>;

/**
 * Metas oficiais mensais Gerais (empresa, sem origem, sem vendedor/time/campanha)
 * por mês do ano. Metas que não cobrem exatamente um mês ficam de fora, para
 * não inventar um rateio; mês sem meta fica nulo.
 */
export function officialMonthlyGoals(goals: OfficialGoalLike[], year: number): MonthlyGoals {
  const out: MonthlyGoals = {};
  for (let m = 1; m <= 12; m++) out[`${year}-${String(m).padStart(2, '0')}`] = { mrrEnd: null, newMrr: null, churnMrr: null };
  const byCategory = new Map<string, ComparisonMetric>(Object.entries(PLAN_GOAL_CATEGORIES).map(([k, id]) => [id, k as ComparisonMetric]));
  for (const g of goals) {
    const metric = g.category_id ? byCategory.get(g.category_id) : undefined;
    if (!metric) continue;
    if ((g.scope || 'company') !== 'company' || g.user_id || g.team_id || g.campaign_id || (g.origem_cliente || '').trim()) continue;
    const ym = String(g.period_start).slice(0, 7);
    if (!out[ym] || String(g.period_end).slice(0, 7) !== ym) continue;
    const value = Number(g.target_mrr);
    if (!Number.isFinite(value) || value <= 0) continue;
    out[ym][metric] = (out[ym][metric] || 0) + value;
  }
  return out;
}

export interface ComparisonCell { plan: number | null; goal: number | null; diff: number | null; diffPct: number | null }
export interface ComparisonRow { yearMonth: string; metrics: Record<ComparisonMetric, ComparisonCell> }

/** Plano simulado ao lado da meta oficial: diferença = plano − meta; sem meta, sem diferença. */
export function compareWithGoals(planRows: PlanRow[], goals: MonthlyGoals): ComparisonRow[] {
  const cell = (plan: number | null | undefined, goal: number | null | undefined): ComparisonCell => {
    const p = plan == null ? null : roundMrr(plan);
    const g = goal == null ? null : roundMrr(goal);
    const diff = p != null && g != null ? p - g : null;
    return { plan: p, goal: g, diff, diffPct: diff != null && g ? Math.round((diff / g) * 1000) / 10 : null };
  };
  return planRows.map((r) => {
    const g = goals[r.yearMonth];
    return {
      yearMonth: r.yearMonth,
      metrics: { mrrEnd: cell(r.mrrEnd, g?.mrrEnd), newMrr: cell(r.newMrrTarget, g?.newMrr), churnMrr: cell(r.churnMrrTarget, g?.churnMrr) },
    };
  });
}
