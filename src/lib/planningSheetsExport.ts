/**
 * Abas do Planejamento Comercial para exportação (Google Sheets).
 * Só organiza números já calculados pelos helpers do planejamento; não recalcula regras.
 */
import { type PlanRow } from './commercialPlan';
import type { SellerLite } from '@/hooks/useCommercialPlan';
import { ORIGIN_LABELS, capacityForMonth, fourBlueQuantity, headcountForMonth, originSplitForMonth, type AnnualSettings } from './commercialTopDown';
import type { PlannedHire, QuotaMonthView } from './annualQuotas';
import type { AssumptionItem } from './commercialAssumptions';
import { AREA_ORIGIN_INDEXES, areaGoal, planGoalMonths, planQuantity, sellerPlanGoals } from './planGoalDistribution';
import { PLAN_FAMILY_NAMES } from './planFamilies';
import { sellerEffort } from './commercialEfficiency';
import { SCENARIOS, type Scenario, type TrackProjection } from './baseExpansion';
import { originConversionAnalysis } from './originConversion';
import { MRR_COLUMNS, planMrrBreakdown, mrrBreakdownTotals, type MarketingActuals } from './planMrrBreakdown';
import { CAMPAIGN_ARPA, type CampaignBenchmarks } from './campaignBenchmarks';

export type SheetCell = string | number | null;
/** headerRow: índice (base 0) da linha de cabeçalho da tabela, destacada e congelada na planilha. */
/** moneyColumns: colunas (base 0) com valores em dinheiro, formatadas como moeda sem centavos. */
/** totalRows: linhas (base 0) de totais, destacadas em cinza com letra preta em negrito. */
export interface SheetTab { title: string; headerRow: number; moneyColumns: number[]; totalRows: number[]; rows: SheetCell[][] }
/** Valor em dinheiro: marca a coluna como moeda na planilha. */
interface Money { money: number }
type BodyCell = SheetCell | Money;
const isMoney = (v: BodyCell): v is Money => typeof v === 'object' && v !== null;

export interface ExpansionExport {
  originLabel: string;
  scenario: Scenario;
  rampMonths: number;
  clients: number;
  baseMrr: number;
  plans: Array<{ plano: string; clientes: number; mrr: number; ticket: number }>;
  projections: TrackProjection[];
}

