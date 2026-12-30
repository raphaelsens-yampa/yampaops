import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { activePlanningSellers } from "@/lib/commercialTopDown";
import { fetchAllPaged } from "@/lib/supabasePaged";
import { useGrowthBaselines } from "@/hooks/useGrowthBaselines";
import {
  addMonths,
  averageChurnMrr,
  monthKeyOf,
  newMrrFromConversions,
  type RealizedMonth,
} from "@/lib/commercialPlan";

export interface CommercialPlanMonthRow {
  id: string;
  year_month: string;
  target_new_mrr: number | null;
  target_churn_mrr: number | null;
  target_deals: number | null;
  target_ativos: number | null;
  target_upsell_mrr?: number | null;
  notes: string | null;
  is_locked: boolean | null;
}

export interface QuotaRow {
  id: string;
  year_month: string;
  seller_id: string;
  quota_new_mrr: number | null;
  quota_deals: number | null;
  weight: number | null;
  is_manual: boolean | null;
  notes: string | null;
}

export interface SellerLite {
  id: string;
  name: string;
}

export interface FunnelKpiMonth {
  yearMonth: string;
  winRate: number | null;
  avgTicket: number | null;
}

const REALIZED_METRICS = new Set([
  "new_mrr", "recuperados_mrr", "upsell_mrr", "churn_mrr", "downsell_mrr", "net_mrr", "total_mrr", "ativos_pagantes",
]);

interface RawMonth { ym: string; m: Record<string, number> }
interface FourBlueMonth { newMrr: number; recoveredMrr: number; upsellMrr: number; churnMrr: number; downsellMrr: number; totalMrr: number; ativos: number }

function toNum(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return isFinite(n) ? n : null;
}

/**
 * Fontes de dados do Planejamento Comercial: realizado oficial mensal
 * (metabase_monthly_agg), base de crescimento, cadastro do plano, quotas e
 * taxas de conversão dos Funis CRM.
 */
