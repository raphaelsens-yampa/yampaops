import { fetchOfficialCsRecoveries, type CsRecovery } from "@/lib/csRecoveries";
import { openMonthSalesFromStripe, OPEN_MONTH_STRIPE_SLUGS, type OpenMonthSales } from "@/lib/openMonthStripeRealized";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { isBetterBelow } from "@/lib/goalCategories";
import { useDb } from "@/integrations/dbContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TvLinksDialog } from "./TvLinksDialog";
import { toBRDateKey, weeksOfMonth } from "./tactical/types";
import { useCategoryWeeklyData } from "./tactical/useCategoryWeeklyData";
import { buildOperationalPeriodModel, resolveOperationalDayRealized } from "./operationalGoalsModel";
import { fetchAllPaged } from "@/lib/supabasePaged";
import { OperationalMonthReport } from "./OperationalMonthReport";
import { OperationalDailyChart } from "./OperationalDailyChart";
import { buildDailyChartRows } from "@/lib/operationalDailyChart";
import { useOriginRealized } from "./useOriginRealized";
import {
  CATEGORY_SLUG_TO_ORIGIN_METRIC,
  ORIGIN_OPTIONS,
  isOriginFiltered,
  stripeConversionOrigin,
  type OriginFilter,
} from "@/lib/origins";
import { isCountedSale, salesCountForRange, salesTargetForRange, type SalesGoal } from "@/lib/operationalSalesCount";
import { operationalPaidOperation } from "@/lib/operationalPaidOperation";
import { operationalOriginGoals, OPERATIONAL_DEFAULT_ORIGIN } from "@/lib/operationalOriginGoals";

type OperationalArea = "sales" | "cs";

const NORTH_STAR: Record<OperationalArea, { slug: string; team: string; label: string; help: string }> = {
  sales: {
    slug: "mrr_increase",
    team: "Time de Vendas",
    label: "New MRR",
    help: "Soma novas vendas, recuperações de churn e upsell.",
  },
  cs: {
    slug: "mrr_decrease",
    team: "Time de CS",
    label: "Churn MRR",
    help: "Soma churns e downsell. Quanto menor, melhor.",
  },
};

