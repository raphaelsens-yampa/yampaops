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
