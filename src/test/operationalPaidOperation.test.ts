import { describe, expect, it } from "vitest";
import { operationalPaidOperation, operationCovered } from "@/lib/operationalPaidOperation";
const vindi = { stripe_event_id: "vindi_sub_83735911", attribution_source: "price_map", payment_status: "paid", conversion_type: "new", mrr: 299 };
describe("operações pagas dos gateways", () => {
  it("inclui uma venda Vindi paga com R$ 299 mesmo atribuída pelo mapa de preços", () => {
    expect(operationalPaidOperation(vindi)).toEqual({ type: "Nova Venda", value: 299, gateway: "vindi" });
  });
  it("não inclui pagamentos pendentes da Vindi", () => {
    expect(operationalPaidOperation({ ...vindi, payment_status: "pending" })).toBeNull();
  });
  it("renovação Vindi não entra em New MRR", () => {
    expect(operationalPaidOperation({ ...vindi, conversion_type: "renewal", mrr: 499 })).toBeNull();
  });
  it("upsell entra apenas pelo delta", () => {
    expect(operationalPaidOperation({ ...vindi, conversion_type: "upsell", mrr: 499, delta_mrr: 434 })?.value).toBe(434);
  });
  it("não repete a venda já registrada pelo Metabase", () => {
    const covered = new Set(["cliente@exemplo.com|Nova Venda"]);
    expect(operationCovered(covered, " CLIENTE@exemplo.com ", "Nova Venda")).toBe(true);
    expect(operationCovered(covered, "outro@exemplo.com", "Nova Venda")).toBe(false);
  });
});