function formatMoney(value: number | null): string {
  if (value === null) return "—";
  return `R$ ${value.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

function clampProgress(realized: number | null, target: number): number {
  if (realized === null || target <= 0) return 0;
  return Math.min((realized / target) * 100, 100);
}

export function OperationalGoals({ tvArea }: { tvArea?: OperationalArea } = {}) {
  const { canView, role, user } = useAuth();
  const canEditSalesRef = !tvArea && (user?.email ?? "").toLowerCase() === "raphael@yampa.com.br";
  const supabase = useDb();
  const canViewSales = tvArea ? tvArea === "sales" : canView("goals_operational_sales");
  const canViewCs = tvArea ? tvArea === "cs" : canView("goals_operational_cs");
  const allowedAreas = useMemo(
    () => ([canViewSales && "sales", canViewCs && "cs"].filter(Boolean) as OperationalArea[]),
    [canViewSales, canViewCs],
  );
  const realToday = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);
  const [area, setArea] = useState<OperationalArea>(allowedAreas[0] ?? "sales");
  const [refMonth, setRefMonth] = useState(() => new Date(realToday.getFullYear(), realToday.getMonth(), 1));
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [selectedDay, setSelectedDay] = useState(toBRDateKey(realToday));
  const refMonthKey = toBRDateKey(new Date(refMonth.getFullYear(), refMonth.getMonth(), 1));
  const [salesRefPct, setSalesRefPct] = useState<number | null>(null);
  const [refReloadKey, setRefReloadKey] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (supabase as any)
      .from("operational_goal_overrides")
      .select("growth_pct")
      .eq("area", "sales")
      .eq("year_month", refMonthKey)
      .maybeSingle()
      .then(({ data }: { data: { growth_pct: number } | null }) => {
        if (!cancelled) setSalesRefPct(data ? Number(data.growth_pct) : null);
      });
    return () => {
      cancelled = true;
    };
  }, [refMonthKey, supabase, refReloadKey]);
  const [origin, setOrigin] = useState<OriginFilter>(tvArea ? "all" : OPERATIONAL_DEFAULT_ORIGIN);
  const originFiltered = isOriginFiltered(origin);
  const { categories, targets, series, actualSnapshotDate, loading } = useCategoryWeeklyData(
    refMonth, 0, origin, false, "all", area === "sales" ? salesRefPct : null, true,
  );
  const [monthlyRealized, setMonthlyRealized] = useState<Map<string, number>>(new Map());
  const [monthlyLoading, setMonthlyLoading] = useState(true);
  const [stripeToday, setStripeToday] = useState<{ sales: number; cs: number } | null>(null);
  // Dias abertos (após a base Metabase fechada) até hoje, somados pela Stripe.
  const [stripeOpenDays, setStripeOpenDays] = useState<Map<string, { sales: number; cs: number }>>(new Map());
  const [stripeTodayLoading, setStripeTodayLoading] = useState(true);
  const [paymentsTick, setPaymentsTick] = useState(0);
  useEffect(() => {
    const refresh = () => setPaymentsTick((tick) => tick + 1);
    const interval = window.setInterval(refresh, 2 * 60 * 1000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, []);
  const [salesCountByDay, setSalesCountByDay] = useState<Map<string, number>>(new Map());
  const [salesGoals, setSalesGoals] = useState<SalesGoal[]>([]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: metric } = await supabase.from("tactical_metrics").select("id").eq("key", "vendas_dia").maybeSingle();
      if (!metric) return;
      const { data } = await fetchAllPaged<any>(() => supabase
        .from("tactical_goals")
        .select("period_start, period_end, daily_target, derived_from_goal_id, metric_id")
        .eq("metric_id", (metric as any).id)
        .is("team_id", null)
        .is("user_id", null)
        .order("period_end").order("id") as any);
      const rows = (data as any[]) || [];
      const ids = [...new Set(rows.map((g) => g.derived_from_goal_id).filter(Boolean))];
      const { data: sourceGoals } = ids.length
        ? await fetchAllPaged<any>(() => supabase.from("goals").select("id, origem_cliente").in("id", ids).order("id"))
        : { data: [] };
      const origins = new Map((sourceGoals ?? []).map((g: any) => [g.id, g.origem_cliente]));
      if (!cancelled) setSalesGoals(operationalOriginGoals(rows.map((g) => ({ ...g, origem_cliente: origins.get(g.derived_from_goal_id) ?? null })), origin));
    })();
    return () => { cancelled = true; };
  }, [supabase, origin]);

  useEffect(() => {
    if (!allowedAreas.includes(area) && allowedAreas[0]) setArea(allowedAreas[0]);
  }, [allowedAreas, area]);

  const monthStart = useMemo(() => new Date(refMonth.getFullYear(), refMonth.getMonth(), 1), [refMonth]);
  const monthEnd = useMemo(() => new Date(refMonth.getFullYear(), refMonth.getMonth() + 1, 0), [refMonth]);
  const monthStartKey = toBRDateKey(monthStart);
  const monthEndKey = toBRDateKey(monthEnd);
  const todayKey = toBRDateKey(realToday);
  const asOfKey = monthEndKey < todayKey ? monthEndKey : todayKey < monthStartKey ? monthStartKey : todayKey;
  const weeks = useMemo(() => weeksOfMonth(refMonth), [refMonth]);

  useEffect(() => {
    let cancelled = false;
    if (paymentsTick === 0) setStripeTodayLoading(true);
    // Lê o mês inteiro: a semana soma venda a venda (como nas Metas Táticas).
    const openStart = monthStartKey < todayKey ? monthStartKey : todayKey;
    const from = `${openStart}T00:00:00-03:00`;
    const to = `${todayKey}T23:59:59.999-03:00`;
    Promise.all([
      fetchAllPaged<any>(() => supabase
        .from("stripe_conversions")
        .select("stripe_event_id, payment_status, conversion_type, is_reactivation, mrr, mrr_net, delta_mrr, origem_cliente, attribution_source, converted_at")
        .eq("payment_status", "paid")
        .gte("converted_at", from)
        .lte("converted_at", to)
        .order("converted_at").order("id")),
      fetchAllPaged<any>(() => supabase
        .from("stripe_churn_events")
        .select("mrr_lost, canceled_at")
        .gte("canceled_at", from)
        .lte("canceled_at", to)
        .order("canceled_at").order("id")),
      fetchOfficialCsRecoveries(openStart, todayKey).catch(() => [] as CsRecovery[]),
    ]).then(([conversionResult, churnResult, csRecoveries]) => {
      if (cancelled) return;
      const conversions = ((conversionResult.data as any[]) || []).filter(
        (row) => !originFiltered || stripeConversionOrigin(row) === origin,
      );
      const days = new Map<string, { sales: number; cs: number }>();
      const bucket = (ts: string) => {
        const key = toBRDateKey(new Date(ts));
        const existing = days.get(key);
        if (existing) return existing;
        const next = { sales: 0, cs: 0 };
        days.set(key, next);
        return next;
      };
      const counts = new Map<string, number>();
      for (const row of conversions) {
        if (isCountedSale(row)) {
          const k = toBRDateKey(new Date(row.converted_at));
          counts.set(k, (counts.get(k) ?? 0) + 1);
        }
        const type = String(row.conversion_type || "").toLowerCase();
        const b = bucket(row.converted_at);
        const operation = operationalPaidOperation(row);
        if (operation) b.sales += operation.value;
        else if (type === "downgrade") b.cs += Math.abs(Number(row.delta_mrr || 0));
      }
      const csRecs = csRecoveries.filter((r) => !originFiltered || r.origin === origin);
      for (const r of csRecs) {
        const b = days.get(r.day) ?? { sales: 0, cs: 0 };
        b.sales += r.mrr;
        days.set(r.day, b);
      }
      for (const row of ((churnResult.data as any[]) || [])) {
        bucket(row.canceled_at).cs += Math.max(Number(row.mrr_lost || 0), 0);
      }
      const today = days.get(todayKey) ?? { sales: 0, cs: 0 };
      // Cancelamentos da Stripe não trazem origem: no recorte, o dia de CS
      // segue a base cliente a cliente (Metabase).
      setStripeToday({ sales: today.sales, cs: originFiltered ? Number.NaN : today.cs });
      setStripeOpenDays(days);
      setSalesCountByDay(counts);
      const monthSales = openMonthSalesFromStripe(conversions);
      monthSales.recuperados += csRecs.reduce((a, r) => a + r.mrr, 0);
      setOpenMonthSales(monthSales);
      setStripeTodayLoading(false);
    });
    return () => { cancelled = true; };
  }, [supabase, todayKey, monthStartKey, origin, originFiltered, actualSnapshotDate, paymentsTick]);
  const [openMonthSales, setOpenMonthSales] = useState<OpenMonthSales | null>(null);
  const { monthly: originMonthly, loading: originLoading } = useOriginRealized(
    origin,
    refMonth.getFullYear(),
    asOfKey,
  );
  const revisedWeeklyTargets = useMemo(() => {
    try {
      return localStorage.getItem("category-weekly-goals-revised") !== "0";
    } catch {
      return true;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setMonthlyLoading(true);
    supabase
      .from("metabase_monthly_agg")
      .select("category_id, realized_amount")
      .eq("year_month", monthStartKey)
      .eq("scope", "company")
      .is("team_id", null)
      .is("user_id", null)
      .is("campaign_id", null)
      .then(({ data }) => {
        if (cancelled) return;
        const next = new Map<string, number>();
        ((data as Array<{ category_id: string | null; realized_amount: number | null }>) || []).forEach((row) => {
          if (!row.category_id) return;
          next.set(row.category_id, (next.get(row.category_id) ?? 0) + Number(row.realized_amount || 0));
        });
        setMonthlyRealized(next);
        setMonthlyLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [monthStartKey, supabase]);

  useEffect(() => {
    const currentIndex = weeks.findIndex((week) => {
      const start = toBRDateKey(week.start);
      const end = toBRDateKey(week.end);
      return asOfKey >= start && asOfKey <= end;
    });
    const nextIndex = currentIndex >= 0 ? currentIndex : Math.max(0, weeks.length - 1);
    setSelectedWeek(nextIndex);
    const nextDay = asOfKey >= monthStartKey && asOfKey <= monthEndKey ? asOfKey : monthStartKey;
    setSelectedDay(nextDay);
  }, [asOfKey, monthStartKey, monthEndKey, weeks]);

  const model = useMemo(() => {
    const config = NORTH_STAR[area];
    const aggregate = categories.find((category) => category.slug === config.slug);
    if (!aggregate) return null;
    const monthTarget = targets.get(aggregate.id) ?? 0;
    const week = weeks[selectedWeek] ?? weeks[0];
    const lowerIsBetter = isBetterBelow(aggregate.goal_direction);
    const asOf = new Date(`${asOfKey}T00:00:00`);
    const period = buildOperationalPeriodModel({
      slug: config.slug as "mrr_increase" | "mrr_decrease",
      categories,
      series,
      weeks,
      monthStart,
      monthEnd,
      asOf,
      selectedDay,
      monthTarget,
      lowerIsBetter,
      revisedWeeklyTargets,
    });
    const monthKey = monthStartKey.slice(0, 7);
    const isOpenMonth = todayKey >= monthStartKey && todayKey <= monthEndKey;
    const useStripeMonth = isOpenMonth && area === "sales" && !!openMonthSales;
    const canonicalMonthValues = (aggregate.component_category_ids ?? [])
      .map((id) => {
        if (useStripeMonth) {
          const slug = categories.find((c) => c.id === id)?.slug as keyof OpenMonthSales | undefined;
          if (slug && openMonthSales && (OPEN_MONTH_STRIPE_SLUGS as readonly string[]).includes(slug)) return openMonthSales[slug];
        }
        if (!originFiltered) return monthlyRealized.get(id);
        const slug = categories.find((c) => c.id === id)?.slug;
        const metric = slug ? CATEGORY_SLUG_TO_ORIGIN_METRIC[slug] : undefined;
        return metric ? originMonthly.get(`${monthKey}|${metric}`)?.mrr ?? 0 : undefined;
      })
      .filter((value): value is number => value !== undefined);
    const canonicalMonthRealized = canonicalMonthValues.length
      ? canonicalMonthValues.reduce((sum, value) => sum + value, 0)
      : null;

    const dayRealized = resolveOperationalDayRealized({
      selectedDay,
      todayKey,
      snapshotDate: actualSnapshotDate,
      metabaseRealized: period.dayRealized,
      stripeRealized: stripeOpenDays.get(selectedDay)?.[area] ?? 0,
      canUseStripe: !(originFiltered && area === "cs"),
    });
    // Semana = base fechada (Metabase) + dias ainda abertos lidos da Stripe.
    const weekStartKey = week ? toBRDateKey(week.start) : "";
    const weekEndKey = week ? toBRDateKey(week.end) : "";
    const canUseStripeOpen = !(originFiltered && area === "cs");
    let openSum = 0;
    let hasOpen = false;
    let monthOpenSum = 0;
    let hasMonthOpen = false;
    if (canUseStripeOpen) {
      for (const [key, v] of stripeOpenDays) {
        if (key < monthStartKey || key > monthEndKey) continue;
        if (key >= weekStartKey && key <= weekEndKey) {
          openSum += v[area];
          hasOpen = true;
        }
        if (actualSnapshotDate && key <= actualSnapshotDate) continue;
        monthOpenSum += v[area];
        hasMonthOpen = true;
      }
    }
    const baseWeek = period.weeklyRealized[selectedWeek] ?? null;
    // Semana = soma de cada venda paga na Stripe (mesma lógica das Metas Táticas).
    const weekRealized = canUseStripeOpen ? openSum : baseWeek;
    void hasOpen;
    // Mês = base fechada (Metabase) + dias ainda abertos lidos da Stripe.
    const monthRealizedTotal = useStripeMonth
      ? canonicalMonthRealized
      : hasMonthOpen
      ? (canonicalMonthRealized ?? 0) + monthOpenSum
      : canonicalMonthRealized;

    const weekFrom = weekStartKey < monthStartKey ? monthStartKey : weekStartKey;
    const weekTo = weekEndKey > monthEndKey ? monthEndKey : weekEndKey;
    const sales = {
      monthTarget: salesTargetForRange(salesGoals, monthStartKey, monthEndKey),
      monthRealized: salesCountForRange(salesCountByDay, monthStartKey, monthEndKey),
      weekTarget: week ? salesTargetForRange(salesGoals, weekFrom, weekTo) : null,
      weekRealized: week ? salesCountForRange(salesCountByDay, weekFrom, weekTo) : 0,
      dayTarget: salesTargetForRange(salesGoals, selectedDay, selectedDay),
      dayRealized: salesCountForRange(salesCountByDay, selectedDay, selectedDay),
    };
    return {
      sales,
      config,
      aggregate,
      monthTarget,
      monthRealized: monthRealizedTotal,
      week,
      weekTarget: period.weeklyTargets[selectedWeek] ?? 0,
      weekRealized,
      dayTarget: period.dayTarget,
      dayRealized,
      lowerIsBetter,
    };
  }, [area, categories, targets, series, monthlyRealized, monthStart, monthEnd, monthStartKey, monthEndKey, todayKey, asOfKey, weeks, selectedWeek, selectedDay, revisedWeeklyTargets, stripeToday, stripeOpenDays, actualSnapshotDate, originFiltered, originMonthly, salesGoals, salesCountByDay, openMonthSales]);

  const dailyChart = useMemo(() => {
    const config = NORTH_STAR[area];
    const aggregate = categories.find((category) => category.slug === config.slug);
    if (!aggregate) return null;
    const monthTarget = targets.get(aggregate.id) ?? 0;
    const lowerIsBetter = isBetterBelow(aggregate.goal_direction);
    const asOf = new Date(`${asOfKey}T00:00:00`);
    const canUseStripe = !(originFiltered && area === "cs");
    const days: string[] = [];
    for (let d = new Date(monthStart); d <= monthEnd; d.setDate(d.getDate() + 1)) days.push(toBRDateKey(d));
    const mrr = days.map((day) => {
      const p = buildOperationalPeriodModel({
        slug: config.slug as "mrr_increase" | "mrr_decrease",
        categories, series, weeks, monthStart, monthEnd, asOf, selectedDay: day, monthTarget, lowerIsBetter, revisedWeeklyTargets,
      });
      const realized = resolveOperationalDayRealized({
        selectedDay: day, todayKey, snapshotDate: actualSnapshotDate, metabaseRealized: p.dayRealized,
        stripeRealized: stripeOpenDays.get(day)?.[area] ?? 0, canUseStripe,
      });
      return { day, target: p.dayTarget, realized };
    });
    const count = area === "sales"
      ? days.map((day) => ({ day, target: salesTargetForRange(salesGoals, day, day), realized: day > todayKey ? null : salesCountForRange(salesCountByDay, day, day) }))
      : undefined;
    return {
      lowerIsBetter,
      mrrRows: buildDailyChartRows(mrr, lowerIsBetter),
      countRows: count ? buildDailyChartRows(count, false) : undefined,
    };
  }, [area, categories, targets, series, weeks, monthStart, monthEnd, asOfKey, todayKey, revisedWeeklyTargets, stripeOpenDays, actualSnapshotDate, originFiltered, salesGoals, salesCountByDay]);

  if (!allowedAreas.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-muted-foreground">
          Seu nível de acesso não permite visualizar os placares operacionais.
        </CardContent>
      </Card>
    );
  }

  if (loading || monthlyLoading || stripeTodayLoading || originLoading || !model) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Carregando placar...</p>;
  }

  const monthPct = model.monthTarget > 0 && model.monthRealized !== null
    ? (model.monthRealized / model.monthTarget) * 100
    : null;
  const monthBalance = model.monthRealized === null
    ? null
    : model.lowerIsBetter
      ? model.monthTarget - model.monthRealized
      : model.monthRealized - model.monthTarget;
  const monthStatus = model.monthRealized === null || model.monthTarget <= 0
    ? "Sem dados"
    : monthEndKey < todayKey
      ? Math.abs(model.monthRealized - model.monthTarget) <= model.monthTarget * 0.02 ? "Atingido"
        : model.monthRealized > model.monthTarget ? "Acima" : "Abaixo"
      : model.lowerIsBetter
        ? model.monthRealized <= model.monthTarget ? "Sob controle" : "Acima do limite"
        : model.monthRealized >= model.monthTarget ? "Meta atingida" : "Em andamento";
  const maxDay = monthEndKey < todayKey ? monthEndKey : todayKey;

  return (
    <TooltipProvider>
      <div className="mx-auto w-full max-w-3xl">
        <Card className="overflow-hidden rounded-lg">
          <CardHeader className="space-y-4 border-b px-4 pb-3 pt-5 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Metas Operacionais</p>
                <h2 className="font-heading text-xl font-bold capitalize">{format(refMonth, "MMMM 'de' yyyy", { locale: ptBR })}</h2>
              </div>
              {tvArea ? (
                <span className="text-xs text-muted-foreground">Atualiza a cada 5 min</span>
              ) : (
              <div className="flex items-center gap-1">
                <Select value={origin} onValueChange={(v) => setOrigin(v as OriginFilter)}>
                  <SelectTrigger className="h-9 w-[140px]" aria-label="Origem"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ORIGIN_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.value === "all" ? "Todos" : o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {role === "admin" && <TvLinksDialog />}
                <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Mês anterior" onClick={() => setRefMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Próximo mês" disabled={monthEndKey >= todayKey} onClick={() => setRefMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              )}
            </div>
            {allowedAreas.length > 1 && (
              <div className="flex gap-5" role="tablist" aria-label="Placar por time">
                {allowedAreas.map((item) => (
                  <Button key={item} variant="ghost" size="sm" onClick={() => setArea(item)} className={cn("h-9 rounded-none border-b-2 px-1", area === item ? "border-accent text-foreground" : "border-transparent text-muted-foreground")}>
                    {item === "sales" ? "Sales" : "CS"}
                  </Button>
                ))}
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-8 p-4 sm:p-6">
            <section>
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className={cn("h-9 w-2 rounded-sm", area === "sales" ? "bg-accent" : "bg-primary")} />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">{model.config.team}</p>
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-heading text-lg font-bold">{model.config.label}</h3>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Como o ${model.config.label} é calculado`}><Info className="h-3.5 w-3.5" /></Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-64">{model.config.help}</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>
                <span className={cn("rounded-sm px-2 py-1 text-xs font-semibold", monthStatus === "Acima do limite" || (monthStatus === "Acima" && model.lowerIsBetter) || (monthStatus === "Abaixo" && !model.lowerIsBetter) ? "bg-destructive/10 text-destructive" : monthStatus === "Em andamento" ? "bg-warning/10 text-warning" : "bg-success/10 text-success")}>
                  {monthStatus}
                </span>
              </div>

              <div className="ml-4 space-y-7 border-l-2 border-muted pl-5 sm:pl-7">
                <div className="relative">
                  <span className={cn("absolute -left-[27px] top-7 h-3 w-3 rounded-full border-2 bg-card sm:-left-[35px]", area === "sales" ? "border-accent" : "border-primary")} />
                  <p className="mb-3 text-xs font-semibold uppercase text-muted-foreground">Mês</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Meta</p>
                      <p className="font-heading text-xl font-bold sm:text-2xl">{model.monthTarget > 0 ? formatMoney(model.monthTarget) : "Não cadastrada"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Realizado</p>
                      <p className="font-heading text-xl font-bold sm:text-2xl">{formatMoney(model.monthRealized)}</p>
                    </div>
                  </div>
                   <Progress value={clampProgress(model.monthRealized, model.monthTarget)} className="mt-4 h-2 [&>div]:bg-warning" />
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{monthPct === null ? "Sem percentual" : `${monthPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% do ${model.lowerIsBetter ? "limite" : "objetivo"}`}</span>
                    <span>{monthBalance === null ? "Saldo indisponível" : `${model.lowerIsBetter ? "Margem" : "Saldo"}: ${formatMoney(Math.abs(monthBalance))}`}</span>
                  </div>
                  {area === "sales" && (
                    <div className="mt-3 flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">Vendas (qtd)</span>
                      <span>Meta <b>{model.sales.monthTarget === null ? "—" : model.sales.monthTarget.toLocaleString("pt-BR")}</b> · Realizado <b>{model.sales.monthRealized.toLocaleString("pt-BR")}</b>{model.sales.monthTarget ? ` (${((model.sales.monthRealized / model.sales.monthTarget) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)` : ""}</span>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <span className="absolute -left-[26px] top-6 h-2 w-2 rounded-full bg-muted-foreground/40 sm:-left-[34px]" />
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase text-muted-foreground">Semana</p>
                      <p className="text-sm font-medium">{model.week?.rangeLabel ?? "—"}</p>
                    </div>
                    <Select value={String(selectedWeek)} onValueChange={(value) => setSelectedWeek(Number(value))}>
                      <SelectTrigger className="h-9 w-full sm:w-44"><SelectValue /></SelectTrigger>
                      <SelectContent>{weeks.map((week, index) => <SelectItem key={week.index} value={String(index)}>{week.label} · {week.rangeLabel}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div><p className="text-[10px] uppercase text-muted-foreground">Meta</p><p className="font-heading font-bold">{formatMoney(model.weekTarget)}</p>{area === "sales" && <p className="text-xs text-muted-foreground">{model.sales.weekTarget === null ? "—" : model.sales.weekTarget.toLocaleString("pt-BR")} vendas</p>}</div>
                    <div className="text-right"><p className="text-[10px] uppercase text-muted-foreground">Realizado</p><p className="font-heading font-bold">{formatMoney(model.weekRealized)}</p>{area === "sales" && <p className="text-xs text-muted-foreground">{model.sales.weekRealized} vendas</p>}</div>
                  </div>
                   <Progress value={clampProgress(model.weekRealized, model.weekTarget)} className="mt-3 h-1.5 [&>div]:bg-warning" />
                </div>

                <div className="rounded-md bg-muted/55 p-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" />
                      <Input type="date" value={selectedDay} min={monthStartKey} max={maxDay} onChange={(event) => setSelectedDay(event.target.value)} className="h-9 w-40 bg-card" />
                    </div>
                    <div className="grid grid-cols-2 gap-5 text-right">
                      <div><p className="text-[10px] uppercase text-muted-foreground">Meta do dia</p><p className="text-sm font-bold">{formatMoney(model.dayTarget)}</p>{area === "sales" && <p className="text-[11px] text-muted-foreground">{model.sales.dayTarget === null ? "—" : model.sales.dayTarget.toLocaleString("pt-BR")} vendas</p>}</div>
                       <div><p className="text-[10px] uppercase text-muted-foreground">Realizado</p><p className="text-sm font-bold">{formatMoney(model.dayRealized)}</p>{area === "sales" && <p className="text-[11px] text-muted-foreground">{model.sales.dayRealized} vendas</p>}{selectedDay === todayKey && <p className="text-[10px] text-muted-foreground">{area === "sales" ? "Stripe + Vindi · hoje" : "Stripe · hoje"}</p>}</div>
                    </div>
                  </div>
                </div>
              </div>
              {area === "sales" && (salesRefPct || canEditSalesRef) && (
                <SalesReferenceEditor
                  pct={salesRefPct}
                  editable={canEditSalesRef}
                  monthKey={refMonthKey}
                  onSaved={() => setRefReloadKey((k) => k + 1)}
                />
              )}
            </section>
          </CardContent>
        </Card>
      </div>
      {!tvArea && dailyChart && <div className="mt-6"><OperationalDailyChart title={area === "sales" ? "Sales · New MRR" : "CS · Churn MRR"} mrrRows={dailyChart.mrrRows} countRows={dailyChart.countRows} lowerIsBetter={dailyChart.lowerIsBetter} /></div>}
      {!tvArea && <OperationalMonthReport area={area} monthStartKey={monthStartKey} monthEndKey={monthEndKey} officialTotal={model.monthRealized} origin={origin} />}
    </TooltipProvider>
  );
}
function SalesReferenceEditor({ pct, editable, monthKey, onSaved }: { pct: number | null; editable: boolean; monthKey: string; onSaved: () => void }) {
  const { user } = useAuth();
  const [value, setValue] = useState(pct ? String(pct).replace(".", ",") : "");
  const [saving, setSaving] = useState(false);
  useEffect(() => setValue(pct ? String(pct).replace(".", ",") : ""), [pct]);

  const save = async (next: number | null) => {
    setSaving(true);
    const table = (supabase as any).from("operational_goal_overrides");
    const { error } = next === null
      ? await table.delete().eq("area", "sales").eq("year_month", monthKey)
      : await table.upsert({ area: "sales", year_month: monthKey, growth_pct: next, updated_by: user?.id }, { onConflict: "area,year_month" });
    setSaving(false);
    if (error) return toast.error("Não foi possível salvar a meta de referência");
    toast.success(next === null ? "Voltou para a meta cadastrada" : "Meta de referência atualizada");
    onSaved();
  };

  const label = pct ? `Meta de referência: ${pct.toLocaleString("pt-BR")}% a.m.` : "Meta cadastrada (padrão)";
  if (!editable) return <p className="mt-5 text-xs text-muted-foreground">{label}</p>;

  const parsed = Number(value.replace(",", "."));
  const valid = isFinite(parsed) && parsed > 0 && parsed <= 100;
  return (
    <div className="mt-6 flex flex-col gap-2 rounded-md border border-dashed p-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex items-center gap-2">
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ex.: 5" inputMode="decimal" className="h-8 w-20 text-right" aria-label="Crescimento % ao mês" />
        <span className="text-xs text-muted-foreground">% a.m.</span>
        <Button size="sm" className="h-8" disabled={!valid || saving} onClick={() => save(parsed)}>Aplicar</Button>
        {pct !== null && <Button size="sm" variant="ghost" className="h-8" disabled={saving} onClick={() => save(null)}>Usar padrão</Button>}
      </div>
    </div>
  );
}
