import type { CsPortfolioRow } from "@/lib/csPortfolio";

export type PortfolioStatus = "ativos" | "churns" | "todos";
export type ChurnRow = CsPortfolioRow & { churned_at?: string | null };

/** Clientes em churn = e-mail sem nenhuma assinatura ativa; mantém a linha inativa mais recente. */
export function churnedClients(active: CsPortfolioRow[], inactive: ChurnRow[]): ChurnRow[] {
  const activeEmails = new Set(active.map((r) => r.email.toLowerCase()));
  const byEmail = new Map<string, ChurnRow>();
  for (const r of inactive) {
    const e = r.email.toLowerCase();
    if (activeEmails.has(e)) continue;
    const prev = byEmail.get(e);
    if (!prev || (r.churned_at || "") > (prev.churned_at || "")) byEmail.set(e, r);
  }
  return [...byEmail.values()].sort((a, b) => (b.churned_at || "").localeCompare(a.churned_at || ""));
}

/** Situação da carteira: churns mantêm os dados e o CS responsável; Todos reúne as duas visões. */
export function portfolioRowsByStatus(
  active: CsPortfolioRow[],
  inactive: ChurnRow[],
  status: PortfolioStatus,
): ChurnRow[] {
  const churns = churnedClients(active, inactive);
  if (status === "ativos") return active;
  if (status === "churns") return churns;
  return [...active, ...churns];
}

/** Selo de atualização: atrasado se a base tem mais de 1 dia. */
export function isStale(lastUpdate: string | null, now = new Date()): boolean {
  if (!lastUpdate) return true;
  return now.getTime() - new Date(lastUpdate).getTime() > 26 * 3600000;
}