export function useCommercialPlan(include4blue = true) {
  const [loading, setLoading] = useState(true);
  const [rawRealized, setRawRealized] = useState<RawMonth[]>([]);
  const [fourBlue, setFourBlue] = useState<Map<string, FourBlueMonth>>(new Map());
  const [fourBlueSellerIds, setFourBlueSellerIds] = useState<Set<string>>(new Set());
  const [allSellers, setAllSellers] = useState<SellerLite[]>([]);
  const [overrides, setOverrides] = useState<CommercialPlanMonthRow[]>([]);
  const [sellerHistory, setSellerHistory] = useState<Record<string, number>>({});
  const [quotaRows, setQuotaRows] = useState<QuotaRow[]>([]);
  const { baselines } = useGrowthBaselines();

  // Último mês FECHADO: anterior ao vigente; no último dia do mês, o próprio
  // vigente (mesma regra da âncora de cenário, America/Sao_Paulo). Usado para
  // "projetar sobre fechado": o realizado parcial do mês em curso não ancora a cadeia.
  const closedThrough = useMemo(() => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [y, m, d] = today.split("-").map(Number);
    const ym = `${y}-${String(m).padStart(2, "0")}`;
    const lastDay = new Date(y, m, 0).getDate();
    return d === lastDay ? ym : addMonths(ym, -1);
  }, []);


  const loadBase = useCallback(async () => {
    setLoading(true);
    // Realizado oficial (Metabase) — 24 meses para cobrir a janela e o histórico de churn.
    const fromMonth = addMonths(monthKeyOf(new Date()), -24);
    const [aggRes, ovRes, rolesRes, profRes] = await Promise.all([
      fetchAllPaged<any>(() =>
        supabase
          .from("metabase_monthly_agg")
          .select("year_month, metric_key, realized_amount")
          // Realizado oficial: métricas por agregadora (cada metric_key tem 1 linha
          // por mês no escopo company; category_id fica preenchido).
          .eq("scope", "company")
          .is("team_id", null)
          .is("user_id", null)
          .is("campaign_id", null)
          .gte("year_month", `${fromMonth}-01`)
          .order("year_month")
          .order("metric_key") as never,
      ),
      supabase.from("commercial_plan_months").select("*").order("year_month"),
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("profiles").select("user_id, full_name, is_active").eq("is_active", true),
    ]);

    // Realizado oficial bruto por mês (todas as origens).
    const raw = new Map<string, RawMonth>();
    for (const row of (aggRes.data as any[]) || []) {
      const key = String(row.metric_key || "");
      if (!REALIZED_METRICS.has(key)) continue;
      const ym = String(row.year_month || "").slice(0, 7);
      const entry = raw.get(ym) || { ym, m: {} };
      entry.m[key] = (entry.m[key] || 0) + (toNum(row.realized_amount) || 0);
      raw.set(ym, entry);
    }
    setRawRealized(Array.from(raw.values()).sort((a, b) => a.ym.localeCompare(b.ym)));

    // Parcela 4blue por mês (base cliente a cliente), para o recorte Yampa x Yampa.
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const { data: originRows } = include4blue ? { data: [] } : await (supabase as any).rpc("origin_monthly_realized", {
      p_from: `${fromMonth}-01`, p_to: today, p_as_of: today,
    });
    const fb = new Map<string, FourBlueMonth>();
    for (const r of (originRows as any[]) || []) {
      if (String(r.origem || "").toLowerCase() !== "4blue") continue;
      const ym = String(r.year_month || "").slice(0, 7);
      const e = fb.get(ym) || { newMrr: 0, recoveredMrr: 0, upsellMrr: 0, churnMrr: 0, downsellMrr: 0, totalMrr: 0, ativos: 0 };
      const mrr = Number(r.mrr || 0), qtd = Number(r.qtd || 0);
      const cls = String(r.classificacao || "").toLowerCase();
      const status = String(r.status || "").toLowerCase();
      if (r.kind === "flow") {
        if (["novo pagante", "recuperado"].includes(cls)) e.newMrr += mrr;
        if (cls === "recuperado") e.recoveredMrr += mrr;
        else if (cls === "upsell") e.upsellMrr += mrr;
        else if (cls === "downsell") e.downsellMrr += mrr;
      } else if (r.kind === "stock") {
        if (status === "ativo") { e.totalMrr += mrr; e.ativos += qtd; }
        else if (status === "cancelado") e.churnMrr += mrr;
      }
      fb.set(ym, e);
    }
    setFourBlue(fb);

    setOverrides((ovRes.data as CommercialPlanMonthRow[]) || []);

    // Histórico de New MRR por vendedor (janela de 6 meses fechados + vigente).
    const now = new Date();
    const historyFrom = `${addMonths(monthKeyOf(now), -6)}-01`;
    const histRes = await fetchAllPaged<any>(() =>
      supabase
        .from("stripe_conversions")
        .select("converted_at, assigned_seller_id, mrr, mrr_net, delta_mrr, conversion_type, is_reactivation")
        .gte("converted_at", `${historyFrom}T00:00:00-03:00`)
        .order("converted_at", { ascending: true }) as never,
    );
    const history: Record<string, number> = {};
    for (const row of (histRes.data as any[]) || []) {
      const sid = row.assigned_seller_id;
      if (!sid) continue;
      history[sid] = (history[sid] || 0) + newMrrFromConversions([row]);
    }

    // Vendedores: papel 'seller' no user_roles + quem tem conversões atribuídas
    // na janela (mesmo sem o papel cadastrado), para o rateio não sair zerado.
    const historySellers = Object.keys(history);
    const sellerIds = new Set([
      ...((rolesRes.data as any[]) || []).filter((r) => r.role === "seller").map((r) => r.user_id),
      ...historySellers,
    ]);
    const sellerList = activePlanningSellers((profRes.data as any[]) || [], sellerIds)
      // Inativos (ex.: saíram da empresa) ficam fora: a fatia histórica deles
      // é redistribuída proporcionalmente entre os vendedores ativos.
      
      .map((p) => ({ id: p.user_id, name: p.full_name || p.user_id }))
      .sort((a, b) => a.name.localeCompare(b.name));
    setAllSellers(sellerList);
    setFourBlueSellerIds(new Set(sellerList.filter((x) => /4\s*blue/i.test(x.name)).map((x) => x.id)));
    setSellerHistory(history);

    setLoading(false);
  }, [include4blue]);

  useEffect(() => { void loadBase(); }, [loadBase]);

  const loadQuotas = useCallback(async (yearMonth: string) => {
    const year = yearMonth.slice(0, 4);
    const { data, error } = await fetchAllPaged<QuotaRow>(() => supabase
      .from("commercial_plan_quotas").select("*")
      .gte("year_month", `${year}-01-01`).lte("year_month", `${year}-12-31`)
      .order("year_month").order("seller_id"));
    if (error) throw new Error(error);
    setQuotaRows(data);
  }, []);

  // New MRR = novas vendas + recuperados (sem upsell); Churn MRR = cancelamentos (sem downsell).
  // Sem 4blue (padrão), desconta a parcela 4blue de cada mês.
  const realized = useMemo<RealizedMonth[]>(() => rawRealized.map(({ ym, m }) => {
    const has = (k: string) => m[k] !== undefined;
    const b = include4blue ? null : fourBlue.get(ym);
    const sub = (v: number | null, x?: number) => (v == null ? null : v - (x || 0));
    const newMrr = has("new_mrr") ? (m.new_mrr || 0) + (m.recuperados_mrr || 0) : null;
    const upsellMrr = has("upsell_mrr") ? (m.upsell_mrr || 0) : null;
    const churnMrr = has("churn_mrr") ? (m.churn_mrr || 0) : null;
    const downsellMrr = has("downsell_mrr") ? (m.downsell_mrr || 0) : null;
    const totalMrr = has("total_mrr") ? m.total_mrr : null;
    const ativos = has("ativos_pagantes") ? m.ativos_pagantes : null;
    const n = sub(newMrr, b?.newMrr), u = sub(upsellMrr, b?.upsellMrr);
    const c = sub(churnMrr, b?.churnMrr), d = sub(downsellMrr, b?.downsellMrr);
    return {
      yearMonth: ym,
      newMrr: n,
      recoveredMrr: sub(has("recuperados_mrr") ? m.recuperados_mrr : null, b?.recoveredMrr),
      churnMrr: c,
      netMrr: n != null && c != null ? n + (u || 0) - c - (d || 0) : null,
      upsellMrr: u,
      downsellMrr: d,
      totalMrr: sub(totalMrr, b?.totalMrr),
      ativos: sub(ativos, b?.ativos),
    };
  }), [rawRealized, fourBlue, include4blue]);

  const sellers = useMemo(
    () => (include4blue ? allSellers : allSellers.filter((x) => !fourBlueSellerIds.has(x.id))),
    [allSellers, fourBlueSellerIds, include4blue],
  );

  const avgChurn = useMemo(() => {
    const closedRealized = realized.filter((r) => r.yearMonth <= closedThrough);
    const lastRealized = [...closedRealized].filter((r) => r.churnMrr != null).pop();
    if (!lastRealized) return null;
    // média referente ao próximo mês ainda sem realizado (plano vigente)
    return averageChurnMrr(closedRealized, addMonths(lastRealized.yearMonth, 1), 3);
  }, [realized, closedThrough]);

  const lastRealizedMonth = useMemo(
    () => [...realized].filter((r) => r.totalMrr != null).pop() || null,
    [realized],
  );

  const avgTicket = useMemo(() => null, []); // preenchido pelo funil selecionado (useFunnelKpis)

  const saveOverride = useCallback(async (yearMonth: string, patch: Partial<CommercialPlanMonthRow>) => {
    const payload = { year_month: `${yearMonth}-01`, ...patch };
    const { error } = await supabase
      .from("commercial_plan_months")
      .upsert(payload, { onConflict: "year_month" });
    if (error) throw new Error(error.message);
    setOverrides((prev) => {
      const idx = prev.findIndex((o) => o.year_month === `${yearMonth}-01`);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], ...patch } as CommercialPlanMonthRow;
        return next;
      }
      return [...prev, { id: `tmp-${yearMonth}`, year_month: `${yearMonth}-01`, target_new_mrr: null, target_churn_mrr: null, target_deals: null, target_ativos: null, notes: null, is_locked: false, ...patch } as CommercialPlanMonthRow];
    });
  }, []);

  const saveQuotas = useCallback(async (rows: Array<Pick<QuotaRow, "year_month" | "seller_id" | "quota_new_mrr" | "weight" | "is_manual">>) => {
    if (!rows.length) return;
    const { data, error } = await supabase.from("commercial_plan_quotas")
      .upsert(rows, { onConflict: "year_month,seller_id" }).select("*");
    if (error) throw new Error(error.message);
    const keys = new Set(rows.map(r => `${r.year_month}|${r.seller_id}`));
    setQuotaRows(prev => [...prev.filter(r => !keys.has(`${r.year_month}|${r.seller_id}`)), ...(data as QuotaRow[])]);
  }, []);

  return {
    loading,
    realized,
    baselines,
    closedThrough,

    overrides,
    overridesByMonth: useMemo(
      () => new Map(overrides.map((o) => [o.year_month.slice(0, 7), o])),
      [overrides],
    ),
    sellers,
    sellerHistory,
    quotaRows,
    loadQuotas,
    saveOverride,
    saveQuotas,
    avgChurn,
    lastRealizedMonth,
    avgTicket,
    reloadBase: loadBase,
  };
}

