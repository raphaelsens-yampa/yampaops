import { describe, expect, it } from "vitest";
import { operationalOriginGoals, OPERATIONAL_DEFAULT_ORIGIN } from "@/lib/operationalOriginGoals";

const goal = (origin: string | null, target: number, category = "mrr") => ({
  origem_cliente: origin, target_mrr: target, category_id: category,
  period_start: "2026-12-01", period_end: "2026-12-31",
});

describe("origem das metas operacionais", () => {
  it("abre em Yampa", () => expect(OPERATIONAL_DEFAULT_ORIGIN).toBe("yampa"));
  it("usa a geral quando não há Yampa, sem incluir 4blue", () => {
    expect(operationalOriginGoals([goal(null, 100), goal("4Blue", 40)], "yampa").map(g => g.target_mrr)).toEqual([100]);
  });
  it("prioriza Yampa explícita sobre a geral da mesma categoria", () => {
    expect(operationalOriginGoals([goal(null, 100), goal("yampa", 80), goal(null, 20, "churn")], "yampa").map(g => g.target_mrr)).toEqual([80, 20]);
  });
  it("4blue nunca herda meta geral", () => {
    expect(operationalOriginGoals([goal(null, 100), goal("yampa", 80), goal("4Blue", 40)], "4blue").map(g => g.target_mrr)).toEqual([40]);
  });
  it("Todos soma Yampa e 4blue sem duplicar a geral", () => {
    expect(operationalOriginGoals([goal(null, 100), goal("yampa", 80), goal("4Blue", 40)], "all").reduce((s, g) => s + g.target_mrr, 0)).toBe(120);
  });
  it("não substitui meta de outro período", () => {
    const old = { ...goal("yampa", 80), period_start: "2026-11-01", period_end: "2026-11-30" };
    expect(operationalOriginGoals([goal(null, 100), old], "yampa").map(g => g.target_mrr)).toEqual([100, 80]);
  });
});