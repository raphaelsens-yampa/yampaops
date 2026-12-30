import type { PlanRow } from './commercialPlan';
import { operationalPaidOperation, type OperationalPaidConversion } from './operationalPaidOperation';
import { isCampaignConversion, type CampaignContext } from './stripeConversions';
import { isCrossSellPlan } from './crossSell';
import type { ExpansionTrack, OriginFilter, Scenario } from './baseExpansion';

/** Premissas do Potencial da Base guardadas junto do plano anual. */
export interface ExpansionAssumptions { origin?: OriginFilter; scenario?: Scenario; rampMonths?: number; tracks?: ExpansionTrack[] }

export const ORIGIN_LABELS = ['Novo · Campanha', 'Novo · Sem campanha', 'Recuperações', 'Upsell', 'Cross-sell', 'Origem Parcerias (4blue e outros)'] as const;
export interface AnnualSettings {
  enabled: boolean;
  scope?: "general";
  fourBlueTicket?: number | null;
  startMrr: number;
  churnMrr: number;
  /** Downsell MRR mensal previsto; ausente = 0. */
  downsellMrr?: number;
  /** Distribuição base do crescimento líquido (sazonalidade); vale para os meses sem taxa travada. */
  weights: number[];
  /** Taxa de crescimento travada em cada mês (% a.m. sobre o MRR do mês anterior); null = automático. */
  growthPctByMonth?: Array<number | null>;
  shares: number[];
  sellerIds: string[];
  capacity: number | null;
  rampPct: number;
  extraHeadcount?: number;
  /** Primeiro mês (1–12) em que as contratações previstas ficam disponíveis. */
  extraHeadcountStartMonth?: number;
  /** Quantidade de contratações em cada mês, janeiro a dezembro. Substitui os campos legados. */
  hiresByMonth?: number[];
  /** Quotas das contratações previstas: uma linha por contratação (ordem de entrada) × 12 meses; null = não informada. */
  hireQuotas?: Array<Array<number | null>>;
  /** Cobertura alvo do pipeline (1 = 100% da meta). */
  targetCoverage?: number;
  /** Meses de histórico usados no rateio de quotas. */
  quotaWindowMonths?: number;
  /** Funil do CRM usado na cobertura de pipeline. */
  funnelId?: string;
  expansion?: ExpansionAssumptions;
  /** Referências informadas para a régua Freetrial → venda comercial. */
  commercialArpa?: number;
  freetrialSalesPct?: number;
  /** Conversão Leads → venda das campanhas, em %. Vazio = média do Histórico de Campanhas. */
  campaignLeadSalesPct?: number | null;
  /** CPL alvo das campanhas, em R$. Vazio = média do Histórico de Campanhas. */
  campaignCpl?: number | null;
  /** Campanha no mês (janeiro a dezembro). Ausente = todos os meses com campanha. */
  campaignByMonth?: boolean[];
  /** MRR esperado com campanhas em cada mês; null = usa o percentual do split. */
  campaignMrrByMonth?: Array<number | null>;
  /** Mix de planos (%) por mês: 12 linhas × 5 famílias, cada linha somando 100. */
  planMixByMonth?: number[][];
  /** Ticket por família de plano, usado só para estimar quantidades. */
  planTickets?: Array<number | null>;
}
const MONTH_NAMES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const brl = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;
function campaignIssue(target: number, s: Partial<AnnualSettings>): string | null {
  const on = s.campaignByMonth, mrr = s.campaignMrrByMonth;
  if (on !== undefined && (!Array.isArray(on) || on.length !== 12 || on.some(v => typeof v !== 'boolean'))) return 'Informe Sim ou Não para a campanha em cada um dos 12 meses.';
  if (mrr !== undefined && (!Array.isArray(mrr) || mrr.length !== 12 || mrr.some(v => v != null && (!Number.isFinite(v) || v < 0)))) return 'O MRR esperado com campanhas deve ser um valor não negativo ou ficar vazio.';
  if (on === undefined && mrr === undefined) return null;
  const net = annualNetGains(target, s);
  const others = s.shares!.slice(1).reduce((a, b) => a + b, 0);
  for (let i = 0; i < 12; i++) {
    const newMrr = (cents(net[i]) + cents(s.churnMrr!) + cents(s.downsellMrr ?? 0)) / 100;
    const active = on?.[i] ?? true, value = mrr?.[i] ?? null;
    if (active && value == null) continue;
    const campaign = active ? value! : 0;
    if (campaign > newMrr) return `O MRR de campanha de ${MONTH_NAMES[i]} (${brl(campaign)}) supera o New MRR do mês (${brl(newMrr)}).`;
    if (newMrr - campaign > 0 && others <= 0) return `Em ${MONTH_NAMES[i]} a meta precisa ser redistribuída: informe participação em outra origem além de Novo · Campanha.`;
  }
  return null;
}
function planMixIssue(s: Partial<AnnualSettings>): string | null {
  const mix = s.planMixByMonth, tickets = s.planTickets;
  if (mix !== undefined) {
    if (!Array.isArray(mix) || mix.length !== 12) return 'Informe o mix de planos dos 12 meses.';
    const bad = mix.findIndex(row => !Array.isArray(row) || row.length !== 5 || row.some(v => !Number.isFinite(v) || v < 0) || Math.abs(row.reduce((a, b) => a + b, 0) - 100) > 0.001);
    if (bad >= 0) return `O mix de planos de ${MONTH_NAMES[bad]} deve somar 100%, sem valores negativos.`;
  }
  if (tickets !== undefined && (!Array.isArray(tickets) || tickets.length !== 5 || tickets.some(v => v != null && (!Number.isFinite(v) || v <= 0)))) return 'Informe tickets por plano positivos ou deixe vazio.';
  return null;
}
export function validateAnnual(target: number, s: Partial<AnnualSettings> | null | undefined): string | null {
  if (!s || typeof s !== 'object') return 'Complete as premissas do plano anual.';
  if (!Number.isFinite(target) || target <= 0) return 'Informe uma meta final positiva.';
  if (!Number.isFinite(s.startMrr) || s.startMrr <= 0 || target < s.startMrr) return 'A base inicial deve ser positiva e não superar a meta final.';
  if (!Number.isFinite(s.churnMrr) || s.churnMrr < 0) return 'Informe um Churn MRR mensal válido.';
  if (s.downsellMrr !== undefined && (!Number.isFinite(s.downsellMrr) || s.downsellMrr < 0)) return 'Informe um Downsell MRR mensal válido.';
  if (!Array.isArray(s.weights) || s.weights.length !== 12 || s.weights.some(v => !Number.isFinite(v) || v < 0) || !s.weights.some(v => v > 0)) return 'Informe 12 pesos de sazonalidade não negativos, com pelo menos um positivo.';
  if (!Array.isArray(s.shares) || s.shares.length !== 6 || s.shares.some(v => !Number.isFinite(v) || v < 0) || Math.abs(s.shares.reduce((a,b)=>a+b,0)-100)>0.001) return 'A distribuição por origem deve somar 100%.';
  if (s.capacity !== null && (!Number.isFinite(s.capacity) || s.capacity <= 0)) return 'A capacidade por vendedor deve ser positiva ou ficar vazia.';
  if (!Number.isFinite(s.rampPct) || s.rampPct <= 0 || s.rampPct > 100) return 'A produtividade deve ficar entre 1% e 100%.';
  if (s.hiresByMonth !== undefined) {
    if (!Array.isArray(s.hiresByMonth) || s.hiresByMonth.length !== 12 || s.hiresByMonth.some(v => !Number.isInteger(v) || v < 0)) return 'Informe 12 quantidades mensais de contratações, todas inteiras e não negativas (zero = nenhuma).';
  } else {
    if (!Number.isInteger(s.extraHeadcount ?? 0) || (s.extraHeadcount ?? 0) < 0) return 'Contratações previstas devem ser um número inteiro não negativo.';
    if (!Number.isInteger(s.extraHeadcountStartMonth ?? 1) || (s.extraHeadcountStartMonth ?? 1) < 1 || (s.extraHeadcountStartMonth ?? 1) > 12) return 'Informe um mês de entrada do headcount entre janeiro e dezembro.';
  }
  if (s.hireQuotas !== undefined && (!Array.isArray(s.hireQuotas) || s.hireQuotas.some(row => !Array.isArray(row) || row.length !== 12 || row.some(v => v != null && (!Number.isFinite(v) || v < 0))))) return 'As quotas das contratações devem ser valores não negativos nos 12 meses.';
  if (monthlyHires(s).some(v => v > 0) && !annualDistributionWeights(s).some(v => v > 0)) return 'A sazonalidade deve incluir pelo menos um mês com equipe disponível.';
  const growth = growthIssue(target, s);
  if (growth) return growth;
  if (s.fourBlueTicket != null && (!Number.isFinite(s.fourBlueTicket) || s.fourBlueTicket <= 0)) return 'Informe um ticket de Parcerias positivo ou deixe vazio.';
  if (s.targetCoverage != null && (!Number.isFinite(s.targetCoverage) || s.targetCoverage <= 0)) return 'A cobertura alvo do pipeline deve ser positiva.';
  if (s.quotaWindowMonths != null && (!Number.isInteger(s.quotaWindowMonths) || s.quotaWindowMonths < 1 || s.quotaWindowMonths > 24)) return 'A janela de histórico das quotas deve ficar entre 1 e 24 meses.';
  if (s.commercialArpa != null && (!Number.isFinite(s.commercialArpa) || s.commercialArpa <= 0)) return 'Informe um ARPA comercial positivo.';
  if (s.freetrialSalesPct != null && (!Number.isFinite(s.freetrialSalesPct) || s.freetrialSalesPct <= 0 || s.freetrialSalesPct > 100)) return 'A conversão Vendas / Freetrials deve ficar acima de 0% e até 100%.';
  if (s.campaignLeadSalesPct != null && (!Number.isFinite(s.campaignLeadSalesPct) || s.campaignLeadSalesPct <= 0 || s.campaignLeadSalesPct > 100)) return 'A conversão Leads → venda das campanhas deve ficar acima de 0% e até 100%; use a média do histórico se não quiser informar.';
  if (s.campaignCpl != null && (!Number.isFinite(s.campaignCpl) || s.campaignCpl <= 0)) return 'O CPL alvo das campanhas deve ser positivo; use a média do histórico se não quiser informar.';
  const extra = campaignIssue(target, s) ?? planMixIssue(s);
  if (extra) return extra;
  const ramp = s.expansion?.rampMonths;
  if (ramp != null && (!Number.isInteger(ramp) || ramp < 1 || ramp > 36)) return 'A rampa do Potencial da Base deve ficar entre 1 e 36 meses.';
  return null;
}
export const roundMrr = (v: number) => Math.round(v);
export function normalizeAnnual(s: Partial<AnnualSettings>): Partial<AnnualSettings> {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return {};
  const normalized = {...s, ...(Array.isArray(s.shares) ? {shares:s.shares.length===5?[...s.shares,0]:s.shares}:{}), ...(s.startMrr!=null?{startMrr:roundMrr(s.startMrr)}:{}), ...(s.churnMrr!=null?{churnMrr:roundMrr(s.churnMrr)}:{}), ...(s.downsellMrr!=null?{downsellMrr:roundMrr(s.downsellMrr)}:{}), ...(s.capacity!=null?{capacity:roundMrr(s.capacity)}:{})};
  for (const key of ['weights','growthPctByMonth','shares','sellerIds','campaignByMonth','campaignMrrByMonth','planMixByMonth','planTickets'] as const) if (!Array.isArray(normalized[key])) delete normalized[key];
  // Quotas de contratações que saíram do calendário são descartadas; antes do mês de entrada não há quota.
  if (Array.isArray(normalized.hireQuotas)) {
    const entries = monthlyHires(normalized).flatMap((n, i) => Array(Number.isInteger(n) && n > 0 ? n : 0).fill(i));
    normalized.hireQuotas = entries.map((entry, h) => Array.from({length:12}, (_, m) => { const v = (normalized.hireQuotas as unknown[][])[h]?.[m]; return m >= entry && typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null; }));
  } else delete normalized.hireQuotas;
  return normalized;
}
export function fourBlueQuantity(mrr: number, ticket: number | null | undefined): number | null {
  return ticket != null && ticket > 0 ? Math.round(mrr/ticket) : null;
}
export function activePlanningSellers<T extends {user_id:string;is_active:boolean|null;full_name:string|null}>(profiles:T[], ids:Set<string>) {
  return profiles.filter(p=>p.is_active===true && ids.has(p.user_id) && !/^4\s*blue$/i.test(p.full_name||''));
}
const cents = (v: number) => Math.round(v * 100);
/** Largest remainder allocation conserves every cent, even with zero-weight months. */
export function allocateMoney(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a,b)=>a+b,0);
  if (sum <= 0 || total < 0) throw new Error('Distribuição inválida');
  const exact = weights.map(w => cents(total)*w/sum);
  const parts = exact.map(Math.floor);
  const order = exact.map((v,i)=>({i,r:v-parts[i]})).sort((a,b)=>b.r-a.r || a.i-b.i);
  for(let i=0,left=cents(total)-parts.reduce((a,b)=>a+b,0);i<left;i++) parts[order[i%order.length].i]++;
  return parts.map(v=>v/100);
}
/**
 * Split do New MRR de um mês. Sem valor de campanha informado, segue o percentual do split.
 * Com valor informado (ou mês sem campanha = zero), o restante vai às outras origens na proporção do split.
 */
