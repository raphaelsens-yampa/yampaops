import { describe, it, expect } from "vitest";
import { churnedClients, isStale, portfolioRowsByStatus } from "@/lib/csChurn";
const r = (email: string, churned_at: string | null = null, mrr = 100) => ({ id: email + churned_at, email, mrr, churned_at } as any);
describe("csChurn", () => {
  it("cliente com troca de plano ainda ativo não é churn", () => {
    expect(churnedClients([r("a@x.com")], [r("A@x.com", "2026-11-01")])).toHaveLength(0);
  });
  it("mantém só a saída mais recente por e-mail", () => {
    const out = churnedClients([], [r("b@x.com", "2026-10-01", 50), r("b@x.com", "2026-11-05", 90)]);
    expect(out).toHaveLength(1);
    expect(out[0].mrr).toBe(90);
  });
  it("Churns lista todo o histórico, sem limite de 90 dias", () => {
    const out = portfolioRowsByStatus([], [r("c@x.com", "2026-11-01"), r("d@x.com", "2024-07-01")], "churns");
    expect(out.map((x) => x.email)).toEqual(["c@x.com", "d@x.com"]);
  });
  it("Todos reúne ativos e churns sem perder o CS responsável", () => {
    const churn = { ...r("b@x.com", "2026-10-01"), cs_user_id: "cs-1", is_active: false };
    const out = portfolioRowsByStatus([r("a@x.com")], [churn], "todos");
    expect(out.map((x) => x.email)).toEqual(["a@x.com", "b@x.com"]);
    expect(out[1].cs_user_id).toBe("cs-1");
  });
  it("Ativos não inclui clientes em churn", () => {
    const out = portfolioRowsByStatus([r("a@x.com")], [r("b@x.com", "2026-10-01")], "ativos");
    expect(out.map((x) => x.email)).toEqual(["a@x.com"]);
  });
  it("base com mais de 1 dia fica em alerta", () => {
    const now = new Date("2026-11-12T12:00:00Z");
    expect(isStale("2026-11-12T11:40:00Z", now)).toBe(false);
    expect(isStale("2026-11-10T11:40:00Z", now)).toBe(true);
  });
});
