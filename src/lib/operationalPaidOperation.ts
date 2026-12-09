import { conversionGateway, type Gateway } from "./openMonthStripeRealized";

export type OperationalGrowthType = "Nova Venda" | "Recuperado" | "Upsell";

export interface OperationalPaidConversion {
  payment_status?: string | null;
  conversion_type?: string | null;
  is_reactivation?: boolean | null;
  mrr?: number | null;
  mrr_net?: number | null;
  delta_mrr?: number | null;
  stripe_event_id?: string | null;
  attribution_source?: string | null;
}

/** Stripe and Vindi share paid-only growth rules; renewals are not New MRR. */
export function operationalPaidOperation(
  row: OperationalPaidConversion,
): { type: OperationalGrowthType; value: number; gateway: Gateway } | null {
  if (row.payment_status !== "paid") return null;
  const ct = String(row.conversion_type || "").toLowerCase();
  const type = ct === "upsell" ? "Upsell" : ct === "new" || ct === "reactivation"
    ? row.is_reactivation || ct === "reactivation" ? "Recuperado" : "Nova Venda" : null;
  if (!type) return null;
  const value = type === "Upsell" ? Math.max(Number(row.delta_mrr || 0), 0)
    : Math.max(Number(row.mrr_net ?? row.mrr ?? 0), 0);
  if (value <= 0) return null;
  return { type, value, gateway: conversionGateway(row) };
}

export function operationCovered(covered: Set<string>, email: string, type: string) {
  return covered.has(`${email.trim().toLowerCase()}|${type}`);
}
