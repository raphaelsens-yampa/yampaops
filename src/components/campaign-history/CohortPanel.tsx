import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ActivationDateCell } from "./ActivationDateCell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileSpreadsheet, History, RefreshCw, RotateCcw, Search, Trash2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CollapseToggle } from "@/components/goals/tactical/CollapseToggle";
import { CohortListDialog } from "./CohortListDialog";
import { ChurnHistoryDialog } from "./ChurnHistoryDialog";
import { CohortRetentionChart } from "./CohortRetentionChart";
import { PaybackEvolutionChart } from "./PaybackEvolutionChart";
import {
  buildCurve,
  buildMonthlyMrrMap,
  cohortRowsToMatrix,
  computeLifetimeRevenue,
  formatBRL,
  formatDateBR,
  paybackMonth,
  summarize,


  CHURN_SOURCE_LABEL,
  SOURCE_LABEL,
  STATUS_LABEL,
  type CohortContact,
  type CohortMrrOverride,
  type CohortResult,
  type CohortRow,
  type MonthlyMrrRow,
} from "@/lib/campaignCohort";

import { campaignLabel, type HistoryCampaign } from "@/lib/campaignHistory";
import { fetchAllPaged } from "@/lib/supabasePaged";
import { cohortPhoneMap } from "@/lib/cohortPhones";

const STATUS_BADGE: Record<string, string> = {
  active: "bg-success text-success-foreground",
  trial: "bg-warning text-warning-foreground",
  canceled: "bg-destructive text-destructive-foreground",
  never: "bg-secondary text-secondary-foreground",
  unknown: "bg-secondary text-secondary-foreground",
};

interface Props {
  campaigns: HistoryCampaign[];
  campaign: HistoryCampaign | null;
  onChangeCampaign: (id: string) => void;
}

