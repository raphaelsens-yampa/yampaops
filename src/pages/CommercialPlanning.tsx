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
import { buildPlanMonths, growthPctForMonth, planWindow } from "@/lib/commercialPlan";
import { averageFunnelKpis } from "@/lib/commercialPlan";
import { PlanMrrBridge } from "@/components/planning/PlanMrrBridge";
import { QuotasPanel } from "@/components/planning/QuotasPanel";
import { enabledEfficiencySellers, plannedHires } from "@/lib/annualQuotas";
import { BaseExpansionPanel } from "@/components/planning/BaseExpansionPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCommercialAnnualPlan } from "@/hooks/useCommercialAnnualPlan";
import { CommercialTopDownPanel } from "@/components/planning/CommercialTopDownPanel";
import { buildAnnualPlan, validateAnnual, type AnnualSettings } from "@/lib/commercialTopDown";
import { AssumptionsPanel } from "@/components/planning/AssumptionsPanel";
import { defaultAnnualDraft, resolveExpansion, type AnnualDraft } from "@/lib/commercialAssumptions";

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

  const [customPct, setCustomPct] = useState("");
  const lastRealizedLabel = plan.lastRealizedMonth
    ? `${plan.lastRealizedMonth.yearMonth}: ${fmtBRL(plan.lastRealizedMonth.totalMrr)}`
    : null;

  return (
    <Layout>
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
                context={{
                  activeSellerCount: plan.sellers.length,
                  scenarioPct: growthPct,
                  baselinePct: plan.baselines.length ? growthPctForMonth(plan.baselines, currentMonth) : null,
                  avgChurn: plan.avgChurn,
                  lastOfficialMrr: plan.lastRealizedMonth ? { yearMonth: plan.lastRealizedMonth.yearMonth, value: plan.lastRealizedMonth.totalMrr } : null,
                  historyMixTotal: historyData?.sum ?? null,
                  funnelTitle: funnel.funnels.find((f) => f.ac_group_id === funnelId)?.title || null,
                  winRate: funnelAvg.winRate,
                  avgTicket: funnelAvg.avgTicket,
                }}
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
            <PlanMrrBridge
              rows={rows}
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