export function monthlyOriginSplit(newMrr: number, shares: number[], campaignOn = true, campaignMrr: number | null = null): number[] {
  if (campaignOn && campaignMrr == null) return allocateMoney(newMrr, shares);
  const campaign = campaignOn ? campaignMrr! : 0;
  if (campaign < 0 || cents(campaign) > cents(newMrr)) throw new Error('O MRR de campanha não pode superar o New MRR do mês.');
  const rest = (cents(newMrr) - cents(campaign)) / 100;
  if (rest === 0) return shares.map((_, i) => (i === 0 ? cents(campaign) / 100 : 0));
  const split = allocateMoney(rest, shares.map((v, i) => (i === 0 ? 0 : v)));
  split[0] = cents(campaign) / 100;
  return split;
}
/** MRR de campanha que o percentual do split daria em cada mês, ao lado do New MRR do mês; null com premissas inválidas. */
export function suggestedCampaignMrr(year: number, target: number, s: AnnualSettings): Array<{ campaign: number; newMrr: number }> | null {
  try {
    return buildAnnualPlan(year, target, { ...s, campaignByMonth: undefined, campaignMrrByMonth: undefined })
      .map((r) => ({ campaign: roundMrr(allocateMoney(r.newMrrTarget || 0, s.shares)[0]), newMrr: r.newMrrTarget || 0 }));
  } catch {
    return null;
  }
}
/** Split do mês (0 = janeiro) com a campanha cadastrada nas premissas. */
export function originSplitForMonth(s: Partial<AnnualSettings>, monthIndex: number, newMrr: number): number[] {
  return monthlyOriginSplit(newMrr, s.shares ?? [], s.campaignByMonth?.[monthIndex] ?? true, s.campaignMrrByMonth?.[monthIndex] ?? null);
}
export function buildAnnualPlan(year: number, target: number, s: AnnualSettings): PlanRow[] {
  const error = validateAnnual(target,s); if(error) throw new Error(error);
  const net = annualNetGains(target,s);
  let start = cents(s.startMrr)/100;
  const downsell = cents(s.downsellMrr ?? 0)/100;
  return net.map((gain,i)=>{
    const end=(cents(start)+cents(gain))/100;
    const newMrr=(cents(gain)+cents(s.churnMrr)+cents(downsell))/100;
    const split=originSplitForMonth(s,i,newMrr);
    const row: PlanRow={yearMonth:`${year}-${String(i+1).padStart(2,'0')}`,growthPct:gain/start*100,newMrrTarget:newMrr,churnMrrTarget:cents(s.churnMrr)/100,downsellMrrTarget:downsell,netMrrTarget:gain,mrrStart:start,mrrEnd:end,upsellTarget:split[3],ativosStart:null,ativosTarget:null,dealsTarget:null,source:'generated',realized:null};
    start=end; return row;
  });
}
/** Lê o calendário; planos antigos mantêm a quantidade no mês já escolhido. */
export function monthlyHires(s: Partial<AnnualSettings>): number[] {
  if (Array.isArray(s.hiresByMonth)) return s.hiresByMonth;
  return Array.from({length:12}, (_, i) => i + 1 === (s.extraHeadcountStartMonth ?? 1) ? s.extraHeadcount ?? 0 : 0);
}
/** Contratações acumulam a partir do próprio mês de entrada. */
export function headcountForMonth(s: Partial<AnnualSettings>, month: number, activeCount = s.sellerIds?.length ?? 0): number {
  return activeCount + monthlyHires(s).slice(0, month).reduce((a, b) => a + b, 0);
}
/** Sazonalidade × equipe disponível; sem contratações, conserva os pesos originais. */
export function annualDistributionWeights(s: Partial<AnnualSettings>): number[] {
  return (s.weights ?? []).map((weight, i) => weight * (monthlyHires(s).some(v => v > 0) ? headcountForMonth(s, i + 1) : 1));
}
/** Taxas travadas dos 12 meses; null = mês automático. */
export function lockedGrowth(s: Partial<AnnualSettings>): Array<number | null> {
  const g = Array.isArray(s.growthPctByMonth) ? s.growthPctByMonth : [];
  return Array.from({ length: 12 }, (_, i) => (typeof g[i] === 'number' ? g[i] : null));
}
/** Ganhos mensais em centavos quando os meses automáticos dividem `autoCents` pela distribuição base. */
function gainsWithLocks(s: Partial<AnnualSettings>, autoCents: number): number[] {
  const locks = lockedGrowth(s);
  const w = annualDistributionWeights(s).map((v, i) => (locks[i] == null ? v : 0));
  const auto = autoCents > 0 && w.some(v => v > 0) ? allocateMoney(autoCents / 100, w).map(cents) : w.map(() => 0);
  let mrr = cents(s.startMrr!);
  return locks.map((p, i) => { const g = p == null ? auto[i] : Math.round(mrr * p / 100); mrr += g; return g; });
}
/** MRR de dezembro só com as taxas travadas, com os meses automáticos sem crescimento. */
export function lockedRatesEndMrr(s: Partial<AnnualSettings>): number {
  return (cents(s.startMrr!) + gainsWithLocks(s, 0).reduce((a, b) => a + b, 0)) / 100;
}
/**
 * Crescimento líquido de cada mês. Mês com taxa travada cresce essa taxa sobre o MRR do mês anterior;
 * os meses automáticos dividem o que falta para a meta de dezembro na proporção da distribuição base.
 */
