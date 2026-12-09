/**
 * Relatórios Comerciais — Novas Vendas × Origem.
 * "Novo" = novo pagante oficial do Metabase; recuperados pela origem que o
 * cliente tinha antes do cancelamento (calculada no banco).
 */
import { isExcludedPlan, planFamily } from "@/lib/planFamilies";

export type OriginKind = "novo" | "recuperado_yampa" | "recuperado_4blue";
export const ORIGIN_KINDS: OriginKind[] = ["novo", "recuperado_yampa", "recuperado_4blue"];
export const ORIGIN_LABEL: Record<OriginKind, string> = {
  novo: "Novo (CNPJ nunca cliente)",
  recuperado_yampa: "Recuperado Yampa",
  recuperado_4blue: "Recuperado 4blue",
};

export interface OriginSale {
  email: string;
  sale_date: string;
  kind: OriginKind;
  mrr: number;
  origin_source: string;
  plan?: string;
}

export interface KindTotals { count: number; mrr: number }
export type MonthRow = { month: string } & Record<OriginKind, KindTotals>;

const empty = (): Record<OriginKind, KindTotals> => ({
  novo: { count: 0, mrr: 0 }, recuperado_yampa: { count: 0, mrr: 0 }, recuperado_4blue: { count: 0, mrr: 0 },
});

export function totalsByKind(sales: OriginSale[]): Record<OriginKind, KindTotals> {
  const out = empty();
  for (const s of sales) { out[s.kind].count++; out[s.kind].mrr += Number(s.mrr) || 0; }
  return out;
}

/** Linhas de jan..dez do ano, preenchendo meses sem vendas. */
export function monthlyByKind(sales: OriginSale[], year: number): MonthRow[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`;
    return { month, ...totalsByKind(sales.filter((s) => s.sale_date.slice(0, 7) === month)) };
  });
}

const idx = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;

export interface CohortStats { clients: number; initialMrr: number; avgLt: number | null; avgLtv: number | null; arpa: number | null; revenue: number; active: number }

export function activePercentage(stats: Pick<CohortStats, "clients" | "active">): number | null {
  return stats.clients > 0 ? stats.active / stats.clients * 100 : null;
}

export interface PlanDistribution { kind: OriginKind; plan: string; count: number; mrr: number; active: number }

/** Entry-plan distribution, using the same uninterrupted retention as the cohort. */
export function planDistribution(sales: OriginSale[], monthly: Map<string, Map<string, number>>, currentMonth: string): PlanDistribution[] {
  const groups = new Map<string, PlanDistribution>();
  for (const sale of sales) {
    const rawPlan = sale.plan?.trim() || "Sem plano identificado";
    if (isExcludedPlan(rawPlan)) continue;
    const plan = planFamily(rawPlan) ?? rawPlan;
    const key = `${sale.kind}|${plan}`;
    const row = groups.get(key) ?? { kind: sale.kind, plan, count: 0, mrr: 0, active: 0 };
    row.count++;
    row.mrr += Number(sale.mrr) || 0;
    row.active += cohortStats([sale], monthly, currentMonth)[sale.kind].active;
    groups.set(key, row);
  }
  return [...groups.values()].sort((a, b) => ORIGIN_KINDS.indexOf(a.kind) - ORIGIN_KINDS.indexOf(b.kind) || b.count - a.count || a.plan.localeCompare(b.plan));
}

export function planPieData(rows: PlanDistribution[], metric: "count" | "mrr") {
  const groups = new Map<string, number>();
  for (const row of rows) {
    const name = planFamily(row.plan) ?? "Sem enquadramento";
    groups.set(name, (groups.get(name) ?? 0) + row[metric]);
  }
  return [...groups].map(([name, value]) => ({ name, value })).filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
}

/**
 * LT = meses consecutivos com MRR na foto mensal a partir do mês da venda
 * (o mês da venda sempre conta); LTV = soma do MRR desses meses.
 * Cada cliente entra uma vez por origem, pela primeira venda do ano.
 */
export function cohortStats(
  sales: OriginSale[],
  monthly: Map<string, Map<string, number>>,
  currentMonth: string,
): Record<OriginKind, CohortStats> {
  const first = new Map<string, OriginSale>();
  for (const s of [...sales].sort((a, b) => a.sale_date.localeCompare(b.sale_date))) {
    const key = `${s.kind}|${s.email}`;
    if (!first.has(key)) first.set(key, s);
  }
  const acc: Record<OriginKind, { n: number; init: number; lt: number; rev: number; active: number }> = {
    novo: { n: 0, init: 0, lt: 0, rev: 0, active: 0 },
    recuperado_yampa: { n: 0, init: 0, lt: 0, rev: 0, active: 0 },
    recuperado_4blue: { n: 0, init: 0, lt: 0, rev: 0, active: 0 },
  };
  const end = idx(currentMonth);
  for (const s of first.values()) {
    const a = acc[s.kind];
    const mine = monthly.get(s.email);
    const start = idx(s.sale_date);
    let lt = 0, rev = 0;
    for (let m = start; m <= end; m++) {
      const ym = `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
      const v = mine?.get(ym);
      if (m === start) { lt++; rev += v ?? Number(s.mrr); continue; }
      if (!v || v <= 0) break;
      lt++; rev += v;
    }
    a.n++; a.init += Number(s.mrr) || 0; a.lt += lt; a.rev += rev;
    if (lt === end - start + 1) a.active++;
  }
  const out = {} as Record<OriginKind, CohortStats>;
  for (const k of ORIGIN_KINDS) {
    const a = acc[k];
    out[k] = { clients: a.n, initialMrr: a.init, avgLt: a.n ? a.lt / a.n : null, avgLtv: a.n ? a.rev / a.n : null, arpa: a.lt ? a.rev / a.lt : null, revenue: a.rev, active: a.active };
  }
  return out;
}

