export type CohortLiveStatus = "active" | "canceled" | "trial" | "never" | "unknown";

export interface CohortLiveSubscription {
  status: Exclude<CohortLiveStatus, "never">;
  mrr: number;
  plan: string | null;
  started: string | null;
  canceled: string | null;
}

const round2 = (value: number) => Math.round(value * 100) / 100;
const isoDate = (value: unknown) => {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
};

function recurringMonths(subscription: any): number {
  const count = Number(subscription?.interval_count ?? subscription?.plan?.interval_count ?? 1) || 1;
  const interval = String(subscription?.interval ?? subscription?.plan?.interval ?? "months");
  if (interval === "days") return count / 30;
  if (interval === "weeks") return count / 4.345;
  if (interval === "years") return count * 12;
  return count;
}

function itemValue(item: any): { gross: number; discount: number } {
  const schema = item?.pricing_schema ?? {};
  const quantity = Number(item?.quantity) || 1;
  const gross = schema.schema_type === "per_unit" || schema.schema_type === "flat" || schema.price != null
    ? Number(schema.price ?? 0) * (schema.schema_type === "per_unit" ? quantity : 1)
    : 0;
  let discount = 0;
  for (const entry of item?.discounts ?? []) {
    if (entry.discount_type === "percentage") discount += gross * (Number(entry.percentage) || 0) / 100;
    else if (entry.discount_type === "amount") discount += Number(entry.amount) || 0;
  }
  return { gross, discount: Math.min(gross, discount) };
}

export function vindiSubscriptionMrr(subscription: any): number {
  let gross = 0;
  let discount = 0;
  for (const item of subscription?.product_items ?? []) {
    const value = itemValue(item);
    gross += value.gross;
    discount += value.discount;
  }
  const months = recurringMonths(subscription);
  return months > 0 ? round2(Math.max(0, gross - discount) / months) : 0;
}

export function mapVindiSubscription(subscription: any): CohortLiveSubscription {
  const rawStatus = String(subscription?.status ?? "").toLowerCase();
  const status: CohortLiveSubscription["status"] = rawStatus === "active"
    ? "active"
    : rawStatus === "trial" || rawStatus === "trialing"
      ? "trial"
      : ["canceled", "cancelled", "ended", "expired"].includes(rawStatus)
        ? "canceled"
        : "unknown";
  return {
    status,
    mrr: vindiSubscriptionMrr(subscription),
    plan: subscription?.plan?.name ?? subscription?.product_items?.[0]?.product?.name ?? null,
    started: isoDate(subscription?.start_at ?? subscription?.created_at),
    canceled: status === "canceled"
      ? isoDate(subscription?.cancel_at ?? subscription?.canceled_at ?? subscription?.end_at ?? subscription?.updated_at)
      : null,
  };
}

const statusRank = (status: CohortLiveSubscription["status"]) =>
  status === "active" ? 0 : status === "trial" ? 1 : status === "canceled" ? 2 : 3;

export function bestVindiSubscription(subscriptions: any[]): CohortLiveSubscription | null {
  let best: CohortLiveSubscription | null = null;
  for (const subscription of subscriptions) {
    const candidate = mapVindiSubscription(subscription);
    if (!best || statusRank(candidate.status) < statusRank(best.status) ||
      (statusRank(candidate.status) === statusRank(best.status) && candidate.mrr > best.mrr)) {
      best = candidate;
    }
  }
  return best;
}

export function selectCohortTargets<T extends { id: string }>(
  contacts: T[],
  existing: { contact_id: string; status: string | null; source: string | null }[],
  mode: "missing" | "all",
): T[] {
  const rows = existing.filter((row) => contacts.some((contact) => contact.id === row.contact_id));
  const metabase = new Set(rows.filter((row) => row.source === "metabase").map((row) => row.contact_id));
  const identified = new Set(
    rows.filter((row) => row.status && !["never", "unknown"].includes(row.status)).map((row) => row.contact_id),
  );
  return contacts.filter((contact) => !metabase.has(contact.id) && (mode === "all" || !identified.has(contact.id)));
}

export function vindiCustomerPhone(customer: any): string | null {
  const direct = String(customer?.phone ?? "").trim();
  if (direct) return direct;
  for (const phone of customer?.phones ?? []) {
    const number = String(phone?.number ?? "").trim();
    if (number) return number;
  }
  return null;
}
