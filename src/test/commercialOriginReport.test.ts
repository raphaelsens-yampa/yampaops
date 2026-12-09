import { describe, expect, it } from "vitest";
import { activePercentage, cohortStats, monthlyByKind, totalsByKind, type OriginSale } from "@/lib/commercialOriginReport";

const sale = (email: string, sale_date: string, kind: OriginSale["kind"], mrr: number): OriginSale =>
  ({ email, sale_date, kind, mrr, origin_source: "metabase" });

describe("Novas Vendas × Origem", () => {
  const sales = [
    sale("a@x", "2026-01-10", "novo", 100),
    sale("b@x", "2026-01-20", "recuperado_yampa", 200),
    sale("c@x", "2026-03-05", "recuperado_4blue", 65),
  ];

  it("soma quantidade e MRR por origem no ano", () => {
    const t = totalsByKind(sales);
    expect(t.novo).toEqual({ count: 1, mrr: 100 });
    expect(t.recuperado_yampa).toEqual({ count: 1, mrr: 200 });
    expect(t.recuperado_4blue).toEqual({ count: 1, mrr: 65 });
  });

  it("gera os 12 meses e separa as safras", () => {
    const m = monthlyByKind(sales, 2026);
    expect(m).toHaveLength(12);
    expect(m[0].novo.count).toBe(1);
    expect(m[0].recuperado_yampa.mrr).toBe(200);
    expect(m[1].novo.count).toBe(0);
    expect(m[2].recuperado_4blue.count).toBe(1);
  });

  it("calcula ARPA pela receita dividida pelos meses de clientes observados em cada origem", () => {
    const entries = [
      sale("a@x", "2026-01-10", "novo", 100),
      sale("d@x", "2026-02-10", "novo", 200),
      sale("b@x", "2026-01-20", "recuperado_yampa", 300),
      sale("c@x", "2026-02-05", "recuperado_4blue", 65),
    ];
    const monthly = new Map([
      ["a@x", new Map([["2026-01", 100], ["2026-02", 150]])],
      ["d@x", new Map([["2026-02", 200]])],
      ["b@x", new Map([["2026-01", 300]])],
    ]);
    const c = cohortStats(entries, monthly, "2026-02");
    expect(c.novo.arpa).toBe(150); // (100 + 150 + 200) / 3 meses de clientes
    expect(c.recuperado_yampa.arpa).toBe(300);
    expect(c.recuperado_4blue.arpa).toBe(65);
    expect(cohortStats([], monthly, "2026-02").novo.arpa).toBeNull();
  });

  it("calcula o percentual que permanece ativo por origem em cada safra", () => {
    const entries = [
      sale("n1@x", "2026-01-10", "novo", 100),
      sale("n2@x", "2026-01-20", "novo", 100),
      sale("y@x", "2026-01-20", "recuperado_yampa", 200),
      sale("b@x", "2026-01-20", "recuperado_4blue", 65),
    ];
    const monthly = new Map([
      ["n1@x", new Map([["2026-02", 100]])],
      ["b@x", new Map([["2026-02", 65]])],
    ]);
    const stats = cohortStats(entries, monthly, "2026-02");
    expect(activePercentage(stats.novo)).toBe(50);
    expect(activePercentage(stats.recuperado_yampa)).toBe(0);
    expect(activePercentage(stats.recuperado_4blue)).toBe(100);
    expect(activePercentage(cohortStats([], monthly, "2026-02").novo)).toBeNull();
  });

  it("LT para no primeiro mês sem MRR e LTV soma o MRR observado", () => {
    const monthly = new Map([
      ["a@x", new Map([["2026-01", 100], ["2026-02", 120], ["2026-03", 120]])],
      ["b@x", new Map([["2026-01", 200], ["2026-03", 200]])],
    ]);
    const c = cohortStats(sales, monthly, "2026-03");
    expect(c.novo).toMatchObject({ clients: 1, avgLt: 3, avgLtv: 340, active: 1 });
    // b sumiu em fevereiro: retorno em março não estende o LT
    expect(c.recuperado_yampa).toMatchObject({ clients: 1, avgLt: 1, avgLtv: 200, active: 0 });
    // sem foto no mês da venda usa o MRR da venda
    expect(c.recuperado_4blue).toMatchObject({ avgLt: 1, avgLtv: 65, active: 1 });
  });
});
