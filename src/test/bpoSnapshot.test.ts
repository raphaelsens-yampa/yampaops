import { describe, expect, it } from "vitest";
import { completeBpoSnapshotDates } from "../../supabase/functions/_shared/bpoSnapshot";

describe("BPO update snapshot", () => {
  it("falls back to December 6 when December 7 has no official totals", () => {
    expect(completeBpoSnapshotDates([
      { data: "2026-12-06", metric_key: "total_mrr", realized_amount: 319232.4 },
      { data: "2026-12-06", metric_key: "ativos_pagantes", realized_amount: 2065 },
      { data: "2026-12-07", metric_key: "total_mrr", realized_amount: null },
    ])).toEqual(["2026-12-06"]);
  });
  it("requires both totals and preserves valid zero", () => {
    expect(completeBpoSnapshotDates([
      { data: "2026-12-07", metric_key: "total_mrr", realized_amount: 0 },
      { data: "2026-12-07", metric_key: "ativos_pagantes", realized_amount: 0 },
      { data: "2026-12-06", metric_key: "total_mrr", realized_amount: 319232.4 },
    ])).toEqual(["2026-12-07"]);
  });
});