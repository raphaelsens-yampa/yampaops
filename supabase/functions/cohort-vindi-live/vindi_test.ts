import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { bestVindiSubscription, selectCohortTargets, vindiCustomerPhone, vindiSubscriptionMrr } from "./vindi.ts";

const subscription = (id: number, status: string, price: number, intervalCount = 1) => ({
  id,
  status,
  interval: "months",
  interval_count: intervalCount,
  plan: { name: `Plano ${id}` },
  created_at: "2026-12-01T12:00:00Z",
  product_items: [{ quantity: 1, pricing_schema: { schema_type: "flat", price }, discounts: [] }],
});

Deno.test("calcula MRR líquido mensal e normaliza plano anual", () => {
  const annual: any = subscription(1, "active", 1200, 12);
  annual.product_items[0].discounts = [{ discount_type: "percentage", percentage: 25 }];
  assertEquals(vindiSubscriptionMrr(annual), 75);
});

Deno.test("prefere assinatura ativa e depois a de maior MRR", () => {
  const best = bestVindiSubscription([
    subscription(1, "canceled", 999),
    subscription(2, "active", 159),
    subscription(3, "active", 299),
  ]);
  assertEquals(best?.plan, "Plano 3");
  assertEquals(best?.mrr, 299);
});

Deno.test("consulta apenas faltantes sem sobrescrever o Metabase", () => {
  const contacts = [{ id: "oficial" }, { id: "stripe" }, { id: "faltante" }, { id: "indefinido" }];
  const existing = [
    { contact_id: "oficial", status: "active", source: "metabase" },
    { contact_id: "stripe", status: "active", source: "stripe_live" },
    { contact_id: "faltante", status: "never", source: null },
    { contact_id: "indefinido", status: "unknown", source: "stripe_live" },
  ];
  assertEquals(selectCohortTargets(contacts, existing, "missing").map((row) => row.id), ["faltante", "indefinido"]);
  assertEquals(selectCohortTargets(contacts, existing, "all").map((row) => row.id), ["stripe", "faltante", "indefinido"]);
});

Deno.test("lê telefone direto ou da lista de telefones da Vindi", () => {
  assertEquals(vindiCustomerPhone({ phone: "11999999999" }), "11999999999");
  assertEquals(vindiCustomerPhone({ phones: [{ number: "1133334444" }] }), "1133334444");
});
