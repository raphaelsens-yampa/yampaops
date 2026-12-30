import { planningMarketingActualsQuery, usePlanningMarketingActuals } from "@/hooks/usePlanningMarketingActuals";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useGoalScenario } from "@/hooks/useGoalScenario";
import {
  useCommercialPlan,
  useFunnelKpis,
  useSellerMonthHistory,
} from "@/hooks/useCommercialPlan";
import { addMonths, buildPlanMonths, growthPctForMonth, planWindow } from "@/lib/commercialPlan";
import { averageFunnelKpis } from "@/lib/commercialPlan";
import { PlanMrrBridge } from "@/components/planning/PlanMrrBridge";
import { QuotasPanel } from "@/components/planning/QuotasPanel";
import { enabledEfficiencySellers, plannedHires } from "@/lib/annualQuotas";
import { BaseExpansionPanel } from "@/components/planning/BaseExpansionPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCommercialAnnualPlan } from "@/hooks/useCommercialAnnualPlan";
import { CommercialTopDownPanel } from "@/components/planning/CommercialTopDownPanel";
import { OriginConversionPanel } from "@/components/planning/OriginConversionPanel";
import { buildAnnualPlan, validateAnnual, type AnnualSettings } from "@/lib/commercialTopDown";
import { AssumptionsPanel } from "@/components/planning/AssumptionsPanel";
import { buildAssumptionCatalog, defaultAnnualDraft, resolveExpansion, type AnnualDraft } from "@/lib/commercialAssumptions";
import { useQueryClient } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { ExternalLink, Loader2, Sheet } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabasePaged";
import type { QuotaRow } from "@/hooks/useCommercialPlan";
import { annualQuotaView } from "@/lib/annualQuotas";
import { buildPlanningSheets, type ExpansionExport } from "@/lib/planningSheetsExport";
import { excludeInternal, filterByOrigin, planSummary, projectTrack } from "@/lib/baseExpansion";
import { expansionBaseQuery, expansionCatalogQuery } from "@/components/planning/BaseExpansionPanel";
import { productUsageQuery } from "@/hooks/useProductUsage";
import { campaignBenchmarksQuery, useCampaignBenchmarks } from "@/hooks/useCampaignBenchmarks";

const fmtBRL = (v: number | null | undefined) =>
  v == null ? "—" : `R$ ${Math.round(v).toLocaleString("pt-BR")}`;

const SCENARIO_PRESETS = [0, 5, 10];