export function annualNetGains(target: number, s: Partial<AnnualSettings>): number[] {
  const locks = lockedGrowth(s);
  const weights = annualDistributionWeights(s);
  if (!locks.some(v => v != null)) return allocateMoney(target - s.startMrr!, weights);
  const total = cents(target) - cents(s.startMrr!);
  const autoSum = weights.reduce((a, v, i) => a + (locks[i] == null ? v : 0), 0);
  const onlyLocked = lockedRatesEndMrr(s);
  if (autoSum <= 0) {
    const gains = gainsWithLocks(s, 0), residual = total - gains.reduce((a, b) => a + b, 0);
    if (Math.abs(residual) > 100) throw new Error(`Com as taxas informadas, dezembro fecha em ${brl(onlyLocked)}, não na meta de ${brl(target)}. Deixe ao menos um mês no automático ou ajuste a meta de MRR.`);
    gains[11] += residual;
    return gains.map(v => v / 100);
  }
  if (cents(onlyLocked) > cents(target)) throw new Error(`Só com as taxas travadas, dezembro já fecha em ${brl(onlyLocked)}, acima da meta de ${brl(target)}. Reduza alguma taxa ou aumente a meta de MRR.`);
  // O MRR final é linear no total dos meses automáticos: resolve e acerta os centavos.
  let a = cents(s.startMrr!), b = 0;
  locks.forEach((p, i) => { if (p == null) b += weights[i] / autoSum; else { a *= 1 + p / 100; b *= 1 + p / 100; } });
  let auto = Math.max(0, Math.round((cents(target) - a) / b));
  let gains = gainsWithLocks(s, auto);
  for (let n = 0; n < 30; n++) {
    const residual = total - gains.reduce((x, y) => x + y, 0);
    if (!residual || auto + residual < 0) break;
    auto += residual; gains = gainsWithLocks(s, auto);
  }
  const residual = total - gains.reduce((x, y) => x + y, 0);
  if (residual) { let last = 11; while (last > 0 && !(locks[last] == null && weights[last] > 0)) last--; gains[last] += residual; }
  return gains.map(v => v / 100);
}
function growthIssue(target: number, s: Partial<AnnualSettings>): string | null {
  const g = s.growthPctByMonth;
  if (g === undefined) return null;
  if (!Array.isArray(g) || g.length !== 12 || g.some(v => v != null && (!Number.isFinite(v) || v < 0 || v > 100))) return 'Informe taxas de crescimento mensais entre 0% e 100%, ou deixe o mês no automático.';
  try { annualNetGains(target, s); return null; } catch (e) { return e instanceof Error ? e.message : 'Taxas de crescimento inválidas.'; }
}
/** Taxa de crescimento (% a.m.) de cada mês do plano; null quando as premissas não fecham. */
export function monthlyGrowthRates(target: number, s: Partial<AnnualSettings>): number[] | null {
  try {
    if (!Number.isFinite(s.startMrr) || s.startMrr! <= 0 || !Number.isFinite(target)) return null;
    let mrr = s.startMrr!;
    return annualNetGains(target, s).map(g => { const r = g / mrr * 100; mrr += g; return r; });
  } catch { return null; }
}
export function capacityForMonth(target: number, headcount: number, capacity: number | null, rampPct: number) {
  if(capacity == null || capacity <= 0) return {available:null,coverage:null,required:null,gap:null};
  const effective=capacity*rampPct/100;
  if(effective <= 0) return {available:null,coverage:null,required:null,gap:null};
  const required=Math.ceil(target/effective);
  return {available:headcount*effective,coverage:target>0?headcount*effective/target*100:null,required,gap:Math.max(0,required-headcount)};
}
export interface PlanningConversion extends OperationalPaidConversion {
  customer_email: string | null; coupon_id: string | null; origem_cliente: string | null;
  plan_name?: string | null; product_name?: string | null;
}
export function planningOrigin(row: PlanningConversion, ctx: CampaignContext): {index:number;value:number} | null {
  if(row.customer_email?.trim().toLowerCase()==='lau.marcelly@gmail.com') return null;
  const op=operationalPaidOperation(row); if(!op) return null;
  const index=(row.origem_cliente||'').trim().toLowerCase()==='4blue'?5:isCrossSellPlan(row.plan_name || row.product_name)?4:op.type==='Upsell'?3:op.type==='Recuperado'?2:isCampaignConversion(row,ctx)?0:1;
  return {index,value:op.value};
}
