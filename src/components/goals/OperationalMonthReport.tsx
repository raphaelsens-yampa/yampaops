import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabasePaged";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OperationalCrmConversions } from "./OperationalCrmConversions";
import { OperationalCsReversals } from "./OperationalCsReversals";
import { isOriginFiltered, stripeConversionOrigin, type OriginFilter } from "@/lib/origins";
import { operationalPaidOperation, operationCovered } from "@/lib/operationalPaidOperation";

type OpType = "Nova Venda" | "Recuperado" | "Upsell" | "Churn" | "Downsell";
interface Row { origin?: string; operationArea?: string; key: string; client: string; plan: string; date: string; type: OpType; channel: string; seller: string; value: number }

const CLASS_MAP: Record<string, OpType> = { "novo pagante": "Nova Venda", recuperado: "Recuperado", upsell: "Upsell", downsell: "Downsell" };
const money = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const br = (d: string) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");

export function OperationalMonthReport({ area, monthStartKey, monthEndKey, officialTotal, origin = "all" }: { area: "sales" | "cs"; monthStartKey: string; monthEndKey: string; officialTotal?: number | null; origin?: OriginFilter }) {
  const [allRows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  // Recarrega periodicamente para refletir novas movimentações (Stripe/Metabase).
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 2 * 60 * 1000);
    const onFocus = () => setTick((t) => t + 1);
    window.addEventListener("focus", onFocus);
    return () => { window.clearInterval(id); window.removeEventListener("focus", onFocus); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (tick === 0) setLoading(true);
    (async () => {
      const classes = area === "sales" ? ["novo pagante", "recuperado", "upsell"] : ["downsell"];
      const nextMonth = new Date(Number(monthStartKey.slice(0, 4)), Number(monthStartKey.slice(5, 7)), 1);
      const snapEnd = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-05`;
      const { data: ativos } = await fetchAllPaged<any>(() =>
        supabase.from("metas_ativos_pagantes_daily")
          .select("id, email, plano, nome_oferta, mrr, previous_mrr, origem_cliente, data_inicio, classificacao_company, data_snapshot")
          .in("classificacao_company", classes)
          .gte("data_inicio", monthStartKey).lte("data_inicio", monthEndKey)
          .gte("data_snapshot", monthStartKey).lte("data_snapshot", snapEnd)
          .order("id") as any);

      const latest = new Map<string, any>();
      for (const r of ativos) {
        const k = `${String(r.email).toLowerCase()}|${r.classificacao_company}|${r.plano}`;
        const cur = latest.get(k);
        if (!cur || r.data_snapshot > cur.data_snapshot) latest.set(k, r);
      }
      const base: Omit<Row, "seller">[] = [];
      latest.forEach((r, k) => {
        const type = CLASS_MAP[r.classificacao_company];
        const mrr = Number(r.mrr || 0), prev = Number(r.previous_mrr || 0);
        const value = type === "Upsell" ? Math.max(mrr - prev, 0) : type === "Downsell" ? Math.max(prev - mrr, 0) : mrr;
        if (value <= 0) return;
        base.push({ key: k, client: r.email, plan: r.plano || r.nome_oferta || "—", date: r.data_inicio, type, channel: r.origem_cliente || "—", origin: String(r.origem_cliente || "").toLowerCase(), value });
      });

      if (area === "cs") {
        const { data: churns } = await fetchAllPaged<any>(() =>
          supabase.from("metas_churn_daily")
            .select("id, email, plano, nome_oferta, origem_cliente, churn_at, data_ref_churn, total_mrr")
            .eq("mes_ref_data", monthStartKey).is("revertido_em", null).order("id") as any);
        const seen = new Map<string, any>();
        for (const c of churns) {
          const d = String(c.churn_at || c.data_ref_churn || "").slice(0, 10);
          if (!d || d < monthStartKey || d > monthEndKey) continue;
          const k = `${String(c.email).toLowerCase()}|churn|${d}`;
          if (!seen.has(k)) seen.set(k, { ...c, d });
        }
        seen.forEach((c, k) => {
          const value = Number(c.total_mrr || 0);
          if (value > 0) base.push({ key: k, client: c.email, plan: c.plano || c.nome_oferta || "—", date: c.d, type: "Churn", channel: c.origem_cliente || "—", origin: String(c.origem_cliente || "").toLowerCase(), value });
        });
      }

      if (area === "sales") {
        // Dias ainda não cobertos pelo Metabase (D-1): usa as conversões registradas no Stripe.
        const covered = new Set(base.map((b) => `${String(b.client).toLowerCase()}|${b.type}`));
        const lastSnap = ativos.reduce((m: string, r: any) => (r.data_snapshot > m ? r.data_snapshot : m), "");
        // Snapshot de D carrega operações até D-1; o Stripe cobre a partir do dia do último snapshot.
        const stripeFrom = lastSnap && lastSnap > monthStartKey ? lastSnap : monthStartKey;
        if (stripeFrom <= monthEndKey) {
          const { data: convs } = await fetchAllPaged<any>(() =>
            supabase.from("stripe_conversions")
              .select("id, stripe_event_id, payment_status, customer_email, area, plan_name, product_name, mrr, mrr_net, delta_mrr, conversion_type, is_reactivation, converted_at, origem_cliente, attribution_source")
              .eq("payment_status", "paid")
              .gte("converted_at", `${stripeFrom}T03:00:00Z`)
              .lt("converted_at", `${new Date(new Date(`${monthEndKey}T03:00:00Z`).getTime() + 86400000).toISOString()}`)
              .order("id") as any);
          for (const c of convs || []) {
            const operation = operationalPaidOperation(c);
            if (!operation) continue;
            const { type, value, gateway } = operation;
            const email = String(c.customer_email || "").toLowerCase();
            if (!email || operationCovered(covered, email, type)) continue;
            covered.add(`${email}|${type}`);
            const d = new Date(new Date(c.converted_at).getTime() - 3 * 3600000).toISOString().slice(0, 10);
            base.push({ key: `stripe|${c.id}`, client: c.customer_email, operationArea: c.area || undefined, plan: c.plan_name || c.product_name || "—", date: d, type, channel: `${gateway === "vindi" ? "Vindi" : gateway === "4blue" ? "4blue" : "Stripe"} (aguardando Metabase)`, origin: stripeConversionOrigin(c), value });
          }
        }
      }


      const emails = [...new Set(base.map((b) => String(b.client).toLowerCase()))];
      const sellerByEmail = new Map<string, string>();
      const areaByOperation = new Map<string, string>();
      for (let i = 0; i < emails.length; i += 200) {
        const { data } = await fetchAllPaged<any>(() => supabase.from("stripe_conversions")
          .select("id, customer_email, assigned_seller_id, converted_at, area, payment_status, conversion_type, is_reactivation, mrr, mrr_net, delta_mrr")
          .in("customer_email", emails.slice(i, i + 200))
          .order("converted_at", { ascending: true }).order("id") as any);
        (data || []).forEach((c: any) => {
          const email = String(c.customer_email).toLowerCase();
          if (c.assigned_seller_id) sellerByEmail.set(email, c.assigned_seller_id);
          const operation = operationalPaidOperation(c);
          if (!operation || !c.area || !c.converted_at) return;
          const date = new Date(new Date(c.converted_at).getTime() - 3 * 3600000).toISOString().slice(0, 10);
          areaByOperation.set(`${email}|${date}|${operation.type}`, c.area);
        });
      }
      const ids = [...new Set(sellerByEmail.values())];
      const names = new Map<string, string>();
      if (ids.length) {
        const { data } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
        (data || []).forEach((p: any) => names.set(p.user_id, p.full_name));
      }
      const out: Row[] = base.map((b) => {
        const sid = sellerByEmail.get(String(b.client).toLowerCase());
        return { ...b, operationArea: b.operationArea || areaByOperation.get(`${String(b.client).toLowerCase()}|${b.date.slice(0, 10)}|${b.type}`), seller: (sid && names.get(sid)) || "—" };
      }).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.value - a.value));
      if (!cancelled) { setRows(out); setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [area, monthStartKey, monthEndKey, tick]);

  const rows = useMemo(
    () => (isOriginFiltered(origin) ? allRows.filter((r) => r.origin === origin) : allRows),
    [allRows, origin],
  );
  const total = useMemo(() => rows.reduce((s, r) => s + r.value, 0), [rows]);

  const opsTable = loading ? (
    <p className="p-6 text-sm text-muted-foreground">Carregando operações…</p>
  ) : rows.length === 0 ? (
    <p className="p-6 text-sm text-muted-foreground">Nenhuma operação registrada neste mês.</p>
  ) : (
    <div className="max-h-[560px] overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome do cliente</TableHead>
            <TableHead>Plano</TableHead>
            <TableHead>Data da Operação</TableHead>
            <TableHead>Tipo da Operação</TableHead>
            <TableHead>Área</TableHead>
            <TableHead>Canal</TableHead>
            <TableHead>Vendedor</TableHead>
            <TableHead className="text-right">Valor do MRR</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.key}>
              <TableCell className="max-w-56 truncate" title={r.client}>{r.client}</TableCell>
              <TableCell>{r.plan}</TableCell>
              <TableCell>{br(r.date)}</TableCell>
              <TableCell>{r.type}</TableCell>
              <TableCell>{r.operationArea || "—"}</TableCell>
              <TableCell className="capitalize">{r.channel}</TableCell>
              <TableCell>{r.seller}</TableCell>
              <TableCell className="text-right font-medium">{money(r.value)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={7}>{rows.length} operações</TableCell>
            <TableCell className="text-right font-bold">{money(total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );

  return (
    <Card className="mt-6 overflow-hidden rounded-lg">
      <CardHeader className="border-b px-4 py-4 sm:px-6">
        <p className="text-xs font-semibold uppercase text-muted-foreground">Relatório do mês</p>
        <h3 className="font-heading text-lg font-bold">Operações {area === "sales" ? "de New MRR" : "de Churn MRR"}</h3>
        {!loading && officialTotal != null && Math.abs(total - officialTotal) >= 1 && (
          <p className="mt-2 rounded-md bg-warning/10 px-3 py-2 text-xs text-warning">
            Diferença de {money(total - officialTotal)} em relação ao Realizado oficial do Metabase ({money(officialTotal)}).
            {area === "cs" ? " Geralmente são churns revertidos (cliente voltou a pagar) que o Metabase já retirou, ou churns ainda não importados." : " Geralmente são clientes reclassificados pelo Metabase após a data da operação."} O placar acima segue o Metabase.
          </p>
        )}
      </CardHeader>
      <CardContent className="p-0">
        {area === "sales" ? (
          <Tabs defaultValue="ops">
            <TabsList className="mx-4 mt-3 sm:mx-6">
              <TabsTrigger value="ops">Operações</TabsTrigger>
              <TabsTrigger value="crm">Conversões do CRM</TabsTrigger>
            </TabsList>
            <TabsContent value="ops">{opsTable}</TabsContent>
            <TabsContent value="crm">
              <OperationalCrmConversions monthStartKey={monthStartKey} monthEndKey={monthEndKey} screenOps={rows} />
            </TabsContent>
          </Tabs>
        ) : (
          <Tabs defaultValue="ops">
            <TabsList className="mx-4 mt-3 sm:mx-6">
              <TabsTrigger value="ops">Operações</TabsTrigger>
              <TabsTrigger value="reversals">Reversões CS</TabsTrigger>
            </TabsList>
            <TabsContent value="ops">{opsTable}</TabsContent>
            <TabsContent value="reversals">
              <OperationalCsReversals monthStartKey={monthStartKey} monthEndKey={monthEndKey} />
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