export default function CommercialPlanningPage() {
  const { canView, canEdit: checkEdit } = useAuth();
  const canEdit = checkEdit("planejamento_comercial");
  const annual = useCommercialAnnualPlan(2027);
  const plan = useCommercialPlan(true);
  const sellerHistory = useSellerMonthHistory(plan.sellers);
  const { growthPct, setScenario, active: scenarioActive } = useGoalScenario();

  const [params, setParams] = useSearchParams();
  const requestedTab = params.get("tab");
  const tab = requestedTab === "premissas" || (requestedTab === "base" && canView("base_expansion")) ? requestedTab : "plano";
  const setTab = (value: string) =>
    setParams((prev) => { const next = new URLSearchParams(prev); next.set("tab", value); return next; }, { replace: true });

  // Ajustes de premissas ainda não salvos (compartilhados por todas as abas).
  const [edits, setEdits] = useState<AnnualDraft | null>(null);
  const savedSettings = annual.query.data?.settings as AnnualSettings | undefined;

  // Premissas salvas mudaram (aqui ou pelo Top-down): o rascunho antigo deixa de valer.
  useEffect(() => { setEdits(null); }, [annual.query.data]);

  const [autoFunnelId, setFunnelId] = useState("");
  const funnelId = edits?.settings.funnelId || savedSettings?.funnelId || autoFunnelId;
  const funnel = useFunnelKpis(funnelId);

  useEffect(() => {
    if (!funnelId && funnel.funnels.length) {
      const connected =
        funnel.funnels.find((f) => /time financeiro \(novo\)/i.test(f.title || "")) ||
        funnel.funnels.find((f) => f.is_connected) || funnel.funnels[0];
      setFunnelId(connected.ac_group_id);
    }
  }, [funnel.funnels, funnelId]);

  const windowMonths = useMemo(() => planWindow(), []);
  const annualSettings = savedSettings;
  const topDownActive = !!annualSettings?.enabled && annualSettings.scope === "general" && !validateAnnual(annual.query.data!.target, annualSettings);
  const currentMonth = topDownActive ? "2027-01" : windowMonths[3] || windowMonths[0];


  const funnelAvg = useMemo(() => averageFunnelKpis(funnel.kpis), [funnel.kpis]);

  const monthlyRows = useMemo(
    () =>
      buildPlanMonths({
        window: windowMonths,
        realized: plan.realized,
        baselines: plan.baselines,
        overrides: Object.fromEntries(plan.overridesByMonth),
        overrideGrowthPct: growthPct > 0 ? growthPct : null,
        avgChurn: plan.avgChurn,
        avgTicket: funnelAvg.avgTicket,
        closedThrough: plan.closedThrough,
      }),
    [windowMonths, plan.realized, plan.baselines, plan.overridesByMonth, growthPct, plan.avgChurn, funnelAvg.avgTicket, plan.closedThrough],
  );

  const rows = useMemo(() => topDownActive && annualSettings
    ? buildAnnualPlan(2027, annual.query.data!.target, annualSettings).map(r => ({ ...r, realized: plan.realized.find(m => m.yearMonth === r.yearMonth) || null }))
    : monthlyRows, [topDownActive, annualSettings, annual.query.data, monthlyRows, plan.realized]);
  const marketingFrom = rows[0]?.yearMonth ?? "2027-01";
  const marketingTo = addMonths(rows[rows.length - 1]?.yearMonth ?? "2027-12", 1);
  const marketingActuals = usePlanningMarketingActuals(marketingFrom, marketingTo);
  const decemberSeed = monthlyRows.find(r => r.yearMonth === "2026-12")?.mrrEnd ?? null;


  const historyData = annual.history.data;
  const baseDraft = useMemo(
    () => defaultAnnualDraft({
      savedTarget: annual.query.data?.target,
      saved: savedSettings,
      seed: decemberSeed,
      avgChurn: plan.avgChurn,
      historyShares: historyData?.sum ? historyData.shares : null,
      historyFourBlueTicket: historyData?.fourBlueTicket,
      historyPlanMix: historyData?.plans?.mix,
      historyPlanTickets: historyData?.plans?.tickets,
      sellerIds: plan.sellers.map((s) => s.id),
    }),
    [annual.query.data?.target, savedSettings, decemberSeed, plan.avgChurn, historyData, plan.sellers],
  );
  const draft = edits ?? baseDraft;
  const originConversionRows = useMemo(() => {
    if (!topDownActive) return [];
    try {
      const source = edits ? buildAnnualPlan(2027, draft.target, draft.settings) : rows;
      return source.filter((row) => row.yearMonth.startsWith("2027-"));
    } catch {
      return [];
    }
  }, [topDownActive, edits, draft, rows]);
  const patchDraft = (p: Partial<AnnualSettings>) =>
    setEdits((d) => { const cur = d ?? baseDraft; return { ...cur, settings: { ...cur.settings, ...p } }; });
  const expansion = resolveExpansion(draft.settings.expansion);
  async function saveAssumptions() {
    if (!canEdit) return;
    try {
      await annual.save.mutateAsync({ target: draft.target, settings: { ...draft.settings, enabled: true } });
      setEdits(null);
      toast.success("Premissas salvas. Plano e comparação nas Metas atualizados.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar as premissas.");
    }
  }

  const hires = useMemo(() => plannedHires(draft.settings), [draft.settings]);
  async function saveHireQuotas(hireQuotas: Array<Array<number | null>>) {
    const current = annual.query.data;
    if (!canEdit || !current?.settings) throw new Error("Salve as premissas antes de informar quotas das contratações.");
    await annual.save.mutateAsync({ target: current.target, settings: { ...(current.settings as AnnualSettings), hireQuotas } });
  }

  const campaignBench = useCampaignBenchmarks();
  const assumptionContext = {
    campaignHistory: campaignBench.data ? { leadConversionPct: campaignBench.data.leadConversionPct, campaigns: campaignBench.data.conversionCampaigns, cpl: campaignBench.data.cpl, cplCampaigns: campaignBench.data.cplCampaigns } : null,
    activeSellerCount: plan.sellers.length,
    scenarioPct: growthPct,
    baselinePct: plan.baselines.length ? growthPctForMonth(plan.baselines, currentMonth) : null,
    avgChurn: plan.avgChurn,
    lastOfficialMrr: plan.lastRealizedMonth ? { yearMonth: plan.lastRealizedMonth.yearMonth, value: plan.lastRealizedMonth.totalMrr } : null,
    historyMixTotal: historyData?.sum ?? null,
    funnelTitle: funnel.funnels.find((f) => f.ac_group_id === funnelId)?.title || null,
    winRate: funnelAvg.winRate,
    avgTicket: funnelAvg.avgTicket,
  };

  // Exportação: uma planilha nova no Google Sheets a cada clique, com o que a tela mostra agora.
  const queryClient = useQueryClient();
  const canExportSheets = canView("planning_sheets_export");
  const [exporting, setExporting] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  /** Sempre pergunta: atualizar a planilha atual da pasta ou gerar uma nova. */
  const [exportChoice, setExportChoice] = useState<{ current: { name: string; url: string; modifiedTime: string | null } | null } | null>(null);
  const exportError = async (error: unknown) => {
    const details = error instanceof FunctionsHttpError ? await error.context.text() : error instanceof Error ? error.message : String(error);
    console.error("planning-sheets-export failed:", details);
    let message = "Não foi possível exportar para o Google Sheets.";
    try {
      const parsed = JSON.parse(details);
      if (parsed?.error === "forbidden") message = "Seu perfil não tem permissão para exportar o planejamento.";
      else if (parsed?.error === "no_current_sheet") message = "A planilha atual não está mais na pasta. Gere uma nova.";
      else if (parsed?.status) message += ` (${parsed.service || "Google"} respondeu ${parsed.status})`;
    } catch { /* resposta não é JSON */ }
    return new Error(message);
  };
  async function askExport() {
    if (!canExportSheets || !topDownActive || exporting) return;
    setExporting(true);
    try {
      const { data, error } = await supabase.functions.invoke("planning-sheets-export", { body: { action: "lookup" } });
      if (error) throw await exportError(error);
      if (data?.current?.url) setSheetUrl(String(data.current.url));
      setExportChoice({ current: data?.current ?? null });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível consultar a pasta do Google Drive.");
    } finally {
      setExporting(false);
    }
  }
  async function exportToSheets(mode: "new" | "update") {
    if (!canExportSheets || !topDownActive || exporting) return;
    setExportChoice(null);
    setExporting(true);
    try {
      const settings = draft.settings;
      const yearRows = edits
        ? buildAnnualPlan(2027, draft.target, settings).map((r) => ({ ...r, realized: plan.realized.find((m) => m.yearMonth === r.yearMonth) || null }))
        : rows.filter((r) => r.yearMonth.startsWith("2027-"));
      const quotas = await fetchAllPaged<QuotaRow>(() => supabase
        .from("commercial_plan_quotas").select("*")
        .gte("year_month", "2027-01-01").lte("year_month", "2027-12-31")
        .order("year_month").order("seller_id"));
      if (quotas.error) throw new Error(quotas.error);
      const enabled = enabledEfficiencySellers(plan.sellers, settings.sellerIds);

      let expansionExport: ExpansionExport | null = null;
      let expansionFailed = false;
      if (canView("base_expansion")) {
        try {
          const [base, catalog, usage] = await Promise.all([
            queryClient.fetchQuery(expansionBaseQuery), queryClient.fetchQuery(expansionCatalogQuery), queryClient.fetchQuery(productUsageQuery),
          ]);
          const clients = filterByOrigin(excludeInternal(base.map((c) => {
            const u = usage.byEmail.get((c.email || "").toLowerCase());
            return u ? { ...c, usage_tier: u.tier, usage_ie: u.ie } : c;
          })), expansion.origin);
          const plans = planSummary(clients);
          expansionExport = {
            originLabel: expansion.origin === "todas" ? "Todas" : expansion.origin === "yampa" ? "Yampa" : "4blue",
            scenario: expansion.scenario, rampMonths: expansion.rampMonths, clients: clients.length,
            baseMrr: plans.reduce((a, p) => a + p.mrr, 0), plans,
            projections: expansion.tracks.map((t) => projectTrack(clients, t, catalog)),
          };
        } catch {
          expansionFailed = true;
        }
      }

      let benchmarks = null;
      let benchmarksFailed = false;
      try { benchmarks = await queryClient.fetchQuery(campaignBenchmarksQuery); } catch { benchmarksFailed = true; }

      const now = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
      const exportActuals = await queryClient.fetchQuery(planningMarketingActualsQuery("2027-01", "2028-01"));
      const sheets = buildPlanningSheets({
        year: 2027, target: draft.target, settings, rows: yearRows, sellers: enabled, hires,
        quotaView: annualQuotaView(yearRows, enabled, quotas.data, sellerHistory.byMonth, currentMonth, settings.quotaWindowMonths ?? 6, {}, hires, settings.hireQuotas),
        assumptions: buildAssumptionCatalog({ draft, ...assumptionContext }),
        expansion: expansionExport, campaignBenchmarks: benchmarks, marketingActuals: exportActuals, unsavedAssumptions: !!edits, generatedAt: now,
      });
      const { data, error } = await supabase.functions.invoke("planning-sheets-export", {
        body: { action: "export", mode, title: `Planejamento Comercial 2027 — ${now}`, sheets },
      });
      if (error) throw await exportError(error);
      const url = String(data?.url || "");
      if (!url) throw new Error("O Google Sheets não devolveu o endereço da planilha.");
      setSheetUrl(url);
      const done = mode === "update" ? "Planilha atualizada" : "Planilha nova criada";
      toast.success(expansionFailed ? `${done}, sem a aba Potencial da Base (dados indisponíveis).` : benchmarksFailed ? `${done}, sem leads e investimento de campanha (histórico indisponível).` : `${done} no Google Sheets.`, {
        action: { label: "Abrir planilha", onClick: () => window.open(url, "_blank", "noopener") },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível exportar o planejamento.");
    } finally {
      setExporting(false);
    }
  }

  const [customPct, setCustomPct] = useState("");
  const lastRealizedLabel = plan.lastRealizedMonth
    ? `${plan.lastRealizedMonth.yearMonth}: ${fmtBRL(plan.lastRealizedMonth.totalMrr)}`
    : null;

  return (
    <Layout>
      <Dialog open={!!exportChoice} onOpenChange={(open) => { if (!open) setExportChoice(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Exportar para Google Sheets</DialogTitle>
            <DialogDescription>Deseja atualizar a planilha atual ou gerar uma nova? As duas ficam na pasta do planejamento no Google Drive.</DialogDescription>
          </DialogHeader>
          {exportChoice?.current ? (
            <p className="text-sm">
              Planilha atual:{" "}
              <a className="text-primary underline" href={exportChoice.current.url} target="_blank" rel="noopener noreferrer">{exportChoice.current.name}</a>
              {exportChoice.current.modifiedTime && <span className="text-muted-foreground"> · alterada em {new Date(exportChoice.current.modifiedTime).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}</span>}
              <span className="block text-xs text-muted-foreground mt-1">Atualizar mantém o mesmo link e substitui o conteúdo das abas do planejamento.</span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Ainda não há planilha deste planejamento na pasta; só é possível gerar uma nova.</p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setExportChoice(null)}>Cancelar</Button>
            <Button variant="outline" onClick={() => exportToSheets("new")}>Gerar uma nova</Button>
            <Button disabled={!exportChoice?.current} onClick={() => exportToSheets("update")}>Atualizar a planilha atual</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading font-bold text-xl md:text-2xl">Planejamento Comercial</h1>
            <p className="text-sm text-muted-foreground">
              Plano de MRR (12 meses), equipe e quotas por vendedor.
              {lastRealizedLabel && ` Último MRR oficial Geral: ${lastRealizedLabel}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {canExportSheets && (
              <>
                {sheetUrl && (
                  <Button asChild size="sm" variant="link">
                    <a href={sheetUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4 mr-1" />Abrir última planilha</a>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="mr-3"
                  onClick={askExport}
                  disabled={exporting || !topDownActive || plan.loading || annual.query.isLoading}
                  title={topDownActive ? "Atualiza a planilha atual ou gera uma nova na pasta do Google Drive" : "Aplique o Top-down para exportar o planejamento"}
                >
                  {exporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sheet className="h-4 w-4 mr-2" />}
                  {exporting ? "Exportando..." : "Exportar para Google Sheets"}
                </Button>
              </>
            )}
            <span className="text-xs text-muted-foreground mr-1">Cenário:</span>
            {SCENARIO_PRESETS.map((p) => (
              <Button
                key={p}
                size="sm"
                variant={growthPct === p ? "default" : "outline"}
                onClick={() => setScenario(p)}
                disabled={topDownActive}
              >
                {p === 0 ? "Cadastrado" : `+${p}% a.m.`}
              </Button>
            ))}
            <Input
              className="w-24 h-8 text-right"
              placeholder="custom %"
              inputMode="decimal"
              value={customPct}
              disabled={topDownActive}
              onChange={(e) => setCustomPct(e.target.value)}
              onBlur={() => {
                const v = Number(customPct.replace(",", "."));
                if (isFinite(v) && v > 0) setScenario(v);
                else if (customPct.trim() === "") setScenario(0);
              }}
            />
          </div>
        </div>

        {scenarioActive && !topDownActive && (
          <div className="text-xs text-muted-foreground">
            <Badge variant="outline" className="mr-2">cenário ativo</Badge>
            O plano está simulando <strong>+{growthPct.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% a.m.</strong> em vez
            da base cadastrada. Isso não altera as metas — apenas esta simulação (compartilhada com a aba Metas).
          </div>
        )}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="plano">Plano de MRR & Quotas</TabsTrigger>
            {canView("base_expansion") && <TabsTrigger value="base">Potencial da Base (Upsell & Cross-sell)</TabsTrigger>}
            <TabsTrigger value="premissas">Premissas{edits ? " •" : ""}</TabsTrigger>
          </TabsList>
          {canView("base_expansion") && (
            <TabsContent value="base" className="mt-4">
              <BaseExpansionPanel value={expansion} onChange={(next) => patchDraft({ expansion: next })} />
            </TabsContent>
          )}
          <TabsContent value="premissas" className="mt-4">
            {plan.loading || annual.query.isLoading ? (
              <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Carregando premissas...</CardContent></Card>
            ) : annual.query.isError ? (
              <Card><CardContent className="py-12 text-center text-sm text-destructive" role="alert">
                Não foi possível carregar as premissas. <Button variant="link" onClick={() => annual.query.refetch()}>Tentar novamente</Button>
              </CardContent></Card>
            ) : (
              <AssumptionsPanel
                draft={draft}
                context={assumptionContext}
                dirty={!!edits}
                saving={annual.save.isPending}
                canEdit={canEdit}
                topDownActive={topDownActive}
                sellers={plan.sellers}
                funnels={funnel.funnels}
                funnelId={funnelId}
                historyShares={historyData?.sum ? historyData.shares : null}
                historyPlanMix={historyData?.plans?.mix ?? null}
                historyPlanTickets={historyData?.plans?.tickets ?? null}
                onTarget={(v) => setEdits((d) => ({ ...(d ?? baseDraft), target: v }))}
                onPatch={patchDraft}
                onScenario={setScenario}
                onReset={() => setEdits(null)}
                onSave={saveAssumptions}
              />
            )}
          </TabsContent>
          <TabsContent value="plano" className="mt-4 space-y-6">
        {plan.loading ? (
          <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Carregando plano...</CardContent></Card>
        ) : (
          <>
            {<CommercialTopDownPanel annual={annual} rows={rows} seed={decemberSeed} avgChurn={plan.avgChurn} sellers={plan.sellers} canEdit={canEdit} />}
            {originConversionRows.length > 0 && <OriginConversionPanel rows={originConversionRows} settings={draft.settings} benchmarks={campaignBench.data ?? null} benchmarksState={campaignBench.isError ? "error" : campaignBench.isLoading ? "loading" : "ready"} />}
            <PlanMrrBridge
              rows={edits && topDownActive ? originConversionRows.map(r => ({ ...r, realized: plan.realized.find(m => m.yearMonth === r.yearMonth) ?? null })) : rows}
              settings={draft.settings}
              benchmarks={campaignBench.data ?? null}
              actuals={marketingActuals.data ?? {}}
              actualsLoading={marketingActuals.isLoading}
              actualsError={marketingActuals.isError}
              annual={topDownActive}
              loading={plan.loading}
              canEdit={canEdit && !topDownActive}
              onSave={plan.saveOverride}
            />

            <QuotasPanel
              sellers={enabledEfficiencySellers(plan.sellers, draft.settings.sellerIds)}
              historyByMonth={sellerHistory.byMonth}
              rows={rows}
              savedQuotas={plan.quotaRows}
              currentMonth={currentMonth}
              canEdit={canEdit}
              onOpenMonth={plan.loadQuotas}
              onSave={plan.saveQuotas}
              assumptionsDirty={!!edits}
              settings={draft.settings}
              hires={hires}
              hireQuotas={draft.settings.hireQuotas}
              onSaveHireQuotas={saveHireQuotas}
              planMixSuggested={!edits && !Array.isArray(savedSettings?.planMixByMonth) && !!draft.settings.planMixByMonth}
              windowMonths={draft.settings.quotaWindowMonths}
              onWindowMonthsChange={(v) => patchDraft({ quotaWindowMonths: v })}
            />


          </>
        )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