export interface AnalyticalRow {
  email: string; saleDate: string; safra: string; kind: OriginKind; plan: string; family: string;
  entryMrr: number; lt: number; ltv: number; active: boolean; currentMrr: number | null; originSource: string;
}

/** One row per sale, with LT/LTV/active computed by the same rule as the cohort. */
export function analyticalRows(sales: OriginSale[], monthly: Map<string, Map<string, number>>, currentMonth: string): AnalyticalRow[] {
  const end = idx(currentMonth);
  return [...sales].sort((a, b) => a.sale_date.localeCompare(b.sale_date) || a.email.localeCompare(b.email)).map((s) => {
    const mine = monthly.get(s.email);
    const start = idx(s.sale_date);
    let lt = 0, ltv = 0;
    for (let m = start; m <= end; m++) {
      const v = mine?.get(`${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`);
      if (m === start) { lt++; ltv += v ?? Number(s.mrr); continue; }
      if (!v || v <= 0) break;
      lt++; ltv += v;
    }
    const plan = s.plan?.trim() || "Sem plano identificado";
    return {
      email: s.email, saleDate: s.sale_date.slice(0, 10), safra: s.sale_date.slice(0, 7), kind: s.kind, plan,
      family: isExcludedPlan(plan) ? "Fora da análise de planos" : planFamily(plan) ?? "Sem enquadramento",
      entryMrr: Number(s.mrr) || 0, lt, ltv, active: lt === end - start + 1,
      currentMrr: mine?.get(currentMonth) ?? null, originSource: s.origin_source,
    };
  });
}

/** Profit/+Lucro at R$65 is the 4blue bonus price, not a real sale: excluded from the whole report. */
export function isExcludedSale(s: Pick<OriginSale, "plan" | "mrr">): boolean {
  return planFamily(s.plan ?? "") === "+Lucro" && Math.abs((Number(s.mrr) || 0) - 65) < 0.005;
}

/** Customers whose current MRR is exactly R$65 (4blue bonus) leave the report, whatever they paid at entry. */
export function hasBonusCurrentMrr(monthly: Map<string, Map<string, number>>, email: string, currentMonth: string): boolean {
  const v = monthly.get(email)?.get(currentMonth);
  return v != null && Math.abs(v - 65) < 0.005;
}
