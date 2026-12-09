import { describe, it, expect } from "vitest";
import { analyticalRows } from "@/lib/commercialOriginReport";

describe("analyticalRows", () => {
  it("computes LT/LTV per sale and stops at the first gap", () => {
    const monthly = new Map([["a@x", new Map([["2026-01", 100], ["2026-02", 100], ["2026-04", 100]])]]);
    const [r] = analyticalRows([{ email: "a@x", sale_date: "2026-01-10", kind: "novo", mrr: 100, origin_source: "metabase", plan: "+Controle" }], monthly, "2026-04");
    expect(r.lt).toBe(2);
    expect(r.ltv).toBe(200);
    expect(r.active).toBe(false);
    expect(r.family).toBe("+Controle");
  });
});

import { isExcludedSale } from "@/lib/commercialOriginReport";
describe("isExcludedSale", () => {
  it("drops Profit at R$65 only", () => {
    expect(isExcludedSale({ plan: "Profit", mrr: 65 })).toBe(true);
    expect(isExcludedSale({ plan: "+Lucro", mrr: 65 })).toBe(true);
    expect(isExcludedSale({ plan: "Profit", mrr: 178.65 })).toBe(false);
    expect(isExcludedSale({ plan: "+Controle", mrr: 65 })).toBe(false);
  });
});

import { hasBonusCurrentMrr } from "@/lib/commercialOriginReport";
describe("hasBonusCurrentMrr", () => {
  it("flags only a current R$65 MRR", () => {
    const m = new Map([["a", new Map([["2026-01", 65], ["2026-12", 199]])], ["b", new Map([["2026-12", 65]])]]);
    expect(hasBonusCurrentMrr(m, "a", "2026-12")).toBe(false);
    expect(hasBonusCurrentMrr(m, "b", "2026-12")).toBe(true);
  });
});
