interface TotalRow {
  data: string;
  metric_key: string;
  realized_amount: number | string | null;
}

/** Only dates with both official totals can receive an idempotent BPO adjustment. */
export function completeBpoSnapshotDates(rows: TotalRow[]): string[] {
  const dates = new Map<string, Set<string>>();
  for (const row of rows) {
    if (row.realized_amount === null || !Number.isFinite(Number(row.realized_amount))) continue;
    if (row.metric_key !== "total_mrr" && row.metric_key !== "ativos_pagantes") continue;
    const metrics = dates.get(row.data) ?? new Set<string>();
    metrics.add(row.metric_key);
    dates.set(row.data, metrics);
  }
  return [...dates].filter(([, metrics]) => metrics.size === 2).map(([date]) => date).sort().reverse();
}