/** Histórico mensal por vendedor a partir das conversões do Stripe. */
export function useSellerMonthHistory(sellers: SellerLite[]) {
  const [data, setData] = useState<Record<string, Record<string, number>>>({}); // ym → sellerId → mrr
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const from = `${addMonths(monthKeyOf(new Date()), -12)}-01`;
      const res = await fetchAllPaged<any>(() =>
        supabase
          .from("stripe_conversions")
          .select("converted_at, assigned_seller_id, mrr, mrr_net, delta_mrr, conversion_type, is_reactivation")
          .gte("converted_at", `${from}T00:00:00-03:00`)
          .order("converted_at", { ascending: true }) as never,
      );
      if (cancelled) return;
      const out: Record<string, Record<string, number>> = {};
      const sellerIds = new Set(sellers.map((s) => s.id));
      for (const row of (res.data as any[]) || []) {
        const sid = row.assigned_seller_id;
        if (!sid || !sellerIds.has(sid)) continue;
        const ym = String(row.converted_at || "").slice(0, 7);
        if (!ym) continue;
        out[ym] = out[ym] || {};
        out[ym][sid] = (out[ym][sid] || 0) + newMrrFromConversions([row]);
      }
      setData(out);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [sellers]);

  return { byMonth: data, loading };
}