export function CohortPanel({ campaigns, campaign, onChangeCampaign }: Props) {
  const { toast } = useToast();
  const [listOpen, setListOpen] = useState(false);
  const [churnOpen, setChurnOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [liveGateway, setLiveGateway] = useState<"stripe" | "vindi" | null>(null);
  const [liveProgress, setLiveProgress] = useState<{ done: number; total: number } | null>(null);
  const liveCancelRef = useRef(false);
  const stripeFilling = liveGateway === "stripe";
  const vindiFilling = liveGateway === "vindi";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tableOpen, setTableOpen] = useState(true);

  const campaignId = campaign?.id ?? "";
  const qcActivation = useQueryClient();

  const contactsQ = useQuery({
    queryKey: ["cohort-contacts", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_cohort_contacts")
        .select("id, campaign_id, email, email_norm, name, offer, activated_at, phone")
        .eq("campaign_id", campaignId)
        .order("email_norm");
      if (error) throw error;
      return (data ?? []) as unknown as CohortContact[];
    },
  });

  const resultsQ = useQuery({
    queryKey: ["cohort-results", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_cohort_results")
        .select("*")
        .eq("campaign_id", campaignId);
      if (error) throw error;
      const map = new Map<string, CohortResult>();
      for (const r of (data ?? []) as unknown as CohortResult[]) map.set(r.contact_id, r);
      return map;
    },
  });

  const phonesQ = useQuery({
    queryKey: ["cohort-phones", campaignId, contactsQ.data?.map((c) => c.email_norm)],
    enabled: !!contactsQ.data?.length,
    queryFn: async () => {
      const emails = [...new Set((contactsQ.data ?? []).flatMap((c) => [c.email_norm, c.email]))];
      // Telefone já salvo pela consulta em tempo real na Stripe ou na Vindi.
      const own: { email: string | null; phone: string | null }[] = (contactsQ.data ?? [])
        .filter((c) => c.phone)
        .map((c) => ({ email: c.email_norm, phone: c.phone ?? null }));
      const crm: { email: string | null; phone: string | null }[] = [];
      const chat: { email: string | null; phone: string | null }[] = [];
      const sales: { email: string | null; phone: string | null }[] = [];
      const preChurn: { email: string | null; phone: string | null }[] = [];
      const churned: { email: string | null; phone: string | null }[] = [];
      for (let i = 0; i < emails.length; i += 100) {
        const batch = emails.slice(i, i + 100);
        const [contacts, chatwoot, campaigns, preChurnRes, churnRes] = await Promise.all([
          fetchAllPaged(() => supabase.from("contacts").select("id, email, phone").in("email", batch).order("updated_at", { ascending: false }).order("id")),
          fetchAllPaged(() => supabase.from("chatwoot_contacts").select("id, email, phone_e164").in("email", batch).order("updated_at", { ascending: false }).order("id")),
          fetchAllPaged(() => supabase.from("sales_campaign_contacts").select("id, email_norm, phone").in("email_norm", batch).order("updated_at", { ascending: false }).order("id")),
          fetchAllPaged(() => supabase.from("metas_pre_churn").select("id, email_norm, phone").in("email_norm", batch).order("data_ref", { ascending: false }).order("id")),
          fetchAllPaged(() => supabase.from("metas_churn_daily").select("id, email, cell_phone").in("email", batch).order("data_ref_analise", { ascending: false }).order("id")),
        ]);
        for (const result of [contacts, chatwoot, campaigns, preChurnRes, churnRes]) {
          if (result.error) throw new Error(result.error);
        }
        crm.push(...contacts.data);
        chat.push(...chatwoot.data.map((c) => ({ email: c.email, phone: c.phone_e164 })));
        sales.push(...campaigns.data.map((c) => ({ email: c.email_norm, phone: c.phone })));
        preChurn.push(...preChurnRes.data.map((c) => ({ email: c.email_norm, phone: c.phone })));
        churned.push(...churnRes.data.map((c) => ({ email: c.email, phone: c.cell_phone })));
      }
      // Ordem de confiança: gateway ao vivo > CRM > Chatwoot > campanhas de venda > pré-churn > churn (Metabase).
      return cohortPhoneMap([own, crm, chat, sales, preChurn, churned]);
    },
  });

  const curveQ = useQuery({
    queryKey: ["cohort-curve", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("campaign_cohort_curve", { p_campaign_id: campaignId });
      if (error) throw error;
      return buildCurve((data ?? []) as { month_offset: number; active_count: number; mrr_total: number }[]);
    },
  });

  const monthlyMrrQ = useQuery({
    queryKey: ["cohort-monthly-mrr", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("campaign_cohort_mrr_by_month", {
        p_campaign_id: campaignId,
      });
      if (error) throw error;
      return buildMonthlyMrrMap((data ?? []) as MonthlyMrrRow[]);
    },
  });

  const overridesQ = useQuery({
    queryKey: ["cohort-mrr-overrides", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_cohort_mrr_overrides")
        .select("id, campaign_id, contact_id, mrr, note")
        .eq("campaign_id", campaignId);
      if (error) throw error;
      const map = new Map<string, CohortMrrOverride>();
      for (const o of (data ?? []) as unknown as CohortMrrOverride[]) map.set(o.contact_id, o);
      return map;
    },
  });


  const rows: CohortRow[] = useMemo(() => {
    const results = resultsQ.data ?? new Map<string, CohortResult>();
    const overrides = overridesQ.data ?? new Map<string, CohortMrrOverride>();
    return (contactsQ.data ?? []).map((c) => {
      const res = results.get(c.id) ?? null;
      const ov = overrides.get(c.id) ?? null;
      const overrideMrr = ov ? Number(ov.mrr) : null;
      return {
        ...c,
        phone: phonesQ.data?.get(c.email_norm) ?? null,
        // Rótulo igual ao do filtro: nome da campanha + mês/ano de referência.
        campaign_name: campaign ? campaignLabel(campaign) : null,
        result: res ? { ...res, mrr: overrideMrr ?? res.mrr } : res,
        mrr_override: overrideMrr,
        mrr_override_note: ov?.note ?? null,
        mrr_original: res?.mrr ?? null,
      };
    });
  }, [contactsQ.data, resultsQ.data, overridesQ.data, phonesQ.data, campaign]);

  const [editing, setEditing] = useState<{ id: string; email: string; value: string; note: string } | null>(null);
  const [savingOverride, setSavingOverride] = useState(false);

  const saveOverride = async () => {
    if (!editing || !campaignId) return;
    const parsed = Number(editing.value.replace(/\./g, "").replace(",", "."));
    if (!isFinite(parsed) || parsed < 0) {
      toast({ title: "Valor inválido", description: "Informe um MRR numérico maior ou igual a zero.", variant: "destructive" });
      return;
    }
    setSavingOverride(true);
    const { error } = await supabase
      .from("campaign_cohort_mrr_overrides")
      .upsert(
        {
          campaign_id: campaignId,
          contact_id: editing.id,
          mrr: parsed,
          note: editing.note.trim() || null,
        } as any,
        { onConflict: "contact_id" },
      );
    setSavingOverride(false);
    if (error) {
      toast({ title: "Erro ao salvar ajuste", description: error.message, variant: "destructive" });
      return;
    }
    setEditing(null);
    await Promise.all([overridesQ.refetch(), curveQ.refetch()]);
    toast({ title: "MRR ajustado", description: "O ajuste é preservado nos próximos recálculos." });
  };

  const clearOverride = async (contactId: string) => {
    const { error } = await supabase.from("campaign_cohort_mrr_overrides").delete().eq("contact_id", contactId);
    if (error) {
      toast({ title: "Erro ao limpar ajuste", description: error.message, variant: "destructive" });
      return;
    }
    await Promise.all([overridesQ.refetch(), curveQ.refetch()]);
  };

  const summary = useMemo(() => summarize(rows), [rows]);

  const lifetime = useMemo(
    () => computeLifetimeRevenue(rows, monthlyMrrQ.data),
    [rows, monthlyMrrQ.data],
  );


  const campaignValuesQ = useQuery({
    queryKey: ["cohort-campaign-values", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const [{ data: metrics, error: metricsError }, { data: values, error: valuesError }] = await Promise.all([
        supabase
          .from("campaign_history_metrics")
          .select("id, slug")
          .in("slug", ["cac", "cac_liquido", "investimento", "investimento_liquido", "ltv_cac", "tempo_roi"]),
        supabase
          .from("campaign_history_values")
          .select("metric_id, actual_value, target_value")
          .eq("campaign_id", campaignId),
      ]);
      if (metricsError) throw metricsError;
      if (valuesError) throw valuesError;

      const slugByMetricId = new Map((metrics ?? []).map((metric) => [metric.id, metric.slug]));
      const map = new Map<string, number>();
      const targetMap = new Map<string, number>();
      for (const row of values ?? []) {
        const slug = slugByMetricId.get(row.metric_id);
        if (!slug) continue;
        const value = (row as any).actual_value;
        const target = (row as any).target_value;
        if (value != null && isFinite(Number(value))) map.set(slug, Number(value));
        if (target != null && isFinite(Number(target))) targetMap.set(slug, Number(target));
      }
      return { actual: map, target: targetMap };
    },
  });

  // Regra canônica: CAC Líquido quando existir e for > 0; caso contrário, CAC geral.
  const cacLiquido = campaignValuesQ.data?.actual.get("cac_liquido") ?? null;
  const cacGeral = campaignValuesQ.data?.actual.get("cac") ?? null;
  const cacSource: "liquido" | "geral" | null =
    cacLiquido != null && cacLiquido > 0 ? "liquido" : cacGeral != null && cacGeral > 0 ? "geral" : null;
  const cacReal = cacSource === "liquido" ? cacLiquido : cacSource === "geral" ? cacGeral : null;
  // Investimento líquido quando existir e for > 0; caso contrário, investimento geral.
  const investimentoLiquido = campaignValuesQ.data?.actual.get("investimento_liquido") ?? null;
  const investimentoGeral = campaignValuesQ.data?.actual.get("investimento") ?? null;
  const investimentoReal =
    investimentoLiquido != null && investimentoLiquido > 0
      ? investimentoLiquido
      : investimentoGeral != null && investimentoGeral > 0
        ? investimentoGeral
        : null;
  // Projetados no cadastro: realizado (actual) primeiro, com fallback para meta (target).
  const ltvCacProjetado =
    campaignValuesQ.data?.actual.get("ltv_cac") ?? campaignValuesQ.data?.target.get("ltv_cac") ?? null;
  const tempoRoiProjetado =
    campaignValuesQ.data?.target.get("tempo_roi") ?? campaignValuesQ.data?.actual.get("tempo_roi") ?? null;
  const payback = useMemo(
    () => paybackMonth(lifetime.monthly, investimentoReal),
    [lifetime.monthly, investimentoReal],
  );




  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const status = r.result?.status ?? "never";
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.email_norm.includes(q) ||
        (r.name ?? "").toLowerCase().includes(q) ||
        (r.result?.plan_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  const refreshCohort = async () => {
    if (!campaignId) return;
    setRefreshing(true);
    try {
      const { data, error } = await (supabase as any).rpc("campaign_cohort_refresh", { p_campaign_id: campaignId });
      if (error) throw error;
      await Promise.all([resultsQ.refetch(), curveQ.refetch()]);
      const snap = (data as any)?.snapshot_date;
      toast({
        title: "Cohort recalculado",
        description: `${(data as any)?.computed ?? 0} contato(s) cruzados${snap ? ` · snapshot ${formatDateBR(snap)}` : ""}.`,
      });
    } catch (e) {
      toast({ title: "Erro ao recalcular cohort", description: String((e as Error)?.message ?? e), variant: "destructive" });
    } finally {
      setRefreshing(false);
    }
  };

  const fillFromGateway = async (gateway: "stripe" | "vindi", mode: "missing" | "all" = "missing") => {
    if (!campaignId || liveGateway) return;
    const gatewayLabel = gateway === "stripe" ? "Stripe" : "Vindi";
    setLiveGateway(gateway);
    setLiveProgress(null);
    liveCancelRef.current = false;
    try {
      let offset = 0;
      let total = 0;
      let matched = 0;
      let safety = 0;
      const allErrors: string[] = [];
      while (safety++ < 500) {
        if (liveCancelRef.current) break;
        const { data, error } = await supabase.functions.invoke(`cohort-${gateway}-live`, {
          body: { campaign_id: campaignId, mode, offset, batch_size: 40, time_budget_ms: 60000 },
        });
        if (error) throw error;
        const d = (data ?? {}) as any;
        total = Number(d.total ?? 0);
        matched += Number(d.matched ?? 0);
        if (Array.isArray(d.errors)) allErrors.push(...d.errors);
        const done = d.done || d.next_offset == null;
        offset = Number(d.next_offset ?? total);
        setLiveProgress({ done: Math.min(offset, total), total });
        if (done) break;
        if (!Number(d.processed ?? 0)) break;
      }
      await Promise.all([resultsQ.refetch(), curveQ.refetch(), contactsQ.refetch()]);
      toast({
        title: liveCancelRef.current ? "Consulta interrompida" : `Consulta na ${gatewayLabel} concluída`,
        description: `${matched} de ${total} e-mail(s) identificados na ${gatewayLabel}.${allErrors.length ? ` ${allErrors.length} erro(s).` : ""}`,
      });
    } catch (e) {
      toast({ title: `Erro na consulta ${gatewayLabel}`, description: String((e as Error)?.message ?? e), variant: "destructive" });
    } finally {
      setLiveGateway(null);
      setLiveProgress(null);
      liveCancelRef.current = false;
    }
  };

  const removeContact = async (id: string, email: string) => {
    if (!confirm(`Remover ${email} da lista da campanha?`)) return;
    const { error } = await supabase.from("campaign_cohort_contacts").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao remover", description: error.message, variant: "destructive" });
      return;
    }
    contactsQ.refetch();
    resultsQ.refetch();
  };

  const clearList = async () => {
    if (!campaignId) return;
    if (!confirm("Remover TODOS os e-mails da lista desta campanha?")) return;
    const { error } = await supabase.from("campaign_cohort_contacts").delete().eq("campaign_id", campaignId);
    if (error) {
      toast({ title: "Erro ao limpar lista", description: error.message, variant: "destructive" });
      return;
    }
    contactsQ.refetch();
    resultsQ.refetch();
    curveQ.refetch();
  };

  const baseName = `cohort-${campaign?.name ?? "campanha"}`.replace(/[^\w-]+/g, "-").toLowerCase();

  const exportCsv = () => {
    const matrix = cohortRowsToMatrix(filtered, monthlyMrrQ.data);
    const csv = matrix.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${baseName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.aoa_to_sheet(cohortRowsToMatrix(filtered, monthlyMrrQ.data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cohort");
    XLSX.writeFile(wb, `${baseName}.xlsx`);
  };

  const ltvCacReal =
    lifetime.ltvReal != null && cacReal != null && cacReal > 0 ? lifetime.ltvReal / cacReal : null;

  const topCards = [
    { label: "Total da lista", value: summary.total.toLocaleString("pt-BR") },
    { label: "Ativos", value: summary.active.toLocaleString("pt-BR") },
    { label: "Cancelados", value: summary.canceled.toLocaleString("pt-BR") },
    {
      label: "% de retenção",
      value: summary.retentionPct == null ? "—" : `${summary.retentionPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`,
    },
    { label: "MRR ativo hoje", value: formatBRL(summary.mrrActive) },
  ];

  const arpaReal = lifetime.arpa;


  const bottomCards = [
    { label: "Receita Acumulada", value: formatBRL(lifetime.revenueAccumulated) },
    { label: "LTV Real", value: lifetime.ltvReal == null ? "—" : formatBRL(lifetime.ltvReal) },
    {
      label: "LTV/CAC Real",
      value: ltvCacReal == null ? "—" : `${ltvCacReal.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}x`,
      sub:
        ltvCacProjetado == null
          ? "Sem LTV/CAC projetado"
          : `Projetado ${ltvCacProjetado.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}x`,
    },
    {
      label: "ROI Real (payback)",
      value:
        investimentoReal == null || investimentoReal <= 0
          ? "—"
          : payback
            ? `M${payback.offset} · ${payback.months} ${payback.months === 1 ? "mês" : "meses"}`
            : "Não se pagou ainda",
      sub:
        investimentoReal == null
          ? "Sem Investimento Líquido cadastrado"
          : `Investimento Líquido: ${formatBRL(investimentoReal)}${tempoRoiProjetado == null ? "" : ` · Previsto: ${tempoRoiProjetado.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${tempoRoiProjetado === 1 ? "mês" : "meses"}`}`,
    },
    {
      label: "ARPA",
      value: arpaReal == null ? "—" : formatBRL(arpaReal),
      sub: `M0 ${formatBRL(lifetime.m0Revenue)} ÷ ${lifetime.subscribers.toLocaleString("pt-BR")} vendas`,
    },

  ];



  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1">
          <Label className="text-xs">Campanha</Label>
          <Select value={campaignId} onValueChange={onChangeCampaign}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              {campaigns.map((c) => <SelectItem key={c.id} value={c.id}>{campaignLabel(c)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" size="sm" onClick={() => setListOpen(true)} disabled={!campaign}>
          <Users className="h-4 w-4 mr-1" />Lista de clientes
        </Button>
        <Button size="sm" onClick={refreshCohort} disabled={!campaign || refreshing || !!liveGateway || !rows.length}>
          <RefreshCw className={`h-4 w-4 mr-1 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Recalculando…" : "Recalcular cohort"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fillFromGateway("stripe", "missing")}
          disabled={!campaign || !!liveGateway || refreshing || !rows.length}
          title="Consulta a API da Stripe em tempo real apenas para os contatos não identificados; quando existe, o telefone da conta de cobrança também é salvo"
        >
          <Search className={`h-4 w-4 mr-1 ${stripeFilling ? "animate-pulse" : ""}`} />
          {stripeFilling
            ? `Consultando Stripe${liveProgress ? ` (${liveProgress.done}/${liveProgress.total})` : "…"}`
            : "Consultar Stripe (ao vivo)"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fillFromGateway("vindi", "missing")}
          disabled={!campaign || !!liveGateway || refreshing || !rows.length}
          title="Consulta a API da Vindi em tempo real apenas para os contatos não identificados, sem sobrescrever o Metabase"
        >
          <Search className={`h-4 w-4 mr-1 ${vindiFilling ? "animate-pulse" : ""}`} />
          {vindiFilling
            ? `Consultando Vindi${liveProgress ? ` (${liveProgress.done}/${liveProgress.total})` : "…"}`
            : "Consultar Vindi (ao vivo)"}
        </Button>
        {liveGateway ? (
          <Button variant="ghost" size="sm" onClick={() => { liveCancelRef.current = true; }}>
            Cancelar
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fillFromGateway("stripe", "all")}
              disabled={!campaign || refreshing || !rows.length}
              title="Reconsulta na Stripe todos os e-mails da lista, exceto os resultados oficiais do Metabase"
            >
              Reconsultar Stripe
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fillFromGateway("vindi", "all")}
              disabled={!campaign || refreshing || !rows.length}
              title="Reconsulta na Vindi todos os e-mails da lista, exceto os resultados oficiais do Metabase"
            >
              Reconsultar Vindi
            </Button>
          </>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setChurnOpen(true)}
          title="Base histórica de cancelamentos usada para datar o churn no cohort"
        >
          <History className="h-4 w-4 mr-1" />Base de churn
        </Button>
      </div>

      {!campaign ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Selecione uma campanha para medir o cohort.</CardContent></Card>
      ) : !rows.length ? (
        <Card>
          <CardContent className="space-y-2 p-6 text-sm text-muted-foreground">
            <p>Nenhum e-mail importado para esta campanha ainda.</p>
            <p>Use <strong>Lista de clientes</strong> para importar uma planilha ou colar os e-mails de ativação e depois recalcule o cohort.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              Último cálculo: {summary.computedAt ? new Date(summary.computedAt).toLocaleString("pt-BR") : "nunca"}
            </span>
            <span>·</span>
            <span>Snapshot Metabase: {formatDateBR(summary.snapshotDate)}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {topCards.map((c) => (
              <Card key={c.label}>
                <CardContent className="p-4">
                  <p className="truncate text-xs text-muted-foreground">{c.label}</p>
                  <p className="text-xl font-bold tabular-nums">{c.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {bottomCards.map((c) => (
              <Card key={c.label} className="min-w-0">
                <CardContent className="p-4">
                  <p className="truncate text-xs text-muted-foreground">{c.label}</p>
                  <p className={`truncate font-bold tabular-nums ${"smallValue" in c && c.smallValue ? "text-sm" : "text-xl"}`}>{c.value}</p>
                  {"sub" in c && c.sub ? (
                    <p className="truncate text-[11px] text-muted-foreground">{c.sub}</p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>


          <CohortRetentionChart curve={curveQ.data ?? []} rows={rows} monthlyMrr={monthlyMrrQ.data} />

          <PaybackEvolutionChart
            monthly={lifetime.monthly}
            investment={investimentoReal}
            activeMrr={summary.mrrActive}
          />

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <CardTitle className="text-base">Clientes da campanha ({filtered.length})</CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={exportCsv} disabled={phonesQ.isFetching || phonesQ.isError}><Download className="h-4 w-4 mr-1" />CSV</Button>
                <Button variant="outline" size="sm" onClick={exportXlsx} disabled={phonesQ.isFetching || phonesQ.isError}><FileSpreadsheet className="h-4 w-4 mr-1" />XLSX</Button>
                <Button variant="ghost" size="sm" onClick={clearList}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                <CollapseToggle open={tableOpen} onToggle={() => setTableOpen((o) => !o)} />
              </div>
            </CardHeader>
            {tableOpen && (
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-[200px] flex-1">
                    <Label className="text-xs">Buscar</Label>
                    <Input className="h-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="E-mail, nome ou plano" />
                  </div>
                  <div className="w-[180px]">
                    <Label className="text-xs">Status</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {Object.keys(STATUS_LABEL).map((s) => (
                          <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-xs text-muted-foreground">
                        <th className="px-2 py-2 text-left">E-mail</th>
                        <th className="px-2 py-2 text-left">Nome</th>
                        <th className="px-2 py-2 text-left">Telefone</th>
                        <th className="px-2 py-2 text-left">Campanha</th>
                        <th className="px-2 py-2 text-left">Plano</th>
                        <th className="px-2 py-2 text-right">MRR</th>
                        <th className="px-2 py-2 text-left">Status</th>
                        <th className="px-2 py-2 text-left">Ativação</th>
                        <th className="px-2 py-2 text-left">Cancelamento</th>
                        <th className="px-2 py-2 text-left">Origem</th>
                        <th className="px-2 py-2 text-left">Fonte</th>
                        <th className="px-2 py-2 text-left">Fonte churn</th>
                        <th className="px-2 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((r) => {
                        const res = r.result;
                        const status = res?.status ?? "never";
                        return (
                          <tr key={r.id} className="border-b last:border-0">
                            <td className="px-2 py-2">{r.email_norm}</td>
                            <td className="px-2 py-2">{r.name ?? "—"}</td>
                            <td className="px-2 py-2 whitespace-nowrap tabular-nums">{phonesQ.isPending ? "…" : phonesQ.isError ? "Indisponível" : r.phone ?? "—"}</td>
                            <td className="px-2 py-2 min-w-[160px]">{r.campaign_name ?? "—"}</td>
                            <td className="px-2 py-2">{res?.plan_name ?? res?.offer_name ?? r.offer ?? "—"}</td>
                            <td className="px-2 py-2 text-right tabular-nums">
                              {editing?.id === r.id ? (
                                <div className="flex flex-col items-end gap-1">
                                  <Input
                                    className="h-8 w-28 text-right"
                                    autoFocus
                                    value={editing.value}
                                    onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") saveOverride();
                                      if (e.key === "Escape") setEditing(null);
                                    }}
                                  />
                                  <Input
                                    className="h-8 w-40 text-xs"
                                    placeholder="Observação (opcional)"
                                    value={editing.note}
                                    onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                                  />
                                  <div className="flex gap-1">
                                    <Button size="sm" className="h-7 px-2" onClick={saveOverride} disabled={savingOverride}>
                                      Salvar
                                    </Button>
                                    <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setEditing(null)}>
                                      Cancelar
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    className="rounded px-1 hover:bg-muted"
                                    title="Ajustar MRR manualmente"
                                    onClick={() =>
                                      setEditing({
                                        id: r.id,
                                        email: r.email_norm,
                                        value: String(res?.mrr ?? 0).replace(".", ","),
                                        note: r.mrr_override_note ?? "",
                                      })
                                    }
                                  >
                                    {formatBRL(res?.mrr)}
                                  </button>
                                  {r.mrr_override != null && (
                                    <>
                                      <Badge
                                        variant="outline"
                                        className="text-[10px]"
                                        title={`Original ${formatBRL(r.mrr_original)}${r.mrr_override_note ? ` · ${r.mrr_override_note}` : ""}`}
                                      >
                                        ajustado
                                      </Badge>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6"
                                        title="Remover ajuste manual"
                                        onClick={() => clearOverride(r.id)}
                                      >
                                        <RotateCcw className="h-3 w-3" />
                                      </Button>
                                    </>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-2 py-2">
                              <Badge className={`text-xs ${STATUS_BADGE[status] ?? ""}`}>{STATUS_LABEL[status] ?? status}</Badge>
                            </td>
                            <td className="px-2 py-2">
                              <ActivationDateCell
                                contactId={r.id}
                                activatedAt={r.activated_at}
                                fallback={res?.started_at}
                                onSaved={() => {
                                  contactsQ.refetch();
                                  qcActivation.invalidateQueries({ queryKey: ["cohort-curve", campaignId] });
                                  qcActivation.invalidateQueries({ queryKey: ["cohort-monthly-mrr", campaignId] });
                                }}
                              />
                            </td>
                            <td className="px-2 py-2">{formatDateBR(res?.canceled_at)}</td>
                            <td className="px-2 py-2">{res?.origem_cliente ?? "—"}</td>
                            <td className="px-2 py-2 text-xs text-muted-foreground">
                              {res?.source ? SOURCE_LABEL[res.source] ?? res.source : "—"}
                            </td>
                            <td className="px-2 py-2 text-xs text-muted-foreground">
                              {res?.churn_source ? CHURN_SOURCE_LABEL[res.churn_source] ?? res.churn_source : "—"}
                            </td>
                            <td className="px-2 py-2 text-right">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeContact(r.id, r.email_norm)}>
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                      {!filtered.length && (
                        <tr><td colSpan={13} className="px-2 py-6 text-center text-sm text-muted-foreground">Nenhum cliente com esses filtros.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            )}
          </Card>
        </>
      )}

      {campaign && (
        <CohortListDialog
          open={listOpen}
          onOpenChange={setListOpen}
          campaign={campaign}
          onImported={() => {
            contactsQ.refetch();
            resultsQ.refetch();
          }}
        />
      )}

      <ChurnHistoryDialog
        open={churnOpen}
        onOpenChange={setChurnOpen}
        onImported={() => { resultsQ.refetch(); curveQ.refetch(); }}
      />
    </div>
  );
}
