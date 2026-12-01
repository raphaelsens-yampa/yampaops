/**
 * BPO cross-sell counts in MRR while the subscription is NOT officially canceled.
 * Payment pending (late, unpaid, paused) keeps the client in the active base.
 */
export const BPO_ACTIVE_STATUSES = ["active", "past_due", "unpaid", "paused"] as const;

export const BPO_STATUS_LABEL: Record<string, string> = {
  active: "Em dia",
  past_due: "Atrasada",
  unpaid: "Não paga",
  paused: "Pausada",
};

export function isBpoActiveStatus(status?: string | null): boolean {
  return (BPO_ACTIVE_STATUSES as readonly string[]).includes(status ?? "");
}
