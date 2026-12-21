import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabasePaged";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { AREA_LABELS, isBetterBelow, type GoalCategory } from "@/lib/goalCategories";
import { parseDateBR, parseDateBRStart, parseDateBREnd } from "@/lib/dateBR";
import { computeRevisedTargets } from "@/lib/revisedGoals";
import { applyScenarioToGoals } from "@/lib/goalScenario";
import { useGoalScenario } from "@/hooks/useGoalScenario";
import { useScenarioBaseline } from "@/hooks/useScenarioBaseline";
import { useGrowthBaselines } from "@/hooks/useGrowthBaselines";
import { GoalScenarioSelector } from "@/components/goals/GoalScenarioSelector";
import { CommercialPlanComparison } from "@/components/goals/CommercialPlanComparison";
import { netMrrIncludingYampa20 } from "@/lib/netMrr";
import {
  CATEGORY_SLUG_TO_ORIGIN_METRIC,
  ORIGIN_MONTHLY_MIN_HINT,
  ORIGIN_OPTIONS,
  isOriginFiltered,
  stripeConversionOrigin,
  type OriginFilter,
  type OriginMetric,
} from "@/lib/origins";
import { useOriginRealized } from "@/components/goals/useOriginRealized";
import { useCampaignEntriesMonthly, type GrowthCampaignFilter } from "@/components/goals/useCampaignEntriesMonthly";
import { CategoryWeeklyMatrix } from "@/components/goals/CategoryWeeklyMatrix";



import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from "recharts";
import { DndContext, PointerSensor, useSensor, useSensors, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, RotateCcw, ChevronDown, Info, History } from "lucide-react";
import { resolveSnapshotAsOf } from "@/lib/snapshotAsOf";
import { bpoLiveStock, crossSellStockAt, isCrossSellPlan, type BpoChurn, type BpoLiveStock } from "@/lib/crossSell";
import { openMonthSalesFromStripe, OPEN_MONTH_STRIPE_SLUGS, conversionGateway, type GatewayFilter } from "@/lib/openMonthStripeRealized";
import { fetchOfficialCsRecoveries, sumCsRecoveries, type CsRecovery } from "@/lib/csRecoveries";


type Period = "day" | "week" | "month" | "custom" | "year";
type CompareMode = "to_date" | "full";
type ProductScope = "yampafin" | "yampa20" | "all";

/**
 * Conta Stripe "yampa 2.0" — operação separada, com apenas duas métricas:
 * MRR e Ativos Pagantes. As categorias abaixo NUNCA são renderizadas como
 * linha própria: são consumidas apenas pelo recorte de Produto, remapeadas
 * para as categorias equivalentes do yampaFin.
 */
const YAMPA20_MRR_CAT = "736013b8-a8d9-4cb7-9853-116278e00a6d";
const YAMPA20_ACTIVE_CAT = "4f7772b8-1dcd-4e92-89bc-23fac2a57fa2";
const BASE_MRR_CAT = "9bf2da79-f47f-4215-b841-bbb3e91ee036";
const BASE_ACTIVE_CAT = "b70ca504-9f35-40b6-807b-e830c6342ac7";
/** Net MRR (fluxo) — recebe a variação mensal do MRR do 2.0 no recorte "Todos" */
const NET_MRR_CAT = "259883ec-7be5-44cd-927f-947b12918da7";
const RETENTION_CAT = "762093e4-9e06-4659-837f-b7eb06dbb1a9";
/** category_id do 2.0 → category_id equivalente no yampaFin */
const YAMPA20_TO_BASE: Record<string, string> = {
  [YAMPA20_MRR_CAT]: BASE_MRR_CAT,
  [YAMPA20_ACTIVE_CAT]: BASE_ACTIVE_CAT,
};
const YAMPA20_CATEGORY_IDS = new Set([YAMPA20_MRR_CAT, YAMPA20_ACTIVE_CAT]);
/** Categorias que existem no recorte "yampa 2.0" (as demais não existem: exibem "—") */
const YAMPA20_AVAILABLE_BASE_IDS = new Set([BASE_MRR_CAT, BASE_ACTIVE_CAT]);
const PRODUCT_LABELS: Record<ProductScope, string> = {
  yampafin: "yampaFin",
  yampa20: "yampa 2.0",
  all: "Todos",
};
const YAMPA20_SCOPE_NOTE =
  "A conta yampa 2.0 possui apenas MRR e Ativos Pagantes. As demais métricas refletem somente yampaFin.";

interface AggRow {
  year_month: string;
  metric_key: string;
  scope: string;
  team_id: string | null;
  user_id: string | null;
  campaign_id: string | null;
  category_id: string | null;
  area: string | null;
  realized_amount: number;
  deals_count: number;
}

/** Linha do histórico append-only (`metas_snapshot_diario`) */
interface SnapRow {
  data: string;
  year_month: string;
  metric_key: string;
  scope: string;
  category_id: string | null;
  area: string | null;
  realized_amount: number | null;
  deals_count: number | null;
  tipo_snapshot: string | null;
  origem_leitura: string | null;
}

const EXPECTED_SNAPSHOT_METRICS = 12;

function fmtDateKey(key: string) {
  const [y, m, d] = key.split("-");
  return `${d}/${m}/${y}`;
}


interface Goal {
  id: string;
  scope: string;
  team_id: string | null;
  user_id: string | null;
  campaign_id: string | null;
  category_id: string | null;
  period_start: string;
  period_end: string;
  target_mrr: number;
  target_deals?: number | null;
  target_tpv?: number | null;
  target_pct?: number | null;
  /** null = meta geral; "4blue" | "yampa" = meta específica da origem */
  origem_cliente?: string | null;
}



const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/**
 * Valor da meta independente do tipo de métrica da categoria.
 * Categorias de quantidade/razão são cadastradas em target_deals, target_pct
 * (percentual) ou target_tpv, então usamos o primeiro campo preenchido.
 */
function goalTargetValue(g: Goal): number {
  const pct = Number(g.target_pct || 0);
  if (pct) return pct;
  const mrr = Number(g.target_mrr || 0);
  if (mrr) return mrr;
  const deals = Number(g.target_deals || 0);
  if (deals) return deals;
  return Number(g.target_tpv || 0);
}

function daysBetween(a: Date, b: Date) {
  return (b.getTime() - a.getTime()) / 86400000 + 1;
}

function overlapDays(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  const s = aStart > bStart ? aStart : bStart;
  const e = aEnd < bEnd ? aEnd : bEnd;
  if (e < s) return 0;
  return daysBetween(s, e);
}

function targetFraction(gStart: string, gEnd: string, winFrom: Date, winTo: Date): number {
  const gs = parseDateBRStart(gStart);
  const ge = parseDateBREnd(gEnd);
  const goalDays = Math.max(1, daysBetween(gs, ge));
  const ov = overlapDays(gs, ge, winFrom, winTo);
  return ov / goalDays;
}

function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = x.getDay(); // domingo = 0 (semana domingo→sábado)
  x.setDate(x.getDate() - day);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfWeek(d: Date) {
  const s = startOfWeek(d);
  s.setDate(s.getDate() + 6);
  s.setHours(23, 59, 59, 999);
  return s;
}