/** Taxas de conversão dos últimos meses fechados do funil selecionado. */
export function useFunnelKpis(funnelId: string, monthsBack = 3) {
  const [funnels, setFunnels] = useState<Array<{ ac_group_id: string; title: string; is_connected: boolean | null; crm_source?: string | null }>>([]);
  const [loading, setLoading] = useState(false);
  const [kpis, setKpis] = useState<FunnelKpiMonth[]>([]);
  const [openPipeline, setOpenPipeline] = useState<number | null>(null);
  const [hasFunnelData, setHasFunnelData] = useState(false);

  useEffect(() => {
    (async () => {
      // Apenas funis sincronizados (is_connected) participam da cobertura de pipeline.
      const { data } = await supabase.from("ac_funnels").select("ac_group_id, title, is_connected, crm_source").eq("is_connected", true).order("title");
      setFunnels((data as any[]) || []);
    })();
  }, []);

  useEffect(() => {
    if (!funnelId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const now = new Date();
      const ymNow = monthKeyOf(now);
      // Últimos `monthsBack` meses FECHADOS + mês vigente (para o pipeline atual).
      const months: string[] = [];
      for (let i = monthsBack; i >= 0; i--) months.push(addMonths(ymNow, -i));
      const firstFrom = `${months[0]}-01`;
      const eventsRes = await fetchAllPaged<any>(() =>
        supabase
          .from("ac_funnel_stage_events")
          .select("ac_deal_id, event_type, from_stage_id, to_stage_id, deal_value, owner_name, occurred_at")
          .eq("ac_group_id", funnelId)
          .gte("occurred_at", `${firstFrom}T00:00:00-03:00`)
          .order("occurred_at", { ascending: true }) as never,
      );
      const [stagesRes, dealsRes] = await Promise.all([
        supabase.from("ac_funnel_stages").select("ac_stage_id, title, position").eq("ac_group_id", funnelId).order("position"),
        fetchAllPaged<any>(() =>
          supabase.from("ac_funnel_deals").select("ac_deal_id, ac_stage_id, status, value").eq("ac_group_id", funnelId).order("ac_deal_id") as never,
        ),
      ]);
      if (cancelled) return;

      const stages = (stagesRes.data as any[]) || [];
      const deals = (dealsRes.data as any[]) || [];
      const events = (eventsRes.data as any[]) || [];

      // Pipeline atual: negócios abertos (status 0) no funil.
      setOpenPipeline(deals.filter((d) => Number(d.status) === 0).reduce((s, d) => s + Number(d.value || 0), 0));

      // KPIs por mês (fechados): winRate e ticket médio.
      const { computeConversionKpis } = await import("@/lib/acFunnelKpis");
      const out: FunnelKpiMonth[] = [];
      for (const ym of months) {
        if (ym === ymNow) continue; // mês vigente entra depois de fechado
        const from = `${ym}-01T00:00:00-03:00`;
        const [y, m] = ym.split("-").map(Number);
        const lastDay = new Date(y, m, 0).getDate();
        const to = `${ym}-${String(lastDay).padStart(2, "0")}T23:59:59-03:00`;
        const monthEvents = events.filter((e) => {
          const at = String(e.occurred_at || "");
          return at >= from.slice(0, 11) && at <= to.slice(0, 11);
        });
        const kpi = computeConversionKpis(monthEvents as any, deals as any, stages as any);
        out.push({ yearMonth: ym, winRate: kpi.winRate, avgTicket: kpi.avgTicket });
      }
      setKpis(out.reverse());
      setHasFunnelData(events.length > 0 || deals.length > 0);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [funnelId, monthsBack]);

  return { funnels, kpis, openPipeline, loading, hasFunnelData };
}