export interface PlanningExportInput {
  year: number;
  target: number;
  settings: AnnualSettings;
  /** Os 12 meses do plano Top-down do ano. */
  rows: PlanRow[];
  /** Vendedores ativos habilitados nas Premissas. */
  sellers: SellerLite[];
  hires: PlannedHire[];
  quotaView: QuotaMonthView[];
  assumptions: AssumptionItem[];
  /** null = usuário sem acesso ao Potencial da Base ou dados indisponíveis. */
  expansion: ExpansionExport | null;
  /** Médias do Histórico de Campanhas; null = indisponíveis. */
  campaignBenchmarks?: CampaignBenchmarks | null;
  marketingActuals?: MarketingActuals;
  unsavedAssumptions: boolean;
  generatedAt: string;
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const SC_LABEL: Record<Scenario, string> = { pessimista: 'Pessimista', realista: 'Realista', otimista: 'Otimista' };
const label = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]}/${ym.slice(2, 4)}`;
/** MRR sempre inteiro, arredondamento universal (.5 para cima). */
const int = (v: number | null | undefined): number | null => (v == null || !Number.isFinite(v) ? null : Math.floor(v + 0.5));
const r = (v: number | null | undefined): Money | null => { const n = int(v); return n == null ? null : { money: n }; };
const pct = (v: number | null | undefined): number | null => (v == null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);
const total = (list: Array<number | null | undefined>) => list.reduce<number>((a, b) => a + (b ?? 0), 0);

const isTotalLabel = (v: BodyCell | undefined) => typeof v === 'string' && /^Total\b/.test(v);
const average = (list: Array<number | null | undefined>) => { const v = list.filter((x): x is number => x != null && Number.isFinite(x)); return v.length ? pct(total(v) / v.length) : null; };

function tab(title: string, intro: string[], header: string[], body: BodyCell[][]): SheetTab {
  const lead: SheetCell[][] = [...intro.map((line) => [line]), ...(intro.length ? [[]] : [])];
  const moneyColumns = header.map((_, col) => col).filter((col) => body.some((row) => isMoney(row[col])));
  const totalRows = body.map((row, i) => (isTotalLabel(row[0]) ? lead.length + 1 + i : -1)).filter((i) => i >= 0);
  return { title, headerRow: lead.length, moneyColumns, totalRows, rows: [...lead, header, ...body.map((row) => row.map((v): SheetCell => (isMoney(v) ? v.money : (v as SheetCell))))] };
}

export function buildPlanningSheets(input: PlanningExportInput): SheetTab[] {
  const { year, target, settings: s, rows, sellers, hires, quotaView, assumptions, expansion } = input;
  const note = input.unsavedAssumptions ? ['Atenção: exportado com premissas alteradas e ainda não salvas.'] : [];
  const idx = (row: PlanRow) => Number(row.yearMonth.slice(5)) - 1;
  const splits = rows.map((row) => originSplitForMonth(s, idx(row), row.newMrrTarget || 0));
  const names = new Map<string, string>([...sellers.map((x) => [x.id, x.name] as [string, string]), ...hires.map((h) => [h.id, h.name] as [string, string])]);

  const detail = planMrrBreakdown(rows, s, input.campaignBenchmarks ?? null, input.marketingActuals ?? {});
  const totals = mrrBreakdownTotals(detail);
  const asCell = (key: string, unit: string, values: Record<string, number | null>): BodyCell => unit === 'money' ? r(values[key]) : unit === 'pct' ? pct(values[key]) : int(values[key]);
  const plano = tab('Plano de MRR', [
    `Planejamento Comercial ${year} · exportado em ${input.generatedAt}`,
    `Meta Geral de MRR em 31/12/${year}: R$ ${int(target)!.toLocaleString('pt-BR')} — todos os canais.`,
    ...note,
    'New MRR = Campanhas + Freetrials + Recuperação + Cross-sell + Parcerias (4blue e outros). Net MRR = New MRR + Upsell − Churn MRR − Downsell. Cross-sell = vendas de Complementos. Recuperação oficial do Metabase; abertura de vendas por pagamentos confirmados. Diferenças não são atribuídas a outra origem.',
    'Leads realizados vêm do Histórico de Campanhas; Freetrials são iniciados no mês. Conversão realizada = vendas ÷ entradas do mesmo mês, não uma safra. Sem registro = célula vazia. Totais: soma dos fluxos/volumes, média dos percentuais; estoque inicial/último MRR fim. Churn % usa MRR fim do mês anterior (janeiro usa dezembro das Premissas).',
    ...detail.filter(x => x.difference != null && Math.abs(x.difference) > 0.01).map(x => `Diferença não classificada ${label(x.month)}: R$ ${int(x.difference)} entre abertura paga e New MRR oficial.`),
  ], ['Mês', ...MRR_COLUMNS.map(c => c.label)], [
    ...detail.map(x => [label(x.month), ...MRR_COLUMNS.map(c => asCell(c.key, c.unit, x.values))]),
    ['Total do ano', ...MRR_COLUMNS.map(c => asCell(c.key, c.unit, totals))],
  ]);

  const qty4 = splits.map((split) => fourBlueQuantity(split[5], s.fourBlueTicket));
  const split = tab('Split por origem', [
    'New MRR de cada mês por origem. Mês sem campanha ou com MRR de campanha informado tem o restante redistribuído pelas outras origens.',
    ...note,
  ], ['Mês', 'Campanha no mês', ...ORIGIN_LABELS, 'Qtd. Parcerias (4blue e outros)', 'Total New MRR'], [
    ...rows.map((row, i): BodyCell[] => [label(row.yearMonth), (s.campaignByMonth?.[idx(row)] ?? true) ? 'Sim' : 'Não', ...splits[i].map(r), qty4[i], r(row.newMrrTarget)]),
    ['Total do ano', null, ...ORIGIN_LABELS.map((_, o) => r(total(splits.map((x) => x[o])))), s.fourBlueTicket ? total(qty4) : null, r(total(rows.map((x) => x.newMrrTarget)))],
  ]);

  const bench = input.campaignBenchmarks ?? null;
  const conversion = originConversionAnalysis(rows, s, bench);
  const campConv = s.campaignLeadSalesPct ?? bench?.leadConversionPct ?? null;
  const campCpl = s.campaignCpl ?? bench?.cpl ?? null;
  const dec = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const origemConversao = tab('Origem vs Conversão', [
    'New MRR + Upsell por origem e esforço de conversão. Novo · Sem campanha usa a conversão Vendas / Freetrials das Premissas; Novo · Campanha usa Lead → venda com a conversão e o CPL alvo das Premissas, que vêm preenchidos com as médias do Histórico de Campanhas.',
    campConv != null && campCpl != null
      ? `Campanhas: cada mês com campanha é uma campanha. ARPA de R$ ${CAMPAIGN_ARPA}; conversão Leads → venda de ${dec(campConv)}% (${s.campaignLeadSalesPct != null ? `informada nas Premissas${bench?.leadConversionPct != null ? `; média do Histórico de Campanhas: ${dec(bench.leadConversionPct)}%` : ''}` : `média de ${bench?.conversionCampaigns ?? 0} campanhas do Histórico de Campanhas`}); CPL alvo de R$ ${dec(campCpl)} (${s.campaignCpl != null ? `informado nas Premissas${bench?.cpl != null ? `; média do Histórico de Campanhas: R$ ${dec(bench.cpl)}` : ''}` : `média do CPL realizado de ${bench?.cplCampaigns ?? 0} campanhas`}). Investimento projetado = Leads alvo × CPL alvo.`
      : `Campanhas: ARPA de R$ ${CAMPAIGN_ARPA}. Médias do Histórico de Campanhas indisponíveis nesta exportação; CPL alvo e Investimento projetado ficaram vazios.`,
    'Recuperações, Upsell, Cross-sell e Origem Parcerias (4blue e outros) não são convertidos em volume. Volumes arredondados para cima; dias úteis de segunda a sexta, sem descontar feriados.',
    ...note,
  ], ['Período', 'Mês', 'Origem', 'Caminho de conversão', 'MRR alvo', '% do total', 'Conversão %', 'Vendas estimadas', 'Freetrials', 'Freetrials / dia útil', 'Leads alvo', 'CPL alvo', 'Investimento projetado'], [
    ...conversion.origins.map((origin): BodyCell[] => [
      'Total do ano', null, origin.origin, origin.path, r(origin.mrr), pct(origin.sharePct), pct(origin.conversionPct), origin.sales, origin.freetrials, null, origin.leads, r(origin.cpl), r(origin.investment),
    ]),
    ...conversion.monthly.map((month): BodyCell[] => [
      'Mensal', label(month.month), month.origin, month.path, r(month.mrr), pct(month.sharePct), pct(month.conversionPct), month.sales, month.freetrials, month.freetrialsPerDay, month.leads, r(month.cpl), r(month.investment),
    ]),
  ]);

  const resumoOrigem = tab('Resumo anual por origem', [
    'Resumo anual do New MRR + Upsell por origem, com o caminho de conversão e o esforço de cada uma. O detalhe mês a mês está na aba Origem vs Conversão.',
    ...note,
  ], ['Origem', 'Caminho de conversão', 'MRR alvo', '% do total', 'Conversão %', 'Vendas estimadas', 'Freetrials', 'Leads alvo', 'CPL alvo', 'Investimento projetado'], [
    ...conversion.origins.map((origin): BodyCell[] => [origin.origin, origin.path, r(origin.mrr), pct(origin.sharePct), pct(origin.conversionPct), origin.sales, origin.freetrials, origin.leads, r(origin.cpl), r(origin.investment)]),
    ['Total do ano', null, r(conversion.totalMrr), conversion.totalMrr > 0 ? 100 : null, null, conversion.totalSales, conversion.totalFreetrials, conversion.campaignLeads, null, r(conversion.campaignInvestment)],
  ]);

  const premissas = tab('Premissas', note, ['Grupo', 'Premissa', 'Valor', 'Fonte', 'Ajustável', 'O que muda no planejamento'],
    assumptions.map((a): BodyCell[] => [a.group, a.label, a.value, a.source, a.editable ? 'Sim' : 'Não', a.impact]));

  const columns = [...sellers.map((x) => x.id), ...hires.map((h) => h.id)];
  const cellOf = (v: QuotaMonthView, id: string) => v.cells.find((c) => c.sellerId === id);
  const quotas = tab('Quotas por vendedor', [
    'Quotas salvas de New MRR por vendedor. Contratações previstas entram a partir do mês de entrada; antes disso ficam vazias.',
    ...note,
  ], ['Mês', ...columns.map((id) => names.get(id) ?? id), 'Total distribuído', 'Alvo do plano', 'Diferença'], [
    ...quotaView.map((v): BodyCell[] => [label(v.month), ...columns.map((id) => { const c = cellOf(v, id); return c?.available ? r(c.value) : null; }), r(v.total), v.targetKnown ? r(v.target) : null, v.targetKnown ? r(v.total - v.target) : null]),
    ['Total do ano', ...columns.map((id) => r(total(quotaView.map((v) => { const c = cellOf(v, id); return c?.available ? c.value : 0; })))), r(total(quotaView.map((v) => v.total))), r(total(quotaView.map((v) => v.target))), r(total(quotaView.map((v) => v.total - v.target)))],
  ]);

  const goalMonths = planGoalMonths(rows, s).filter((m): m is NonNullable<typeof m> => m != null);
  const areaNote = ['Meta da área = Novo com e sem campanha, Recuperações, Upsell e Cross-sell; a Origem Parcerias (4blue e outros) fica fora. Cross-sell entra inteiro em Time Financeiro.', ...(goalMonths.length ? [] : ['Sem distribuição: informe o mix de planos nas Premissas.']), ...note];
  const planoMes = tab('Meta por plano e mes', areaNote, ['Mês', ...PLAN_FAMILY_NAMES.flatMap((n) => [`${n} (MRR)`, `${n} (vendas)`]), 'Meta da área'], [
    ...goalMonths.map((m): BodyCell[] => [label(m.month), ...m.plans.flatMap((v, p) => [r(v), planQuantity(v, s.planTickets?.[p])]), r(m.area)]),
    ...(goalMonths.length ? [['Total do ano', ...PLAN_FAMILY_NAMES.flatMap((_, p): BodyCell[] => { const v = total(goalMonths.map((m) => m.plans[p])); return [r(v), planQuantity(v, s.planTickets?.[p])]; }), r(total(goalMonths.map((m) => m.area)))] as BodyCell[]] : []),
  ]);
  const origemPlano = tab('Meta por origem e plano', areaNote, ['Mês', 'Origem', ...PLAN_FAMILY_NAMES, 'Total'],
    goalMonths.flatMap((m) => AREA_ORIGIN_INDEXES.map((o, i): BodyCell[] => [label(m.month), ORIGIN_LABELS[o], ...m.matrix[i].map(r), r(total(m.matrix[i]))])));
  const vendedorMes = tab('Meta por vendedor e mes', [...areaNote, 'Cada plano é rateado pela participação do vendedor nas quotas do mês (divisão igual quando não há quota).'], ['Mês', 'Vendedor', ...PLAN_FAMILY_NAMES, 'Meta da área', 'Quota do mês'],
    goalMonths.flatMap((m) => {
      const cells = (quotaView.find((q) => q.month === m.month)?.cells ?? []).filter((c) => c.available).map((c) => ({ sellerId: c.sellerId, value: c.value ?? 0 }));
      return sellerPlanGoals(m.plans, cells).map((g): BodyCell[] => [label(m.month), names.get(g.sellerId) ?? g.sellerId, ...g.plans.map(r), r(g.total), r(cells.find((c) => c.sellerId === g.sellerId)?.value)]);
    }));

  const arpa = s.commercialArpa ?? 200, conv = s.freetrialSalesPct ?? 12;
  const equipe = tab('Equipe e esforco', [
    `Equipe disponível = ${sellers.length} vendedores ativos habilitados + contratações já iniciadas. Capacidade por pessoa: ${s.capacity == null ? 'não informada' : `R$ ${int(s.capacity)!.toLocaleString('pt-BR')}/mês`} · produtividade ${s.rampPct}%.`,
    `Régua por vendedor: meta da área ÷ equipe disponível, com ARPA de R$ ${int(arpa)!.toLocaleString('pt-BR')} e ${conv}% dos Freetrials virando venda. Volumes arredondados para cima.`,
    ...note,
  ], ['Mês', 'Equipe disponível', 'New MRR alvo', 'Capacidade da equipe', 'Cobertura %', 'Equipe necessária', 'Contratações adicionais', 'Meta da área', 'Meta por vendedor', 'Vendas / vendedor', 'Vendas / semana', 'Freetrials / dia útil'],
    rows.map((row, i): BodyCell[] => {
      const headcount = headcountForMonth(s, idx(row) + 1, sellers.length);
      const c = capacityForMonth(row.newMrrTarget || 0, headcount, s.capacity, s.rampPct);
      const area = areaGoal(splits[i]);
      const e = sellerEffort(area, headcount, arpa, conv, row.yearMonth);
      return [label(row.yearMonth), headcount, r(row.newMrrTarget), r(c.available), pct(c.coverage), c.required, c.gap, r(area), r(e?.perSeller), e?.sales ?? null, e?.salesPerWeek ?? null, e?.freetrialsPerDay ?? null];
    }));

  const tabs = [plano, split, resumoOrigem, origemConversao, premissas, quotas, planoMes, origemPlano, vendedorMes, equipe];
  if (expansion) {
    const scenarioCols = SCENARIOS.flatMap((sc) => [`${SC_LABEL[sc]} · contratos`, `${SC_LABEL[sc]} · MRR/mês`, `${SC_LABEL[sc]} · margem/mês`]);
    tabs.push(tab('Potencial da Base', [
      `Base ativa: ${expansion.clients} clientes · R$ ${int(expansion.baseMrr)!.toLocaleString('pt-BR')} de MRR · origem ${expansion.originLabel} · cenário da rampa ${SC_LABEL[expansion.scenario]} · ${expansion.rampMonths} meses de rampa.`,
      ...note,
    ], ['Trilha', 'Elegíveis', 'Ticket', ...scenarioCols], [
      ...expansion.projections.map((p): BodyCell[] => [p.label, p.elegiveis, r(p.ticket), ...SCENARIOS.flatMap((sc) => [p.byScenario[sc].contratos, r(p.byScenario[sc].mrr), r(p.byScenario[sc].margemMensal)])]),
      ['Total', total(expansion.projections.map((p) => p.elegiveis)), null, ...SCENARIOS.flatMap((sc) => [total(expansion.projections.map((p) => p.byScenario[sc].contratos)), r(total(expansion.projections.map((p) => p.byScenario[sc].mrr))), r(total(expansion.projections.map((p) => p.byScenario[sc].margemMensal)))])],
    ]));
    tabs.push(tab('Base ativa por plano', note, ['Plano', 'Clientes', 'MRR', 'Ticket médio'],
      expansion.plans.map((p): BodyCell[] => [p.plano, p.clientes, r(p.mrr), r(p.ticket)])));
  }
  return tabs;
}