export function MetabaseTracking() {
  const { canEdit, canView } = useAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [refreshingMrr, setRefreshingMrr] = useState(false);
  const refreshBpoMrr = async () => {
    setRefreshingMrr(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-bpo-mrr-sync", { body: {} });
      if (error) throw error;
      if (data?.skipped) toast.warning(data.skipped);
      else if (data?.error) throw new Error(data.error);
      else toast.success(`MRR atualizado em ${fmtDateKey(data.date)}: ${data?.stripe_clientes ?? 0} clientes BPO cross-sell conferidos, +R$ ${Number(data?.added_mrr ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`);
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast.error(`Não foi possível atualizar o MRR: ${(e as Error).message}`);
    } finally {
      setRefreshingMrr(false);
    }
  };
  const [period, setPeriod] = useState<Period>("year");
  const now = new Date();
  const [customFrom, setCustomFrom] = useState(new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10));
  const [customTo, setCustomTo] = useState(new Date(now.getFullYear(), 11, 31).toISOString().slice(0, 10));
  const [year, setYear] = useState(now.getFullYear());
  // Data de referência (permite olhar dias/semanas/meses anteriores)
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [refDate, setRefDate] = useState<string>(todayKey);
  const refDay = useMemo(() => parseDateBRStart(refDate) , [refDate]);
  const [compareMode, setCompareMode] = useState<CompareMode>("to_date");
  const [chartType, setChartType] = useState<"bar" | "line">("bar");
  const [kpiView, setKpiView] = useState<"month" | "period">("month");
  const GOAL_MODE_KEY = "metabase_goal_mode_v1";
  const [goalMode, setGoalMode] = useState<"original" | "revised">(() => {
    try {
      return localStorage.getItem(GOAL_MODE_KEY) === "revised" ? "revised" : "original";
    } catch {
      return "original";
    }
  });
  const changeGoalMode = (m: "original" | "revised") => {
    setGoalMode(m);
    try { localStorage.setItem(GOAL_MODE_KEY, m); } catch {}
  };



  // Recorte de campanha aplicado APENAS aos cards de "% de Crescimento a.m."
  const GROWTH_CAMPAIGN_KEY = "metabase_growth_campaign_v1";
  const [growthCampaign, setGrowthCampaign] = useState<GrowthCampaignFilter>(() => {
    try {
      const v = localStorage.getItem(GROWTH_CAMPAIGN_KEY);
      return v === "campaign" || v === "non_campaign" ? v : "all";
    } catch {
      return "all";
    }
  });
  const changeGrowthCampaign = (v: GrowthCampaignFilter) => {
    setGrowthCampaign(v);
    try { localStorage.setItem(GROWTH_CAMPAIGN_KEY, v); } catch {}
  };

  const [productScope, setProductScope] = useState<ProductScope>("yampafin");
  const [originFilterRaw, setOriginFilter] = useState<OriginFilter>("all");
  const [gatewayFilter, setGatewayFilter] = useState<GatewayFilter>("all");
  // Gateway define a origem: Stripe e Vindi = clientes Yampa; 4blue = origem 4blue.
  const originFilter: OriginFilter = gatewayFilter === "all"
    ? originFilterRaw
    : gatewayFilter === "4blue" ? ("4blue" as OriginFilter) : ("yampa" as OriginFilter);
  // Clientes cobrados pela Vindi (gateway da própria foto do Metabase), por foto diária.
  const [vindiRows, setVindiRows] = useState<{ data_snapshot: string; mrr: number }[]>([]);
  useEffect(() => {
    if (gatewayFilter === "all" || gatewayFilter === "4blue") return;
    let cancelled = false;
    fetchAllPaged<any>(() => supabase.from("metas_ativos_pagantes_daily")
      .select("data_snapshot, mrr").eq("gateway", "vindi").not("company_id", "like", "stripe-bpo-%")
      .eq("status_assinatura", "ativo").order("data_snapshot").order("id") as never,
    ).then(({ data }) => { if (!cancelled) setVindiRows(((data as any[]) || []).map((r) => ({ data_snapshot: String(r.data_snapshot).slice(0, 10), mrr: Number(r.mrr || 0) }))); });
    return () => { cancelled = true; };
  }, [gatewayFilter, reloadKey]);
  const [scope, setScope] = useState<string>("all");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [teamId, setTeamId] = useState<string>("all");
  const [userId, setUserId] = useState<string>("all");
  const [campaignId, setCampaignId] = useState<string>("all");
  const categoryDefaultSet = useRef(false);

  const [categories, setCategories] = useState<GoalCategory[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [teamByUser, setTeamByUser] = useState<Map<string, string>>(new Map());
  const [agg, setAgg] = useState<AggRow[]>([]);
  const [tacticalRetention, setTacticalRetention] = useState<
    { entry_date: string; user_id: string | null; mrr: number }[]
  >([]);
  const [rawGoals, setRawGoals] = useState<Goal[]>([]);
  const [allCategories, setAllCategories] = useState<GoalCategory[]>([]);
  const { growthPct: scenarioPct } = useGoalScenario();
  const scenarioBaseline = useScenarioBaseline();
  const { baselines: growthBaselines } = useGrowthBaselines();
  const goals = useMemo(
    () => applyScenarioToGoals(rawGoals, allCategories as any, scenarioPct, scenarioBaseline, growthBaselines),
    [rawGoals, allCategories, scenarioPct, scenarioBaseline, growthBaselines],
  );
  const [maxCapture, setMaxCapture] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // Histórico append-only por dia
  const [snapDates, setSnapDates] = useState<string[]>([]);
  const [snapRows, setSnapRows] = useState<SnapRow[]>([]);
  const [snapLoading, setSnapLoading] = useState(false);


  useEffect(() => {
    (async () => {
      const [cRes, tRes, pRes, campRes, membersRes] = await Promise.all([
        supabase.from("goal_categories").select("*").eq("is_active", true).order("area").order("name"),
        supabase.from("teams").select("id, name"),
        supabase.from("profiles").select("user_id, full_name"),
        supabase.from("sales_campaigns").select("id, name").order("name"),
        supabase.from("team_members").select("team_id, user_id"),
      ]);
      // As categorias do 2.0 nunca entram na lista: são tratadas só pelo recorte de Produto
      setAllCategories(((cRes.data as GoalCategory[]) || []));
      setCategories((((cRes.data as GoalCategory[]) || []).filter((c) => !YAMPA20_CATEGORY_IDS.has(c.id))));
      setTeams(tRes.data || []);
      setProfiles(pRes.data || []);
      setCampaigns(campRes.data || []);
      setTeamByUser(new Map(((membersRes.data as any[]) || []).map((row) => [row.user_id, row.team_id])));
    })();
  }, []);

  useEffect(() => {
    (async () => {
      if (reloadKey === 0) setLoading(true);
      const [aggRes, goalsRes, capRes] = await Promise.all([
        supabase.from("metabase_monthly_agg").select("*"),
        supabase.from("goals").select("*"),
        supabase.from("metabase_daily_raw").select("capture_date").order("capture_date", { ascending: false }).limit(1),
      ]);
      setAgg((aggRes.data as AggRow[]) || []);
      setRawGoals((goalsRes.data as Goal[]) || []);
      setMaxCapture(((capRes.data as any[]) || [])[0]?.capture_date || null);
      setLoading(false);
    })();
  }, [reloadKey]);

  // Retenção (Pré-churn) tem como fonte canônica os lançamentos realizados
  // no painel de Metas Táticas, e não o agregado mensal do Metabase.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const from = `${year}-01-01`;
      const to = `${year}-12-31`;
      const [manualRes, recoveryRes] = await Promise.all([
        fetchAllPaged<{ entry_date: string; user_id: string | null; mrr_value: number | null }>(() =>
          supabase
            .from("tactical_manual_entries")
            .select("entry_date, user_id, mrr_value, id")
            .eq("entry_kind", "retained")
            .gte("entry_date", from)
            .lte("entry_date", to)
            .order("entry_date")
            .order("id") as never,
        ),
        fetchAllPaged<{ recovered_at: string; seller_id: string | null; mrr: number | null }>(() =>
          supabase
            .from("tactical_recoveries")
            .select("recovered_at, seller_id, mrr, id")
            .eq("entry_kind", "retained")
            .gte("recovered_at", from)
            .lte("recovered_at", to)
            .order("recovered_at")
            .order("id") as never,
        ),
      ]);
      if (cancelled) return;
      setTacticalRetention([
        ...manualRes.data.map((row) => ({
          entry_date: row.entry_date,
          user_id: row.user_id,
          mrr: Number(row.mrr_value || 0),
        })),
        ...recoveryRes.data.map((row) => ({
          entry_date: String(row.recovered_at).slice(0, 10),
          user_id: row.seller_id,
          mrr: Number(row.mrr || 0),
        })),
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, [year]);

  /**
   * ===== Modo histórico =====
   * Com a Data de referência em HOJE, nada muda: o realizado vem de
   * `metabase_monthly_agg`. Numa data PASSADA, o realizado passa a vir do
   * histórico append-only `metas_snapshot_diario` (as-of daquele dia).
   */
  const historicalMode = refDate !== todayKey && !!refDate;

  // Datas com snapshot disponível (lista curta, carrega uma vez)
  useEffect(() => {
    (async () => {
      const { data } = await fetchAllPaged<{ data: string }>(() =>
        supabase
          .from("metas_snapshot_diario")
          .select("data")
          .order("data", { ascending: true })
      );
      const uniq = Array.from(new Set(((data as any[]) || []).map((r) => r.data as string)));
      setSnapDates(uniq);
    })();
  }, [reloadKey]);

  const hasSnapshotForRef = snapDates.includes(refDate);
  /** Snapshot disponível mais próximo ANTERIOR à data escolhida */
  const nearestPreviousSnapshot = useMemo(() => {
    const prev = snapDates.filter((d) => d < refDate);
    return prev.length ? prev[prev.length - 1] : null;
  }, [snapDates, refDate]);

  // Carrega o histórico até a data escolhida (as-of por mês)
  useEffect(() => {
    if (!historicalMode || !hasSnapshotForRef) {
      setSnapRows([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setSnapLoading(true);
      const { data } = await fetchAllPaged<SnapRow>(() =>
        supabase
          .from("metas_snapshot_diario")
          .select("data, year_month, metric_key, scope, category_id, area, realized_amount, deals_count, tipo_snapshot, origem_leitura")
          .lte("data", refDate)
          .order("data", { ascending: true })
      );
      if (cancelled) return;
      setSnapRows((data as SnapRow[]) || []);
      setSnapLoading(false);
    })();
    return () => { cancelled = true; };
  }, [historicalMode, hasSnapshotForRef, refDate, reloadKey]);

  /** Metadados do snapshot exibido (parcial? reconstruído?) */
  const snapshotMeta = useMemo(() => {
    const rows = snapRows.filter((r) => r.data === refDate);
    const reconstructed = rows.filter((r) => r.origem_leitura === "reconstruido_de_avisos").map((r) => r.metric_key);
    return {
      count: rows.length,
      tipo: rows[0]?.tipo_snapshot || null,
      isPartial: rows.length > 0 && rows.length < EXPECTED_SNAPSHOT_METRICS,
      reconstructedKeys: reconstructed,
      /** Snapshot gerado por replicação do último dia capturado (sem captura no dia). */
      isCarryForward: rows.length > 0 && rows.every((r) => r.tipo_snapshot === "carry_forward"),
    };
  }, [snapRows, refDate]);


  /**
   * Snapshot → formato AggRow, resolvido as-of: para cada (mês, métrica) usa a
   * linha vigente na data de referência, ignorando linhas gravadas DEPOIS do
   * fim do mês que descrevem (ex.: `carry_forward` de 01/08 para 07/2026) e
   * dando prioridade ao `fechamento`. Meses encerrados ficam no fechamento; o
   * mês da data escolhida fica no valor daquele dia.
   * Métricas ausentes simplesmente não geram linha → a UI mostra "—", nunca 0.
   */
  const snapshotAsAgg = useMemo<AggRow[]>(() => {
    return resolveSnapshotAsOf(snapRows, refDate).map((r) => ({
      year_month: r.year_month,
      metric_key: r.metric_key,
      scope: r.scope,
      team_id: null,
      user_id: null,
      campaign_id: null,
      category_id: r.category_id,
      area: r.area,
      realized_amount: Number(r.realized_amount || 0),
      deals_count: Number(r.deals_count || 0),
    }));
  }, [snapRows, refDate]);


  // ===== Recorte por origem do cliente (4blue / Yampa) =====
  // Fonte canônica: base cliente-a-cliente de ativos pagantes (com
  // `origem_cliente` desde 01/2026), via `origin_monthly_realized`.
  // O valor é o REAL da origem — 4blue + Yampa = Visão Geral.
  const { monthly: originMonthly } = useOriginRealized(
    originFilter,
    year,
    historicalMode ? refDate : todayKey,
    reloadKey,
  );

  // Entradas de campanha por mês (base do recorte dos cards de crescimento).
  const campaignEntries = useCampaignEntriesMonthly(
    year,
    historicalMode ? refDate : todayKey,
    growthCampaign !== "all",
  );

  /** category_id -> métrica com recorte real por origem */
  const originMetricByCategoryId = useMemo(() => {
    const map = new Map<string, OriginMetric>();
    categories.forEach((c) => {
      const metric = CATEGORY_SLUG_TO_ORIGIN_METRIC[(c as any).slug];
      if (metric) map.set(c.id, metric);
    });
    return map;
  }, [categories]);

  /** Retenção vem dos registros realizados no painel tático, agrupados por mês e vendedor. */
  const tacticalRetentionAgg = useMemo<AggRow[]>(() => {
    const grouped = new Map<string, AggRow>();
    const asOfDate = historicalMode ? refDate : todayKey;
    tacticalRetention.forEach((entry) => {
      const date = String(entry.entry_date).slice(0, 10);
      const month = date.slice(0, 7);
      // Em consultas históricas, respeita a fotografia da data de referência;
      // nunca deixa um lançamento posterior contaminar o mês em análise.
      if (!month || date > asOfDate) return;
      // Lançamentos sem vendedor continuam no consolidado da empresa, mas não
      // aparecem quando o usuário filtra um vendedor específico.
      const userId = entry.user_id;
      const key = `${month}|${userId || "__sem_vendedor__"}`;
      const previous = grouped.get(key);
      if (previous) {
        previous.realized_amount += entry.mrr;
        previous.deals_count += 1;
        return;
      }
      grouped.set(key, {
        year_month: `${month}-01`,
        metric_key: "retencao_tatica",
        scope: "company",
        team_id: userId ? teamByUser.get(userId) || null : null,
        user_id: userId,
        campaign_id: null,
        category_id: RETENTION_CAT,
        area: "cs",
        realized_amount: entry.mrr,
        deals_count: 1,
      });
    });
    return Array.from(grouped.values());
  }, [tacticalRetention, teamByUser, historicalMode, refDate, todayKey]);

  /** Realizado por origem convertido para o formato de agregado mensal. */
  const originAgg = useMemo<AggRow[]>(() => {
    if (!isOriginFiltered(originFilter) || !originMonthly.size) return [];
    const out: AggRow[] = [];
    // Vindi por mês: última foto do mês (até a data de referência).
    const asOf = historicalMode ? refDate : todayKey;
    const vindiByMonth = new Map<string, { date: string; mrr: number; qtd: number }>();
    for (const r of vindiRows) {
      if (r.data_snapshot > asOf) continue;
      const mk = r.data_snapshot.slice(0, 7);
      const cur = vindiByMonth.get(mk);
      if (!cur || r.data_snapshot > cur.date) vindiByMonth.set(mk, { date: r.data_snapshot, mrr: r.mrr, qtd: 1 });
      else if (r.data_snapshot === cur.date) { cur.mrr += r.mrr; cur.qtd += 1; }
    }
    const gw = (month: string, metric: string, v: number) => {
      if (gatewayFilter !== "stripe" && gatewayFilter !== "vindi") return v;
      if (metric !== "total_mrr" && metric !== "ativos") return v;
      const vi = vindiByMonth.get(month);
      const vv = metric === "total_mrr" ? (vi?.mrr ?? 0) : (vi?.qtd ?? 0);
      return gatewayFilter === "vindi" ? vv : v - vv;
    };
    originMetricByCategoryId.forEach((metric, categoryId) => {
      const cat = categories.find((c) => c.id === categoryId);
      for (const [key, value] of originMonthly) {
        const [month, m] = key.split("|");
        if (m !== metric) continue;
        if (month.slice(0, 4) !== String(year)) continue;
        const isQty = metric === "ativos" || metric === "churn_qtd";
        const isPct = metric === "churn_pct";
        out.push({
          year_month: `${month}-01`,
          metric_key: `origin_${metric}`,
          scope: "company",
          team_id: null,
          user_id: null,
          campaign_id: null,
          category_id: categoryId,
          area: (cat as any)?.area ?? null,
          realized_amount: gw(month, metric, isPct ? value.mrr : isQty ? value.qtd : value.mrr),
          deals_count: value.qtd,
        });
      }
    });
    return out;
  }, [originFilter, originMonthly, originMetricByCategoryId, categories, year, gatewayFilter, vindiRows, historicalMode, refDate, todayKey]);

  // Mês aberto: vendas novas, recuperados e upsell vêm dos pagamentos
  // confirmados da Stripe (mesma base das Metas Táticas e Operacionais).
  const [openMonthStripeRows, setOpenMonthStripeRows] = useState<any[] | null>(null);
  const [openMonthCsRecoveries, setOpenMonthCsRecoveries] = useState<CsRecovery[]>([]);
  useEffect(() => {
    if (historicalMode) { setOpenMonthCsRecoveries([]); return; }
    let cancelled = false;
    fetchOfficialCsRecoveries(`${todayKey.slice(0, 7)}-01`, todayKey).then((r) => { if (!cancelled) setOpenMonthCsRecoveries(r); }).catch(() => {});
    return () => { cancelled = true; };
  }, [historicalMode, todayKey]);
  useEffect(() => {
    if (historicalMode) { setOpenMonthStripeRows(null); return; }
    let cancelled = false;
    const monthStart = `${todayKey.slice(0, 7)}-01`;
    fetchAllPaged<any>(() => supabase
      .from("stripe_conversions")
      .select("conversion_type, is_reactivation, mrr, mrr_net, delta_mrr, origem_cliente, attribution_source, converted_at, stripe_event_id")
      .eq("payment_status", "paid")
      .gte("converted_at", `${monthStart}T00:00:00-03:00`)
      .lte("converted_at", `${todayKey}T23:59:59.999-03:00`)
      .order("converted_at").order("id") as never,
    ).then(({ data }) => { if (!cancelled) setOpenMonthStripeRows((data as any[]) || []); });
    return () => { cancelled = true; };
  }, [historicalMode, todayKey]);

  const applyOpenMonthStripe = (rows: AggRow[]): AggRow[] => {
    if (historicalMode || !openMonthStripeRows) return rows;
    const ym = `${todayKey.slice(0, 7)}-01`;
    if (!ym.startsWith(String(year))) return rows;
    const byOrigin = isOriginFiltered(originFilter)
      ? openMonthStripeRows.filter((r) => stripeConversionOrigin(r) === originFilter)
      : openMonthStripeRows;
    const filtered = gatewayFilter === "all" ? byOrigin : byOrigin.filter((r) => conversionGateway(r) === gatewayFilter);
    const sales = openMonthSalesFromStripe(filtered);
    // Recuperações lançadas pelo CS não têm gateway: só entram sem filtro de gateway.
    if (gatewayFilter === "all") sales.recuperados += sumCsRecoveries(openMonthCsRecoveries, `${todayKey.slice(0, 7)}-01`, todayKey, originFilter);
    const idBySlug = new Map<string, string>();
    categories.forEach((c) => {
      const slug = (c as any).slug as string;
      if ((OPEN_MONTH_STRIPE_SLUGS as readonly string[]).includes(slug)) idBySlug.set(slug, c.id);
    });
    const ids = new Set(idBySlug.values());
    const kept = rows.filter((r) => !(r.year_month === ym && r.scope === "company" && !r.team_id && !r.user_id && !r.campaign_id && r.category_id && ids.has(r.category_id)));
    const added: AggRow[] = [];
    idBySlug.forEach((id, slug) => {
      const cat = categories.find((c) => c.id === id);
      added.push({
        year_month: ym, metric_key: `stripe_open_${slug}`, scope: "company", team_id: null, user_id: null, campaign_id: null,
        category_id: id, area: (cat as any)?.area ?? null,
        realized_amount: sales[slug as keyof typeof sales], deals_count: 0,
      } as AggRow);
    });
    return [...kept, ...added];
  };

  // Cross-sell (Sales): add-on BPO avulso como ESTOQUE ativo no fim de cada mês
  // (Time Financeiro é plano completo, não entra). Ver src/lib/crossSell.ts.
  const [bpoRows, setBpoRows] = useState<any[]>([]);
  const [bpoChurns, setBpoChurns] = useState<BpoChurn[]>([]);
  const [liveBpoStock, setLiveBpoStock] = useState<BpoLiveStock | null>(null);
  useEffect(() => {
    let cancelled = false;
    supabase.from("stripe_bpo_mrr_runs").select("data, details")
      .gte("data", `${todayKey.slice(0, 7)}-01`).lte("data", todayKey)
      .order("data", { ascending: false }).limit(1).maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled && !error) setLiveBpoStock(data ? bpoLiveStock(data.data, data.details) : null);
      });
    return () => { cancelled = true; };
  }, [reloadKey, todayKey]);
  useEffect(() => {
    let cancelled = false;
    const sp = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    fetchAllPaged<any>(() => supabase.from("stripe_conversions")
      .select("conversion_type, mrr, mrr_net, delta_mrr, origem_cliente, attribution_source, converted_at, stripe_event_id, plan_name, customer_email, stripe_subscription_id")
      .eq("payment_status", "paid").ilike("plan_name", "%bpo%").not("plan_name", "ilike", "%time financeiro%")
      .order("converted_at").order("id") as never,
    ).then(({ data }) => { if (!cancelled) setBpoRows(((data as any[]) || []).map((r) => ({ ...r, date: sp(r.converted_at) }))); });
    fetchAllPaged<any>(() => supabase.from("stripe_churn_events")
      .select("stripe_subscription_id, customer_email, canceled_at, plan_name")
      .ilike("plan_name", "%bpo%").order("canceled_at").order("id") as never,
    ).then(({ data }) => { if (!cancelled) setBpoChurns(((data as any[]) || []).filter((r) => r.canceled_at).map((r) => ({ stripe_subscription_id: r.stripe_subscription_id, customer_email: r.customer_email, date: sp(r.canceled_at) }))); });
    return () => { cancelled = true; };
  }, [reloadKey]);
  const crossSellAgg = useMemo<AggRow[]>(() => {
    const cats = categories.filter((c) => String((c as any).slug || "").startsWith("cross_sell"));
    if (!cats.length) return [];
    const asOf = historicalMode ? refDate : todayKey;
    const sales = bpoRows.filter((r) => isCrossSellPlan(r.plan_name)
      && (!isOriginFiltered(originFilter) || stripeConversionOrigin(r) === originFilter)
      && (gatewayFilter === "all" || conversionGateway(r) === gatewayFilter));
    const out: AggRow[] = [];
    for (let mo = 1; mo <= 12; mo++) {
      const ym = `${year}-${String(mo).padStart(2, "0")}`;
      if (`${ym}-01` > asOf) break;
      const last = new Date(Date.UTC(year, mo, 0)).toISOString().slice(0, 10);
      const useLive = !historicalMode && liveBpoStock?.date.slice(0, 7) === ym;
      const stripeIncluded = (!isOriginFiltered(originFilter) || originFilter === "yampa")
        && (gatewayFilter === "all" || gatewayFilter === "stripe");
      const st = useLive && liveBpoStock
        ? (stripeIncluded ? liveBpoStock : { mrr: 0, accounts: 0 })
        : crossSellStockAt(sales, bpoChurns, last < asOf ? last : asOf);
      if (!st.accounts) continue;
      cats.forEach((c) => out.push({
        year_month: `${ym}-01`, metric_key: "cross_sell_bpo", scope: "company", team_id: null, user_id: null, campaign_id: null,
        category_id: c.id, area: "sales",
        realized_amount: (c as any).metric_type === "count" ? st.accounts : st.mrr,
        deals_count: st.accounts,
      } as AggRow));
    }
    return out;
  }, [bpoRows, bpoChurns, liveBpoStock, categories, originFilter, gatewayFilter, historicalMode, refDate, todayKey, year]);

  /** Fonte de realizado efetiva */
  const sourceAggBase = useMemo<AggRow[]>(() => {
    const base = (!historicalMode ? agg : hasSnapshotForRef ? snapshotAsAgg : [])
      .filter((row) => row.category_id !== RETENTION_CAT);
    if (!isOriginFiltered(originFilter)) return [...applyOpenMonthStripe(base), ...tacticalRetentionAgg];
    // Registros táticos de retenção são lançamentos da operação Yampa.
    if (originFilter === "yampa" && gatewayFilter === "all") return [...applyOpenMonthStripe(originAgg), ...tacticalRetentionAgg];
    return applyOpenMonthStripe(originAgg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originFilter, gatewayFilter, originAgg, historicalMode, hasSnapshotForRef, agg, snapshotAsAgg, tacticalRetentionAgg, openMonthStripeRows, openMonthCsRecoveries, categories, year, todayKey]);
  const sourceAgg = useMemo<AggRow[]>(() => {
    const crossIds = new Set(categories.filter((c) => String(c.slug || "").startsWith("cross_sell")).map((c) => c.id));
    return [...sourceAggBase.filter((r) => !crossIds.has(r.category_id)), ...crossSellAgg];
  }, [sourceAggBase, crossSellAgg, categories]);

  /** No recorte por origem, categorias sem quebra na base mostram "—" */
  const originUnavailableCategory = (id: string) => {
    if (String((categories.find((c) => c.id === id) as any)?.slug || "").startsWith("cross_sell")) return false;
    if (gatewayFilter !== "all") {
      if (id === RETENTION_CAT) return true;
      if (gatewayFilter === "vindi") {
        const gslug = (categories.find((c) => c.id === id) as any)?.slug as string | undefined;
        const ok = ["total_de_mrr_ms3g6o38", "usuarios_ativos_pagantes_ms8yyce5", ...OPEN_MONTH_STRIPE_SLUGS];
        if (!gslug || !ok.includes(gslug)) return true;
      }
    }
    if (!isOriginFiltered(originFilter)) return false;
    // Retenção é uma apuração operacional do painel tático: pertence à Yampa.
    if (id === RETENTION_CAT) return originFilter === "4blue";
    const cat = categories.find((c) => c.id === id);
    const slug = (cat as any)?.slug as string | undefined;
    if (!slug) return true;
    if (CATEGORY_SLUG_TO_ORIGIN_METRIC[slug]) return false;
    // virtuais agregadoras seguem disponíveis se seus componentes têm origem
    const comps = (cat as any)?.component_category_ids as string[] | null;
    if (comps?.length) {
      return !comps.some((cid) => {
        const s = (categories.find((c) => c.id === cid) as any)?.slug;
        return s && CATEGORY_SLUG_TO_ORIGIN_METRIC[s];
      });
    }
    return true;
  };





  // Ao carregar as categorias, pré-seleciona "Total de MRR" como padrão
  useEffect(() => {
    if (categoryDefaultSet.current) return;
    if (!categories.length) return;
    const totalMRR = categories.find((c) => c.name === "Total de MRR");
    if (totalMRR) {
      setCategoryId(totalMRR.id);
      categoryDefaultSet.current = true;
    }
  }, [categories]);

  /**
   * Recorte por produto aplicado na LEITURA (nada muda no banco):
   * - yampafin: descarta as linhas da conta 2.0 (comportamento original)
   * - all: remapeia as linhas do 2.0 para a categoria equivalente → soma em cima do yampaFin
   * - yampa20: mantém SOMENTE as linhas do 2.0, já remapeadas
   * MRR e Ativos Pagantes são estoque — a soma aqui é entre contas no MESMO mês, nunca entre meses.
   * No modo "all" o MRR do 2.0 também impacta o Net MRR: como o Net MRR é fluxo,
   * o que entra é a VARIAÇÃO mês a mês do estoque de MRR do 2.0.
   */
  const scopedAgg = useMemo(() => {
    if (productScope === "yampafin") {
      return sourceAgg.filter((r) => !r.category_id || !YAMPA20_CATEGORY_IDS.has(r.category_id));
    }
    if (productScope === "yampa20") {
      return sourceAgg
        .filter((r) => r.category_id && YAMPA20_CATEGORY_IDS.has(r.category_id))
        .map((r) => ({ ...r, category_id: YAMPA20_TO_BASE[r.category_id!] }));
    }
    const remapped = sourceAgg.map((r) =>
      r.category_id && YAMPA20_CATEGORY_IDS.has(r.category_id)
        ? { ...r, category_id: YAMPA20_TO_BASE[r.category_id] }
        : r,
    );
    // Net MRR com 2.0 = estoque COMBINADO atual (yampaFin + 2.0) menos o
    // fechamento anterior do yampaFin. A conta 2.0 é uma base em migração:
    // compará-la isoladamente entre meses transformaria a redução esperada
    // dessa base em Net MRR negativo e reduziria indevidamente o consolidado.
    const baseMrr = new Map<string, number>();
    sourceAgg.forEach((r) => {
      if (r.category_id !== BASE_MRR_CAT) return;
      baseMrr.set(r.year_month, (baseMrr.get(r.year_month) || 0) + Number(r.realized_amount || 0));
    });
    const totalCombined = new Map<string, number>();
    const sample = new Map<string, AggRow>();
    remapped.forEach((r) => {
      if (r.category_id !== BASE_MRR_CAT) return;
      totalCombined.set(r.year_month, (totalCombined.get(r.year_month) || 0) + Number(r.realized_amount || 0));
      if (!sample.has(r.year_month)) sample.set(r.year_month, r);
    });
    const has20 = new Set(
      sourceAgg.filter((r) => r.category_id === YAMPA20_MRR_CAT).map((r) => r.year_month),
    );
    const months = Array.from(totalCombined.keys()).sort();
    const netByMonth = new Map<string, number>();
    months.forEach((ym, i) => {
      if (i === 0) return; // sem mês anterior não há variação apurável
      const prev = months[i - 1];
      if (!has20.has(ym) || !baseMrr.has(prev)) return;
      const currentBase = baseMrr.get(ym) || 0;
      const current20 = (totalCombined.get(ym) || 0) - currentBase;
      netByMonth.set(ym, netMrrIncludingYampa20(currentBase, current20, baseMrr.get(prev) || 0));
    });
    // Substitui (não soma) o realizado de Net MRR dos meses cobertos.
    const withNet = remapped.filter(
      (r) => !(r.category_id === NET_MRR_CAT && netByMonth.has(r.year_month)),
    );
    const netRows: AggRow[] = [];
    netByMonth.forEach((value, ym) => {
      const base = sample.get(ym);
      if (!base) return;
      netRows.push({ ...base, category_id: NET_MRR_CAT, metric_key: "net_mrr_combined", realized_amount: value });
    });
    return [...withNet, ...netRows];

  }, [sourceAgg, productScope]);


  /**
   * Categorias do 2.0 realmente presentes na fonte ativa. No histórico,
   * `stripe_mrr_yampa20`/`stripe_ativos_yampa20` só existem de 31/07 em diante;
   * antes disso o recorte 2.0 mostra "—", nunca zero.
   */
  const yampa20PresentBaseIds = useMemo(() => {
    const s = new Set<string>();
    sourceAgg.forEach((r) => {
      if (r.category_id && YAMPA20_CATEGORY_IDS.has(r.category_id)) s.add(YAMPA20_TO_BASE[r.category_id]);
    });
    return s;
  }, [sourceAgg]);

  /** Métrica inexistente no recorte ativo (2.0 ou origem) → renderiza "—", nunca 0 */
  const isUnavailableCategory = (id: string) => {
    if (originUnavailableCategory(id)) return true;
    if (productScope !== "yampa20") return false;
    if (!YAMPA20_AVAILABLE_BASE_IDS.has(id)) return true;
    return !yampa20PresentBaseIds.has(id);
  };




  const scopedFilter = (r: { scope: string; team_id: string | null; user_id: string | null; campaign_id: string | null; category_id: string | null }) => {
    if (scope !== "all" && r.scope !== scope) return false;
    if (categoryId !== "all" && r.category_id !== categoryId) return false;
    if (teamId !== "all" && r.team_id !== teamId) return false;
    if (userId !== "all" && r.user_id !== userId) return false;
    if (campaignId !== "all" && r.campaign_id !== campaignId) return false;
    return true;
  };

  /**
   * Metas seguem o recorte de origem: em Visão Geral só entram as metas gerais
   * (sem origem); com 4blue/Yampa só entram as metas cadastradas para a origem.
   * Sem meta específica, a linha aparece sem meta — nunca reaproveita a geral.
   */
  const originScopedGoals = useMemo(() => {
    return goals.filter((g) => {
      const goalOrigin = String((g as any).origem_cliente ?? "").trim().toLowerCase();
      return isOriginFiltered(originFilter) ? goalOrigin === originFilter : !goalOrigin;
    });
  }, [goals, originFilter]);

  const filteredGoals = useMemo(() => {
    return originScopedGoals.filter((g) => scopedFilter({ ...g }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originScopedGoals, scope, categoryId, teamId, userId, campaignId]);



  // Mapa de categorias virtuais (agrupadoras) → set de componentes
  const virtualComponents = useMemo(() => {
    const map = new Map<string, Set<string>>();
    categories.forEach((c) => {
      if (c.component_category_ids && c.component_category_ids.length) {
        map.set(c.id, new Set(c.component_category_ids));
      }
    });
    return map;
  }, [categories]);

  // Mapa reverso: componente → categorias virtuais que o agrupam
  const componentToVirtuals = useMemo(() => {
    const map = new Map<string, string[]>();
    virtualComponents.forEach((comps, virtualId) => {
      comps.forEach((comp) => {
        const arr = map.get(comp) || [];
        arr.push(virtualId);
        map.set(comp, arr);
      });
    });
    return map;
  }, [virtualComponents]);

  // Expande um id de categoria em: ele mesmo + componentes (se for virtual)
  const expandCategoryIds = (id: string): string[] => {
    const comps = virtualComponents.get(id);
    if (!comps) return [id];
    return [id, ...Array.from(comps)];
  };

  // Restringe as categorias analisadas ao conjunto das metas filtradas.
  // Assim, quando o usuário afunila por vendedor/time/categoria e sobra 1 meta,
  // o Realizado (KPI/tabela/gráfico) considera SOMENTE a categoria da(s) meta(s) — não todas as métricas do Metabase.
  // Se a meta é sobre uma categoria virtual (agrupadora), inclui também os componentes.
  const allowedCategoryIds = useMemo(() => {
    if (!filteredGoals.length) return null as null | Set<string>;
    const s = new Set<string>();
    filteredGoals.forEach((g) => {
      if (!g.category_id) return;
      expandCategoryIds(g.category_id).forEach((id) => s.add(id));
    });
    return s.size ? s : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredGoals, virtualComponents]);

  const scopedAggFilter = (r: { scope: string; team_id: string | null; user_id: string | null; campaign_id: string | null; category_id: string | null }) => {
    if (scope !== "all" && r.scope !== scope) return false;
    if (teamId !== "all" && r.team_id !== teamId) return false;
    if (userId !== "all" && r.user_id !== userId) return false;
    if (campaignId !== "all" && r.campaign_id !== campaignId) return false;
    if (categoryId !== "all") {
      const allowed = new Set(expandCategoryIds(categoryId));
      if (!r.category_id || !allowed.has(r.category_id)) return false;
    }
    if (allowedCategoryIds && (!r.category_id || !allowedCategoryIds.has(r.category_id))) return false;
    return true;
  };

  const monthList = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(year, i, 1)), [year]);

  // Janela efetiva do filtro Período (ancorada na Data de referência)
  const windowRange = useMemo(() => {
    const ref = isNaN(refDay.getTime()) ? new Date() : new Date(refDay);
    const refEnd = new Date(ref); refEnd.setHours(23, 59, 59, 999);
    if (period === "day") {
      const s = new Date(ref); s.setHours(0, 0, 0, 0);
      return { from: s, to: refEnd };
    }
    if (period === "week") return { from: startOfWeek(ref), to: endOfWeek(ref) };
    if (period === "month") {
      const s = new Date(ref.getFullYear(), ref.getMonth(), 1);
      const e = new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 23, 59, 59, 999);
      return { from: s, to: e };
    }
    if (period === "custom") {
      const s = new Date(customFrom + "T00:00:00");
      const e = new Date(customTo + "T23:59:59");
      return { from: s, to: e };
    }
    // year
    return { from: new Date(year, 0, 1), to: new Date(year, 11, 31, 23, 59, 59, 999) };
  }, [period, customFrom, customTo, year, refDay]);

  // Cap superior "Comparar até": limita meta ao min(windowRange.to, data de referência, últimoMêsCapturado+fim)
  const effectiveWindow = useMemo(() => {
    if (compareMode === "full") return windowRange;
    const ref = isNaN(refDay.getTime()) ? new Date() : new Date(refDay);
    ref.setHours(23, 59, 59, 999);
    let cap = ref < windowRange.to ? ref : windowRange.to;
    if (maxCapture) {
      const [y, m] = maxCapture.split("-").map(Number);
      const capMonthEnd = new Date(y, m, 0, 23, 59, 59, 999); // last day of that month
      if (capMonthEnd < cap) cap = capMonthEnd;
    }
    return { from: windowRange.from, to: cap < windowRange.from ? windowRange.from : cap };
  }, [windowRange, compareMode, maxCapture, refDay]);

  // Span das metas filtradas (união do menor start ao maior end)
  const goalsSpan = useMemo(() => {
    if (!filteredGoals.length) return null as null | { from: Date; to: Date };
    let s: Date | null = null, e: Date | null = null;
    filteredGoals.forEach((g) => {
      const gs = parseDateBRStart(g.period_start);
      const ge = parseDateBREnd(g.period_end);
      if (!s || gs < s) s = gs;
      if (!e || ge > e) e = ge;
    });
    return { from: s!, to: e! };
  }, [filteredGoals]);

  // Janela de comparação = interseção da janela do filtro com o span das metas selecionadas
  const compareWindow = useMemo(() => {
    if (!goalsSpan) return effectiveWindow;
    const from = effectiveWindow.from > goalsSpan.from ? effectiveWindow.from : goalsSpan.from;
    const toRaw = effectiveWindow.to < goalsSpan.to ? effectiveWindow.to : goalsSpan.to;
    const to = toRaw < from ? from : toRaw;
    return { from, to };
  }, [effectiveWindow, goalsSpan]);

  const inWindow = (ym: string) => {
    // year_month is YYYY-MM-01 (parse as Brazil local calendar)
    const d = parseDateBR(ym);
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    return overlapDays(d, monthEnd, compareWindow.from, compareWindow.to) > 0;
  };

  // Nunca misturar categoria virtual com seus componentes para evitar dupla contagem
  // (o bucket da virtual já é a soma dos componentes via componentToVirtuals).
  const isVirtual = (id: string) => virtualComponents.has(id);
  const categoriesForTable = useMemo(() => {
    const base = (() => {
      // Seleção explícita por filtro — mostra apenas aquela categoria
      if (categoryId !== "all") return categories.filter((c) => c.id === categoryId);
      // Filtros restringiram para um conjunto de metas
      if (allowedCategoryIds) {
        // Se alguma meta é virtual, mostra apenas as virtuais das metas (não seus componentes)
        const goalCatIds = new Set(filteredGoals.map((g) => g.category_id).filter(Boolean) as string[]);
        if (Array.from(goalCatIds).some((id) => isVirtual(id))) {
          return categories.filter((c) => goalCatIds.has(c.id));
        }
        return categories.filter((c) => allowedCategoryIds.has(c.id) && !isVirtual(c.id));
      }
      // Sem filtro: exibe todas as folhas (exclui virtuais para não duplicar somas)
      return categories.filter((c) => !isVirtual(c.id));
    })();
    // No recorte 2.0, KPIs e gráfico só podem falar de MRR e Ativos Pagantes
    if (productScope === "yampa20") return base.filter((c) => YAMPA20_AVAILABLE_BASE_IDS.has(c.id));
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, categoryId, allowedCategoryIds, filteredGoals, virtualComponents, productScope]);

  // Realized per (category, month) — recortado pela janela de comparação (interseção filtro × meta)
  // e restrito às categorias das metas filtradas (evita somar new_mrr + total_mrr + churn etc.).
  const realizedByCatMonth = useMemo(() => {
    const map = new Map<string, number>();
    const addTo = (catId: string, monthIdx: number, val: number) => {
      const key = `${catId}|${monthIdx}`;
      map.set(key, (map.get(key) || 0) + val);
    };
    scopedAgg.filter(scopedAggFilter).forEach((r) => {
      if (!inWindow(r.year_month)) return;
      const d = parseDateBR(r.year_month);
      if (d.getFullYear() !== year) return;
      const v = Number(r.realized_amount || 0);
      const catId = r.category_id || "none";
      addTo(catId, d.getMonth(), v);
      // Se essa categoria é componente de uma virtual, agrega no bucket da virtual também
      const virtuals = componentToVirtuals.get(catId);
      if (virtuals) virtuals.forEach((vId) => addTo(vId, d.getMonth(), v));
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedAgg, scope, categoryId, teamId, userId, campaignId, year, compareWindow, allowedCategoryIds, componentToVirtuals]);

  // Target per (category, month) — meta cheia por mês (para tabela e gráfico mensal)
  const targetByCatMonth = useMemo(() => {
    const map = new Map<string, number>();
    filteredGoals.forEach((g) => {
      monthList.forEach((mStart, idx) => {
        const mEnd = new Date(year, idx + 1, 0, 23, 59, 59, 999);
        const frac = targetFraction(g.period_start, g.period_end, mStart, mEnd);
        if (frac <= 0) return;
        const key = `${g.category_id || "none"}|${idx}`;
        map.set(key, (map.get(key) || 0) + goalTargetValue(g) * frac);
      });
    });
    return map;
  }, [filteredGoals, monthList, year]);

  // ===== Tabela pivot: dados INDEPENDENTES dos filtros de cima =====
  const TABLE_ORDER_KEY = "metabase_table_order_v1";
  const [tableOrder, setTableOrder] = useState<string[]>([]);
  const tableOrderLoadedRef = useRef(false);

  useEffect(() => {
    if (tableOrderLoadedRef.current) return;
    try {
      const raw = localStorage.getItem(TABLE_ORDER_KEY);
      if (raw) setTableOrder(JSON.parse(raw));
    } catch {}
    tableOrderLoadedRef.current = true;
  }, []);

  const defaultTableOrder = useMemo(() => {
    const total = categories.find((c) => c.name === "Total de MRR");
    const net = categories.find((c) => c.name === "Net MRR");
    const head: string[] = [];
    if (total) head.push(total.id);
    if (net) head.push(net.id);
    const rest = categories.filter((c) => !head.includes(c.id)).map((c) => c.id);
    return [...head, ...rest];
  }, [categories]);

  const tableCategories = useMemo(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const savedValid = tableOrder.filter((id) => byId.has(id));
    const merged = [...savedValid, ...defaultTableOrder.filter((id) => !savedValid.includes(id))];
    return merged.map((id) => byId.get(id)!).filter(Boolean);
  }, [categories, tableOrder, defaultTableOrder]);

  const tableRealizedByCatMonth = useMemo(() => {
    const map = new Map<string, number>();
    const addTo = (catId: string, mIdx: number, val: number) => {
      const key = `${catId}|${mIdx}`;
      map.set(key, (map.get(key) || 0) + val);
    };
    scopedAgg.forEach((r) => {
      const d = parseDateBR(r.year_month);
      if (d.getFullYear() !== year) return;
      const v = Number(r.realized_amount || 0);
      const catId = r.category_id || "none";
      addTo(catId, d.getMonth(), v);
      const virtuals = componentToVirtuals.get(catId);
      if (virtuals) virtuals.forEach((vId) => addTo(vId, d.getMonth(), v));
    });
    return map;
  }, [scopedAgg, year, componentToVirtuals]);

  const tableTargetByCatMonth = useMemo(() => {
    const map = new Map<string, number>();
    originScopedGoals.forEach((g) => {
      monthList.forEach((mStart, idx) => {
        const mEnd = new Date(year, idx + 1, 0, 23, 59, 59, 999);
        const frac = targetFraction(g.period_start, g.period_end, mStart, mEnd);
        if (frac <= 0) return;
        const key = `${g.category_id || "none"}|${idx}`;
        map.set(key, (map.get(key) || 0) + goalTargetValue(g) * frac);
      });
    });
    return map;
  }, [originScopedGoals, monthList, year]);


  // ===== Meta Revisada — déficit dos meses encerrados diluído no restante do trimestre =====
  const refYear = isNaN(refDay.getTime()) ? now.getFullYear() : refDay.getFullYear();
  const refMonth = isNaN(refDay.getTime()) ? now.getMonth() : refDay.getMonth();
  const closedBeforeIdx = year < refYear ? 12 : year > refYear ? 0 : refMonth;
  const lowerIsBetterFor = useMemo(() => {
    const dir = new Map(categories.map((c) => [c.id, isBetterBelow(c.goal_direction)]));
    return (id: string) => dir.get(id) ?? false;
  }, [categories]);

  /**
   * O déficit da Meta Revisada é apurado SEMPRE na mesma base das metas cadastradas
   * (yampaFin). Se o "Incluir 2.0" entrasse no cálculo, o realizado extra do 2.0
   * apagaria o déficit de meses encerrados e a meta revisada desapareceria —
   * os dois filtros passam a conviver: 2.0 soma no Realizado, a revisão permanece.
   */
  const revisedBaseAgg = useMemo(
    () =>
      productScope === "all"
        ? sourceAgg.filter((r) => !r.category_id || !YAMPA20_CATEGORY_IDS.has(r.category_id))
        : scopedAgg,
    [sourceAgg, scopedAgg, productScope],
  );

  const buildRealizedMap = (
    rows: AggRow[],
    opts: { applyFilters: boolean },
  ) => {
    const map = new Map<string, number>();
    const addTo = (catId: string, mIdx: number, val: number) => {
      const key = `${catId}|${mIdx}`;
      map.set(key, (map.get(key) || 0) + val);
    };
    rows.forEach((r) => {
      if (opts.applyFilters) {
        if (!scopedAggFilter(r)) return;
        if (!inWindow(r.year_month)) return;
      }
      const d = parseDateBR(r.year_month);
      if (d.getFullYear() !== year) return;
      const v = Number(r.realized_amount || 0);
      const catId = r.category_id || "none";
      addTo(catId, d.getMonth(), v);
      const virtuals = componentToVirtuals.get(catId);
      if (virtuals) virtuals.forEach((vId) => addTo(vId, d.getMonth(), v));
    });
    return map;
  };

  const revisedRealizedByCatMonth = useMemo(
    () => buildRealizedMap(revisedBaseAgg, { applyFilters: true }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [revisedBaseAgg, scope, categoryId, teamId, userId, campaignId, year, compareWindow, allowedCategoryIds, componentToVirtuals],
  );

  const revisedTableRealizedByCatMonth = useMemo(
    () => buildRealizedMap(revisedBaseAgg, { applyFilters: false }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [revisedBaseAgg, year, componentToVirtuals],
  );

  /**
   * Net MRR é o FLUXO do estoque de MRR: a defasagem do mês encerrado é a mesma
   * do Total de MRR. Por isso o déficit dele é apurado na categoria de estoque,
   * garantindo que a revisão do Net MRR seja exatamente o mesmo valor herdado
   * pelo Total de MRR (sem revisões de tamanhos diferentes para a mesma perda).
   */
  const deficitSourceFor = useMemo(
    () => (catId: string) => (catId === NET_MRR_CAT ? BASE_MRR_CAT : catId),
    [],
  );

  const revised = useMemo(
    () =>
      computeRevisedTargets({
        targetByCatMonth,
        realizedByCatMonth: revisedRealizedByCatMonth,
        categoryIds: categoriesForTable.map((c) => c.id),
        currentMonthIdx: closedBeforeIdx,
        lowerIsBetter: lowerIsBetterFor,
        deficitSourceFor,
        // Com filtro por categoria (ex.: só Net MRR), a categoria-fonte do
        // déficit não está nos mapas filtrados — cai nestes mapas completos.
        sourceTargetByCatMonth: tableTargetByCatMonth,
        sourceRealizedByCatMonth: revisedTableRealizedByCatMonth,
      }),
    [targetByCatMonth, revisedRealizedByCatMonth, categoriesForTable, closedBeforeIdx, lowerIsBetterFor, deficitSourceFor, tableTargetByCatMonth, revisedTableRealizedByCatMonth],
  );


  const tableRevised = useMemo(
    () =>
      computeRevisedTargets({
        targetByCatMonth: tableTargetByCatMonth,
        realizedByCatMonth: revisedTableRealizedByCatMonth,
        categoryIds: categories.map((c) => c.id),
        currentMonthIdx: closedBeforeIdx,
        lowerIsBetter: lowerIsBetterFor,
        deficitSourceFor,
      }),
    [tableTargetByCatMonth, revisedTableRealizedByCatMonth, categories, closedBeforeIdx, lowerIsBetterFor, deficitSourceFor],
  );



  const persistTableOrder = (ids: string[]) => {
    setTableOrder(ids);
    try { localStorage.setItem(TABLE_ORDER_KEY, JSON.stringify(ids)); } catch {}
  };

  const dndSensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const handleTableDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = tableCategories.map((c) => c.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    persistTableOrder(arrayMove(ids, from, to));
  };

  const resetTableOrder = () => {
    setTableOrder([]);
    try { localStorage.removeItem(TABLE_ORDER_KEY); } catch {}
  };

  // Meta do Período — soma total das metas selecionadas cujo intervalo intersecta a janela (SEM rateio)
  const totalPeriodTarget = useMemo(() => {
    let sum = 0;
    filteredGoals.forEach((g) => {
      const gs = parseDateBRStart(g.period_start);
      const ge = parseDateBREnd(g.period_end);
      if (overlapDays(gs, ge, windowRange.from, windowRange.to) > 0) {
        sum += goalTargetValue(g);
      }
    });
    return sum;
  }, [filteredGoals, windowRange]);

  // Meta rateada (parcial) — proporcional ao tempo já transcorrido dentro da janela de comparação
  const totalTargetProrated = useMemo(() => {
    let sum = 0;
    filteredGoals.forEach((g) => {
      const gs = parseDateBRStart(g.period_start);
      const ge = parseDateBREnd(g.period_end);
      const gDays = Math.max(1, daysBetween(gs, ge));
      const ov = overlapDays(gs, ge, compareWindow.from, compareWindow.to);
      if (ov <= 0) return;
      sum += goalTargetValue(g) * (ov / gDays);
    });
    return sum;
  }, [filteredGoals, compareWindow]);

  const monthInWindow = (idx: number) => {
    const s = new Date(year, idx, 1);
    const e = new Date(year, idx + 1, 0, 23, 59, 59, 999);
    return overlapDays(s, e, compareWindow.from, compareWindow.to) > 0;
  };

  const chartData = useMemo(() => {
    return monthList.map((_, idx) => {
      let realized = 0;
      let target = 0;
      let revisedTarget = 0;
      // "Todas": somar categorias de naturezas diferentes (MRR + quantidade + churn
      // + Cross-sell...) não tem sentido; cards e gráfico mostram o Total de MRR.
      const chartCats = categoryId === "all"
        ? categoriesForTable.filter((c) => c.id === BASE_MRR_CAT)
        : categoriesForTable;
      chartCats.forEach((c) => {
        realized += realizedByCatMonth.get(`${c.id}|${idx}`) || 0;
        const t = targetByCatMonth.get(`${c.id}|${idx}`) || 0;
        target += t;
        revisedTarget += revised.revisedByCatMonth.get(`${c.id}|${idx}`) ?? t;
      });
      return {
        month: MONTHS[idx],
        Meta: Math.round(target),
        MetaRevisada: Math.round(revisedTarget),
        Realizado: Math.round(realized),
        inWin: monthInWindow(idx),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthList, categoriesForTable, realizedByCatMonth, targetByCatMonth, revised, compareWindow, categoryId]);

  // MRR (Total de MRR) realizado por mês — base do "% de Crescimento a.m.".
  // Já respeita o recorte de produto/origem pois parte de `scopedAgg`.
  const mrrByMonth = useMemo(() => {
    const map = new Array(12).fill(0);
    scopedAgg.forEach((r) => {
      if (r.category_id !== BASE_MRR_CAT) return;
      const d = parseDateBR(r.year_month);
      if (d.getFullYear() !== year) return;
      map[d.getMonth()] += Number(r.realized_amount || 0);
    });
    return map;
  }, [scopedAgg, year]);

  // Ativos Pagantes realizados por mês — base do "% de Crescimento Ativos a.m.".
  // Espelha `mrrByMonth`, filtrando pela categoria de estoque de Ativos Pagantes.
  const ativosByMonth = useMemo(() => {
    const map = new Array(12).fill(0);
    scopedAgg.forEach((r) => {
      if (r.category_id !== BASE_ACTIVE_CAT) return;
      const d = parseDateBR(r.year_month);
      if (d.getFullYear() !== year) return;
      map[d.getMonth()] += Number(r.realized_amount || 0);
    });
    return map;
  }, [scopedAgg, year]);

  /**
   * Séries de estoque SEM o 2.0 (apenas yampaFin) + meses que têm dado do 2.0.
   * Usadas como base de comparação do mês anterior nos KPIs de "% de Crescimento a.m.":
   * o 2.0 é base em migração, então ele só ACRESCENTA no mês corrente — comparar
   * 2.0 contra 2.0 entre meses reduziria indevidamente o crescimento.
   */
  const baseStockByMonth = useMemo(() => {
    const mrr = new Array(12).fill(0);
    const ativos = new Array(12).fill(0);
    const has20 = new Array(12).fill(false);
    sourceAgg.forEach((r) => {
      const d = parseDateBR(r.year_month);
      if (d.getFullYear() !== year) return;
      const m = d.getMonth();
      const v = Number(r.realized_amount || 0);
      if (r.category_id === BASE_MRR_CAT) mrr[m] += v;
      else if (r.category_id === BASE_ACTIVE_CAT) ativos[m] += v;
      else if (r.category_id && YAMPA20_CATEGORY_IDS.has(r.category_id)) has20[m] = true;
    });
    return { mrr, ativos, has20 };
  }, [sourceAgg, year]);





  // Meses cobertos pelo Metabase no ano selecionado
  const coveredMonths = useMemo(() => {
    const s = new Set<number>();
    scopedAgg.forEach((r) => {
      const d = parseDateBR(r.year_month);
      if (d.getFullYear() === year) s.add(d.getMonth());
    });
    return s;
  }, [scopedAgg, year]);

  const missingMonthsInWindow = useMemo(() => {
    const missing: string[] = [];
    monthList.forEach((_, idx) => {
      if (monthInWindow(idx) && !coveredMonths.has(idx)) missing.push(MONTHS[idx]);
    });
    return missing;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthList, coveredMonths, compareWindow]);

  const totalRealized = chartData.reduce((s, r) => s + r.Realizado, 0);
  const totalTarget = totalTargetProrated;
  const totalPct = totalPeriodTarget > 0 ? (totalRealized / totalPeriodTarget) * 100 : 0;

  const yearOptions = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];
  const hasAggData = agg.length > 0;

  const fmt = (v: number) => `R$ ${(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
  const fmtNum = (v: number) => (v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 });
  const fmtPct = (v: number) => `${(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  const fmtByCategory = (c: GoalCategory | undefined, v: number) => {
    const t = c?.metric_type;
    if (t === "count") return fmtNum(v);
    if (t === "ratio") return fmtPct(v);
    return fmt(v);
  };
  const fmtDate = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const pctColor = (pct: number, lte: boolean) => {
    if (lte) {
      if (pct <= 100) return "text-emerald-600";
      if (pct <= 120) return "text-amber-500";
      return "text-rose-500";
    }
    if (pct >= 100) return "text-emerald-600";
    if (pct >= 70) return "text-amber-500";
    return "text-rose-500";
  };

  return (
    <div className="space-y-6">
      {/* Filtros colapsáveis */}
      <Collapsible defaultOpen>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="pb-3 cursor-pointer hover:bg-muted/30 transition-colors group">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Filtros</CardTitle>
                <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent>
              {/* Recorte por produto (conta Stripe) */}
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-4">
                <div className="w-full sm:w-[220px]">
                  <Label className="text-xs">Produto</Label>
                  <Select value={productScope} onValueChange={(v) => setProductScope(v as ProductScope)}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(["yampafin", "yampa20", "all"] as ProductScope[]).map((p) => (
                        <SelectItem key={p} value={p}>{PRODUCT_LABELS[p]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {productScope !== "yampa20" && (
                  <div className="flex items-center gap-2 pb-1">
                    <Switch
                      id="include-yampa20"
                      checked={productScope === "all"}
                      onCheckedChange={(v) => setProductScope(v ? "all" : "yampafin")}
                    />
                    <Label htmlFor="include-yampa20" className="text-xs cursor-pointer">Incluir 2.0</Label>
                  </div>
                )}
                <div className="w-full sm:w-[220px]">
                  <Label className="text-xs">Origem</Label>
                  <Select value={originFilterRaw} disabled={gatewayFilter !== "all"} onValueChange={(v) => setOriginFilter(v as OriginFilter)}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ORIGIN_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full sm:w-[180px]">
                  <Label className="text-xs">Gateway</Label>
                  <Select value={gatewayFilter} onValueChange={(v) => setGatewayFilter(v as GatewayFilter)}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="stripe">Stripe</SelectItem>
                      <SelectItem value="vindi">Vindi</SelectItem>
                      <SelectItem value="4blue">4blue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full sm:w-auto">
                  <Label className="text-xs">Cenário de crescimento</Label>
                  <GoalScenarioSelector />
                </div>
              </div>
              {productScope !== "yampafin" && (
                <p className="mb-4 text-xs text-amber-600">{YAMPA20_SCOPE_NOTE}</p>
              )}
              {gatewayFilter !== "all" && (
                <p className="mb-4 text-xs text-amber-600">
                  Gateway: Stripe = clientes Yampa da base (sem os da Vindi); Vindi = clientes ativos cobrados pela Vindi;
                  4blue = clientes de origem 4blue. Na Vindi, só Total de MRR, Usuários e vendas do mês têm recorte.
                </p>
              )}
              {isOriginFiltered(originFilter) && (
                <p className="mb-4 text-xs text-amber-600">
                  Recorte por origem apurado na base cliente a cliente de ativos pagantes: Total de
                  MRR, Ativos Pagantes, New MRR, Recuperados, Upsell, Downsell, Churn e Net MRR.
                  Métricas sem origem na base aparecem como "—". As metas exibidas são as
                  cadastradas para esta origem. {ORIGIN_MONTHLY_MIN_HINT}.
                </p>
              )}



              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-start">
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Período</Label>
                  </div>
                  <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="day">Dia</SelectItem>
                      <SelectItem value="week">Semana</SelectItem>
                      <SelectItem value="month">Mês</SelectItem>
                      <SelectItem value="year">Ano inteiro</SelectItem>
                      <SelectItem value="custom">Personalizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {period !== "custom" && (
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end justify-between gap-2">
                    <Label className="text-xs">Data de referência</Label>
                    {refDate !== todayKey && (
                      <button
                        type="button"
                        className="text-[10px] text-primary hover:underline"
                        onClick={() => setRefDate(todayKey)}
                      >
                        Hoje
                      </button>
                    )}
                  </div>
                  <Input type="date" className="h-10" value={refDate} max={todayKey} onChange={(e) => setRefDate(e.target.value || todayKey)} />
                </div>
                )}
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Comparar até</Label>
                  </div>
                  <Select value={compareMode} onValueChange={(v) => setCompareMode(v as CompareMode)}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="to_date">Até hoje (parcial)</SelectItem>
                      <SelectItem value="full">Período completo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Ano</Label>
                  </div>
                  <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {yearOptions.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Escopo</Label>
                  </div>
                  <Select value={scope} onValueChange={setScope}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="company">Empresa</SelectItem>
                      <SelectItem value="team">Equipe</SelectItem>
                      <SelectItem value="user">Vendedor</SelectItem>
                      <SelectItem value="campaign">Campanha</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Categoria</Label>
                  </div>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {(["sales", "cs", "campaign", "financial"] as const).map((a) => {
                        const items = categories.filter((c) => c.area === a);
                        if (!items.length) return null;
                        return (
                          <div key={a}>
                            <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{AREA_LABELS[a]}</div>
                            {items.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                          </div>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Equipe</Label>
                  </div>
                  <Select value={teamId} onValueChange={setTeamId}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {teams.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Vendedor</Label>
                  </div>
                  <Select value={userId} onValueChange={setUserId}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      {profiles.map((p) => <SelectItem key={p.user_id} value={p.user_id}>{p.full_name || "—"}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="h-4 flex items-end">
                    <Label className="text-xs">Campanha</Label>
                  </div>
                  <Select value={campaignId} onValueChange={setCampaignId}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {campaigns.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {period === "custom" && (
                  <>

                    <div className="flex flex-col gap-1">
                      <div className="h-4 flex items-end">
                        <Label className="text-xs">De</Label>
                      </div>
                      <Input type="date" className="h-10" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="h-4 flex items-end">
                        <Label className="text-xs">Até</Label>
                      </div>
                      <Input type="date" className="h-10" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
                    </div>
                  </>
                )}
              </div>


              {/* Selos de contexto */}
              <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
                <Badge variant="outline">Janela: {fmtDate(effectiveWindow.from)} → {fmtDate(effectiveWindow.to)}</Badge>
                <Badge variant="outline">
                  Base Metabase: {maxCapture ? `até ${new Date(maxCapture).toLocaleDateString("pt-BR")}` : "sem capturas"}
                </Badge>
                {compareMode === "to_date" && (
                  <Badge variant="secondary">Meta rateada até a captura mais recente</Badge>
                )}
                {missingMonthsInWindow.length > 0 && (
                  <Badge variant="outline" className="border-amber-400 text-amber-600">
                    Sem dados no Metabase para: {missingMonthsInWindow.join(", ")}
                  </Badge>
                )}
                {historicalMode && hasSnapshotForRef && (
                  <Badge className="gap-1 bg-amber-500 hover:bg-amber-500 text-white">
                    <History className="h-3 w-3" />
                    Snapshot de {fmtDateKey(refDate)}
                  </Badge>
                )}
                {historicalMode && hasSnapshotForRef && snapshotMeta.isPartial && (
                  <Badge variant="outline" className="border-amber-400 text-amber-600">
                    Snapshot parcial — {snapshotMeta.count}/{EXPECTED_SNAPSHOT_METRICS} métricas (ausentes exibem "—")
                  </Badge>
                )}
                {historicalMode && hasSnapshotForRef && snapshotMeta.isCarryForward && (
                  <Badge variant="outline" className="border-sky-400 text-sky-600">
                    Sem captura no dia — valores replicados do último dia capturado
                  </Badge>
                )}

                {historicalMode && !hasSnapshotForRef && (
                  <Badge variant="outline" className="border-rose-400 text-rose-600">
                    Sem snapshot para {fmtDateKey(refDate)}
                  </Badge>
                )}
                {snapLoading && <Badge variant="secondary">Carregando snapshot…</Badge>}

              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Modo histórico — avisos sobre a origem do realizado */}
      {historicalMode && hasSnapshotForRef && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge className="gap-1 bg-amber-500 hover:bg-amber-500 text-white">
            <History className="h-3 w-3" /> Snapshot de {fmtDateKey(refDate)}
          </Badge>
          <span className="text-muted-foreground">
            Realizado do histórico diário{snapshotMeta.tipo ? ` (${snapshotMeta.tipo})` : ""} — metas inalteradas.
          </span>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setRefDate(todayKey)}>
            Voltar para hoje
          </Button>
        </div>
      )}

      {historicalMode && !hasSnapshotForRef && (
        <Card className="border-amber-400/60 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-4 text-sm space-y-2">
            <p className="font-medium text-amber-700 dark:text-amber-400">
              Sem snapshot para {fmtDateKey(refDate)}.
            </p>
            <p className="text-xs text-muted-foreground">
              O realizado não é exibido para evitar mostrar o valor de outro dia como se fosse desta data.
              Datas disponíveis: {snapDates.length ? snapDates.map(fmtDateKey).join(", ") : "nenhuma"}.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {nearestPreviousSnapshot && (
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setRefDate(nearestPreviousSnapshot)}>
                  Usar {fmtDateKey(nearestPreviousSnapshot)} (mais próxima anterior)
                </Button>
              )}
              <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setRefDate(todayKey)}>
                Voltar para hoje
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {historicalMode && hasSnapshotForRef && snapshotMeta.reconstructedKeys.length > 0 && (
        <p
          className="flex items-start gap-1.5 text-xs text-amber-600"
          title={`Reconstruído de registro textual (não lido da fonte): ${snapshotMeta.reconstructedKeys.join(", ")}`}
        >
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>
            {snapshotMeta.reconstructedKeys.length} métrica(s) deste snapshot foram reconstruídas de registro textual,
            não lidas diretamente da fonte: {snapshotMeta.reconstructedKeys.join(", ")}.
          </span>
        </p>
      )}


      {/* KPI resumo */}
      {(() => {
        const selectedCat = categoryId !== "all" ? categories.find((c) => c.id === categoryId) : undefined;
        const kpiFmt = (v: number) => (selectedCat ? fmtByCategory(selectedCat, v) : fmt(v));
        const yTickFmt = (v: number) => {
          if (selectedCat?.metric_type === "count") return fmtNum(v);
          if (selectedCat?.metric_type === "ratio") return `${v.toFixed(0)}%`;
          return `R$ ${(v / 1000).toFixed(0)}k`;
        };
        const refBase = isNaN(refDay.getTime()) ? now : refDay;
        const currentMonthIdx = year === refBase.getFullYear() ? refBase.getMonth() : 11;
        const monthRow = chartData[currentMonthIdx];
        const revisedOn = goalMode === "revised";
        const monthOriginalTarget = monthRow?.Meta || 0;
        const monthTarget = revisedOn ? (monthRow?.MetaRevisada ?? monthOriginalTarget) : monthOriginalTarget;
        const monthRealized = monthRow?.Realizado || 0;
        const monthGap = monthTarget - monthRealized;
        const monthPct = monthTarget > 0 ? (monthRealized / monthTarget) * 100 : 0;
        const prevMonthIdx = currentMonthIdx - 1;
        // Com "Incluir 2.0", o mês corrente é o estoque COMBINADO e o mês anterior
        // é o fechamento do yampaFin: o 2.0 acrescenta, nunca reduz o crescimento.
        const combineRef = productScope === "all" && !!baseStockByMonth.has20[currentMonthIdx];
        const curMrr = mrrByMonth[currentMonthIdx] || 0;
        const prevMrr = (combineRef ? baseStockByMonth.mrr[prevMonthIdx] : mrrByMonth[prevMonthIdx]) || 0;
        const curAtivos = ativosByMonth[currentMonthIdx] || 0;
        const prevAtivos = (combineRef ? baseStockByMonth.ativos[prevMonthIdx] : ativosByMonth[prevMonthIdx]) || 0;
        /**
         * Recorte de campanha: a base (mês anterior) é sempre a mesma; muda a
         * parcela do mês atual. Assim, Campanha + Não-campanha = Tudo.
         *   Tudo         = cur/prev - 1
         *   Campanha     = entradasCampanha/prev
         *   Não-campanha = (cur - entradasCampanha)/prev - 1
         */
        const campMrrEntry = campaignEntries.mrrByMonth[currentMonthIdx] || 0;
        const campAtivosEntry = campaignEntries.ativosByMonth[currentMonthIdx] || 0;
        const growthOf = (cur: number, prev: number, campEntry: number) => {
          if (!(prev > 0)) return null;
          if (growthCampaign === "campaign") return (campEntry / prev) * 100;
          if (growthCampaign === "non_campaign") return ((cur - campEntry) / prev - 1) * 100;
          return (cur / prev - 1) * 100;
        };
        const growthPct = growthOf(curMrr, prevMrr, campMrrEntry);
        const growthPctAtivos = growthOf(curAtivos, prevAtivos, campAtivosEntry);
        const growthCampaignOptions: { value: GrowthCampaignFilter; label: string }[] = [
          { value: "all", label: "Tudo" },
          { value: "campaign", label: "Campanha" },
          { value: "non_campaign", label: "Não-campanha" },
        ];

        const monthLabel = MONTHS[currentMonthIdx];
        const revisedDeltaInWindow = chartData.reduce(
          (s, r) => s + (r.inWin ? (r.MetaRevisada || 0) - (r.Meta || 0) : 0),
          0,
        );
        const periodTargetEff = revisedOn ? totalPeriodTarget + revisedDeltaInWindow : totalPeriodTarget;
        const periodGap = periodTargetEff - totalRealized;
        const periodPct = periodTargetEff > 0 ? (totalRealized / periodTargetEff) * 100 : 0;
        const isLessBetter = !!selectedCat && isBetterBelow(selectedCat.goal_direction);

        const gapColor = (gap: number) => {
          if (gap === 0) return "text-muted-foreground";
          if (isLessBetter) {
            return gap > 0 ? "text-emerald-600" : "text-rose-500";
          }
          return gap > 0 ? "text-rose-500" : "text-emerald-600";
        };
        const gapLabel = (gap: number) => {
          if (gap === 0) return "Na meta";
          if (isLessBetter) {
            return gap > 0 ? "Dentro da meta" : "Acima do limite";
          }
          return gap > 0 ? "Faltam" : "Acima da meta";
        };
        const gapTitle = (gap: number) => {
          const isExcess = isLessBetter ? gap > 0 : gap < 0;
          return isExcess ? "EXCEDENTE DA META" : "Saldo para Meta";
        };
        const gapValue = (gap: number) => kpiFmt(Math.abs(gap));
        return (
          <>
            <div className="flex flex-wrap items-center justify-start gap-x-2 gap-y-2 sm:justify-end">
              {canEdit("goals_strategic") && (
                <Button size="sm" variant="outline" className="h-7 px-3 text-xs" onClick={refreshBpoMrr} disabled={refreshingMrr}
                  title="Confere o BPO cross-sell na Stripe e atualiza a última base oficial disponível do mês">
                  <RefreshCw className={`mr-1 h-3.5 w-3.5 ${refreshingMrr ? "animate-spin" : ""}`} />
                  {refreshingMrr ? "Atualizando MRR..." : "Atualizar MRR BPO (cross-sell)"}
                </Button>
              )}
              <span className="text-xs text-muted-foreground">Meta:</span>
              <div className="inline-flex rounded-md border p-0.5 bg-muted/40">

                <Button
                  size="sm"
                  variant={goalMode === "original" ? "default" : "ghost"}
                  className="h-7 px-3 text-xs"
                  onClick={() => changeGoalMode("original")}
                >
                  Original
                </Button>
                <Button
                  size="sm"
                  variant={goalMode === "revised" ? "default" : "ghost"}
                  className="h-7 px-3 text-xs"
                  onClick={() => changeGoalMode("revised")}
                >
                  Revisada
                </Button>
              </div>
              <span className="text-xs text-muted-foreground sm:ml-2">Visão:</span>
              <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                <Button
                  size="sm"
                  variant={kpiView === "month" ? "default" : "ghost"}
                  className="h-7 px-3 text-xs"
                  onClick={() => setKpiView("month")}
                >
                  Mês vigente
                </Button>
                <Button
                  size="sm"
                  variant={kpiView === "period" ? "default" : "ghost"}
                  className="h-7 px-3 text-xs"
                  onClick={() => setKpiView("period")}
                >
                  Acumulado do período
                </Button>
              </div>
            </div>
            {revisedOn && (
              <p className="text-xs text-amber-600">
                Meta revisada: o déficit dos meses já encerrados é redistribuído nos meses restantes do mesmo trimestre.
                Superávit não abate metas futuras.
              </p>
            )}
            {kpiView === "month" ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">Crescimento:</span>
                  <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                    {growthCampaignOptions.map((o) => (
                      <Button
                        key={o.value}
                        size="sm"
                        variant={growthCampaign === o.value ? "default" : "ghost"}
                        className="h-7 px-3 text-xs"
                        onClick={() => changeGrowthCampaign(o.value)}
                      >
                        {o.label}
                      </Button>
                    ))}
                  </div>
                  {growthCampaign !== "all" && campaignEntries.loading && (
                    <span className="text-[10px] text-muted-foreground">carregando entradas de campanha...</span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <Card><CardContent className="p-3 sm:p-4">
                    <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">
                      % de Crescimento MRR a.m.{growthCampaign === "campaign" ? " · campanha" : growthCampaign === "non_campaign" ? " · não-campanha" : ""}
                    </p>
                    {growthPct === null ? (
                      <p className="text-xl sm:text-2xl font-bold text-muted-foreground">—</p>
                    ) : (
                      <>
                        <p className={`text-xl sm:text-2xl font-bold ${growthPct > 0 ? "text-emerald-600" : growthPct < 0 ? "text-rose-500" : "text-muted-foreground"}`}>
                          {growthPct > 0 ? "+" : "−"}{Math.abs(growthPct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {prevMonthIdx < 0
                            ? ""
                            : growthCampaign === "campaign"
                              ? `${MONTHS[currentMonthIdx]} entradas R$ ${campMrrEntry.toLocaleString("pt-BR", { maximumFractionDigits: 0 })} · base ${MONTHS[prevMonthIdx]} R$ ${(prevMrr || 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`
                              : `${MONTHS[currentMonthIdx]} R$ ${((growthCampaign === "non_campaign" ? curMrr - campMrrEntry : curMrr) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} · vs ${MONTHS[prevMonthIdx]} R$ ${(prevMrr || 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`}
                        </p>
                      </>
                    )}
                  </CardContent></Card>
                  <Card><CardContent className="p-3 sm:p-4">
                    <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">
                      % de Crescimento Ativos Pagantes a.m.{growthCampaign === "campaign" ? " · campanha" : growthCampaign === "non_campaign" ? " · não-campanha" : ""}
                    </p>
                    {growthPctAtivos === null ? (
                      <p className="text-xl sm:text-2xl font-bold text-muted-foreground">—</p>
                    ) : (
                      <>
                        <p className={`text-xl sm:text-2xl font-bold ${growthPctAtivos > 0 ? "text-emerald-600" : growthPctAtivos < 0 ? "text-rose-500" : "text-muted-foreground"}`}>
                          {growthPctAtivos > 0 ? "+" : "−"}{Math.abs(growthPctAtivos).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {prevMonthIdx < 0
                            ? ""
                            : growthCampaign === "campaign"
                              ? `${MONTHS[currentMonthIdx]} entradas ${campAtivosEntry.toLocaleString("pt-BR")} · base ${MONTHS[prevMonthIdx]} ${(prevAtivos || 0).toLocaleString("pt-BR")}`
                              : `${MONTHS[currentMonthIdx]} ${((growthCampaign === "non_campaign" ? curAtivos - campAtivosEntry : curAtivos) || 0).toLocaleString("pt-BR")} · vs ${MONTHS[prevMonthIdx]} ${(prevAtivos || 0).toLocaleString("pt-BR")}`}
                        </p>
                      </>
                    )}
                  </CardContent></Card>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                  <Card className="border-primary/40"><CardContent className="p-3 sm:p-4">
                    <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">
                      Meta do Mês ({monthLabel})
                    </p>
                    <p className={`text-xl sm:text-2xl font-bold ${revisedOn && Math.abs(monthTarget - monthOriginalTarget) > 0.5 ? "text-amber-600" : ""}`}>
                      {kpiFmt(monthTarget)}
                    </p>
                    {revisedOn && Math.abs(monthTarget - monthOriginalTarget) > 0.5 && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        original {kpiFmt(monthOriginalTarget)} · revisada pelo trimestre
                      </p>
                    )}
                  </CardContent></Card>
                  <Card><CardContent className="p-3 sm:p-4">
                    <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">Realizado do Mês</p>
                    <p className="text-xl sm:text-2xl font-bold text-primary">{kpiFmt(monthRealized)}</p>
                  </CardContent></Card>
                  <Card><CardContent className="p-3 sm:p-4">
                    <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">{gapTitle(monthGap)}</p>
                    <p className={`text-xl sm:text-2xl font-bold ${gapColor(monthGap)}`}>{gapValue(monthGap)}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{gapLabel(monthGap)}</p>
                  </CardContent></Card>
                  <Card><CardContent className="p-3 sm:p-4">
                    <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">% Atingido (vs Meta)</p>
                    <p className={`text-xl sm:text-2xl font-bold ${pctColor(monthPct, isLessBetter)}`}>{monthPct.toFixed(1)}%</p>
                  </CardContent></Card>
                </div>
              </>

            ) : (
              <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
                <Card className="border-primary/40"><CardContent className="p-3 sm:p-4">
                  <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">Meta do Período</p>
                  <p className={`text-xl sm:text-2xl font-bold ${revisedOn && Math.abs(periodTargetEff - totalPeriodTarget) > 0.5 ? "text-amber-600" : ""}`}>
                    {kpiFmt(periodTargetEff)}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {revisedOn && Math.abs(periodTargetEff - totalPeriodTarget) > 0.5
                      ? `original ${kpiFmt(totalPeriodTarget)}`
                      : `${filteredGoals.length} meta(s) somada(s)`}
                  </p>
                </CardContent></Card>
                <Card><CardContent className="p-3 sm:p-4">
                  <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">Meta Rateada (YtD)</p>
                  <p className="text-xl sm:text-2xl font-bold text-muted-foreground">{kpiFmt(totalTarget)}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">referência p/ gráfico mensal</p>
                </CardContent></Card>
                <Card><CardContent className="p-3 sm:p-4">
                  <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">Realizado (Metabase)</p>
                  <p className="text-xl sm:text-2xl font-bold text-primary">{kpiFmt(totalRealized)}</p>
                </CardContent></Card>
                <Card><CardContent className="p-3 sm:p-4">
                  <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">{gapTitle(periodGap)}</p>
                  <p className={`text-xl sm:text-2xl font-bold ${gapColor(periodGap)}`}>{gapValue(periodGap)}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{gapLabel(periodGap)}</p>
                </CardContent></Card>
                <Card><CardContent className="p-3 sm:p-4">
                  <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide leading-tight">% Atingido (vs Meta)</p>
                  <p className={`text-xl sm:text-2xl font-bold ${pctColor(periodPct, isLessBetter)}`}>{periodPct.toFixed(1)}%</p>
                </CardContent></Card>
              </div>
            )}


            {/* Gráfico */}
            <Card>
              <CardHeader className="px-4 md:px-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle className="text-sm sm:text-base">
                    Realizado vs Meta — {year}
                    {revisedOn && <Badge variant="outline" className="ml-2 border-amber-400 text-amber-600 text-[10px]">+ Meta revisada</Badge>}
                  </CardTitle>
                  <Select value={chartType} onValueChange={(v) => setChartType(v as "bar" | "line")}>
                    <SelectTrigger className="h-9 w-full text-xs sm:h-8 sm:w-[140px]">
                      <SelectValue placeholder="Tipo de gráfico" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bar">Barras</SelectItem>
                      <SelectItem value="line">Linhas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="px-2 sm:px-4 md:px-6">
                <div className="h-64 sm:h-80 w-full">
                  <ResponsiveContainer>
                    {chartType === "bar" ? (
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} tickFormatter={yTickFmt} />
                        <Tooltip formatter={(v: number) => kpiFmt(v)} />
                        <Legend />

                        <Bar dataKey="Meta" fill="hsl(var(--muted-foreground))" />
                        <Bar dataKey="Realizado" fill="hsl(var(--primary))" />
                        {revisedOn && (
                          <Bar dataKey="MetaRevisada" name="Meta revisada" fill="hsl(38 92% 50%)" />

                        )}
                      </BarChart>
                    ) : (
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} tickFormatter={yTickFmt} />
                        <Tooltip formatter={(v: number) => kpiFmt(v)} />
                        <Legend />

                        <Line type="monotone" dataKey="Meta" name="Meta original" stroke="hsl(var(--muted-foreground))" strokeWidth={2} strokeDasharray={revisedOn ? "5 4" : undefined} dot={{ r: 3 }} />
                        {revisedOn && (
                          <Line type="monotone" dataKey="MetaRevisada" name="Meta revisada" stroke="hsl(38 92% 50%)" strokeWidth={2.5} dot={{ r: 3 }} />
                        )}
                        <Line type="monotone" dataKey="Realizado" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                      </LineChart>
                    )}

                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </>
        );
      })()}

      {/* Tabela pivot — sempre mostra todas as categorias, independente dos filtros acima */}
      <Card>
        <CardHeader className="px-4 md:px-6 flex flex-col items-stretch gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm sm:text-base">
              Metas por categoria × mês
              {goalMode === "revised" && <Badge variant="outline" className="ml-2 border-amber-400 text-amber-600 text-[10px]">Meta revisada</Badge>}
              {productScope !== "yampafin" && (
                <Badge variant="outline" className="ml-2 text-[10px]">{PRODUCT_LABELS[productScope]}</Badge>
              )}
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Arraste as linhas para reorganizar. A ordem é salva localmente.
              {goalMode === "revised" && " Metas em âmbar herdaram o déficit dos meses anteriores do trimestre."}
              {productScope !== "yampafin" && ` ${YAMPA20_SCOPE_NOTE}`}
              <span className="md:hidden"> Deslize a tabela na horizontal para ver todos os meses.</span>
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={resetTableOrder} className="gap-1 h-9 justify-start sm:justify-center">
            <RotateCcw className="h-3.5 w-3.5" /> Restaurar ordem padrão
          </Button>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="sticky left-0 bg-background z-10 w-8" />
                <TableHead className="sticky left-8 bg-background z-10 min-w-[200px]">Categoria</TableHead>
                {monthList.map((_, idx) => (
                  <TableHead key={idx} colSpan={3} className="text-center border-l">{MONTHS[idx]}</TableHead>
                ))}
                <TableHead colSpan={3} className="text-center border-l bg-muted/50">YTD</TableHead>
              </TableRow>
              <TableRow>
                <TableHead className="sticky left-0 bg-background z-10 w-8" />
                <TableHead className="sticky left-8 bg-background z-10" />
                {monthList.map((_, idx) => (
                  <Fragment key={`head-month-${idx}`}>
                    <TableHead className="text-right text-[10px] border-l">Meta</TableHead>
                    <TableHead className="text-right text-[10px]">Real.</TableHead>
                    <TableHead className="text-right text-[10px]">%</TableHead>
                  </Fragment>
                ))}
                <TableHead className="text-right text-[10px] border-l bg-muted/50">Meta</TableHead>
                <TableHead className="text-right text-[10px] bg-muted/50">Real.</TableHead>
                <TableHead className="text-right text-[10px] bg-muted/50">%</TableHead>
              </TableRow>
            </TableHeader>
            <DndContext sensors={dndSensors} collisionDetection={closestCenter} onDragEnd={handleTableDragEnd}>
              <SortableContext items={tableCategories.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                <TableBody>
                  {tableCategories.map((c) => (
                    <SortableCategoryRow
                      key={c.id}
                      category={c}
                      monthList={monthList}
                      targetMap={tableTargetByCatMonth}
                      realizedMap={tableRealizedByCatMonth}
                      revisedMap={tableRevised.revisedByCatMonth}
                      showRevised={goalMode === "revised"}
                      unavailable={isUnavailableCategory(c.id)}

                      fmt={fmtByCategory}
                      pctColor={pctColor}
                    />
                  ))}
                  {tableCategories.length === 0 && (
                    <TableRow><TableCell colSpan={40} className="text-center text-muted-foreground py-6">Nenhuma categoria cadastrada.</TableCell></TableRow>
                  )}
                </TableBody>
              </SortableContext>
            </DndContext>
          </Table>
        </CardContent>
      </Card>


      {!hasAggData && !loading && (
        <Card>
          <CardHeader><CardTitle className="text-base">Aguardando dados do Metabase</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>Nenhum dado foi ingerido ainda. O agente do Claude Code deve enviar capturas diárias via <code>POST</code> para a Edge Function <code>metabase-ingest</code>.</p>
            <p>Cabeçalho de autenticação: <code>x-cron-secret: $CRON_SECRET</code></p>
            <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">{`{
  "capture_date": "2026-07-27",
  "rows": [
    {
      "metric_key": "new_mrr",
      "scope": "user",
      "user_id": "<uuid>",
      "area": "sales",
      "category_id": "<uuid opcional>",
      "amount": 12500,
      "deals_count": 5,
      "source_url": "https://metabase..."
    }
  ]
}`}</pre>
          </CardContent>
        </Card>
      )}

      <CategoryWeeklyMatrix />

      {canView("planejamento_comercial") && <CommercialPlanComparison goals={rawGoals} />}
    </div>

  );
}

interface SortableCategoryRowProps {
  category: GoalCategory;
  monthList: Date[];
  targetMap: Map<string, number>;
  realizedMap: Map<string, number>;
  revisedMap?: Map<string, number>;
  showRevised?: boolean;
  /** Métrica não existe no recorte selecionado (ex.: yampa 2.0) → tudo "—" */
  unavailable?: boolean;
  fmt: (c: GoalCategory | undefined, v: number) => string;
  pctColor: (pct: number, lte: boolean) => string;
}

function SortableCategoryRow({ category: c, monthList, targetMap, realizedMap, revisedMap, showRevised, unavailable, fmt, pctColor }: SortableCategoryRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: c.id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    position: "relative",
    zIndex: isDragging ? 20 : undefined,
  };
  const lte = isBetterBelow(c.goal_direction);
  let ytdT = 0, ytdR = 0;
  return (
    <TableRow ref={setNodeRef} style={style} className={unavailable ? "opacity-60" : undefined}>
      <TableCell className="sticky left-0 bg-background z-10 w-8 p-1 cursor-grab active:cursor-grabbing text-muted-foreground" {...attributes} {...listeners}>
        <GripVertical className="h-4 w-4" />
      </TableCell>
      <TableCell className="sticky left-8 bg-background z-10 font-medium">
        <div className="flex items-center gap-2">
          <span>{c.name}</span>
          <Badge variant="outline" className="text-[9px]">{AREA_LABELS[c.area]}</Badge>
          {unavailable && <Badge variant="secondary" className="text-[9px]">n/d neste recorte</Badge>}
        </div>
      </TableCell>
      {monthList.map((_, idx) => {
        if (unavailable) {
          return (
            <Fragment key={`cell-month-${idx}`}>
              <TableCell className="text-right text-xs border-l text-muted-foreground">—</TableCell>
              <TableCell className="text-right text-xs text-muted-foreground">—</TableCell>
              <TableCell className="text-right text-xs text-muted-foreground">—</TableCell>
            </Fragment>
          );
        }
        const original = targetMap.get(`${c.id}|${idx}`) || 0;
        const rev = revisedMap?.get(`${c.id}|${idx}`) ?? original;
        const hasRev = !!showRevised && original > 0 && Math.abs(rev - original) > 0.5;
        const t = showRevised && original > 0 ? rev : original;
        const r = realizedMap.get(`${c.id}|${idx}`) || 0;
        const pct = t > 0 ? (r / t) * 100 : 0;
        ytdT += t; ytdR += r;
        return (
          <Fragment key={`cell-month-${idx}`}>
            <TableCell className="text-right text-xs border-l">
              {t > 0 ? (
                <span className={hasRev ? "text-amber-600 font-medium" : undefined}>{fmt(c, t)}</span>
              ) : "—"}
              {hasRev && (
                <span className="block text-[9px] text-muted-foreground line-through">{fmt(c, original)}</span>
              )}
            </TableCell>
            <TableCell className="text-right text-xs">{realizedMap.has(`${c.id}|${idx}`) ? fmt(c, r) : "—"}</TableCell>
            <TableCell className={`text-right text-xs font-semibold ${t > 0 ? pctColor(pct, lte) : "text-muted-foreground"}`}>
              {t > 0 ? `${pct.toFixed(0)}%` : "—"}
            </TableCell>
          </Fragment>
        );
      })}
      <TableCell className="text-right text-xs border-l bg-muted/30">
        {unavailable ? <span className="text-muted-foreground">—</span> : fmt(c, ytdT)}
      </TableCell>
      <TableCell className="text-right text-xs bg-muted/30">{unavailable ? "—" : fmt(c, ytdR)}</TableCell>
      <TableCell className={`text-right text-xs font-semibold bg-muted/30 ${!unavailable && ytdT > 0 ? pctColor((ytdR / ytdT) * 100, lte) : "text-muted-foreground"}`}>
        {unavailable || ytdT <= 0 ? "—" : `${((ytdR / ytdT) * 100).toFixed(0)}%`}
      </TableCell>
    </TableRow>
  );
}

