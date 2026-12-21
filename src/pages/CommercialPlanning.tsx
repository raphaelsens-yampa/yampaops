import { useEffect, useMemo, useState } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { useGoalScenario } from "@/hooks/useGoalScenario";
import {
  useCommercialPlan,
  useFunnelKpis,
  useSellerMonthHistory,
} from "@/hooks/useCommercialPlan";
import { buildPlanMonths, planWindow } from "@/lib/commercialPlan";
import { averageFunnelKpis } from "@/lib/commercialPlan";
import { PlanMrrBridge } from "@/components/planning/PlanMrrBridge";
import { QuotasPanel } from "@/components/planning/QuotasPanel";
import { PipelineCoverage } from "@/components/planning/PipelineCoverage";
import { BaseExpansionPanel } from "@/components/planning/BaseExpansionPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCommercialAnnualPlan } from "@/hooks/useCommercialAnnualPlan";
import { CommercialTopDownPanel } from "@/components/planning/CommercialTopDownPanel";
import { buildAnnualPlan, validateAnnual, type AnnualSettings } from "@/lib/commercialTopDown";

const fmtBRL = (v: number | null | undefined) =>
  v == null ? "—" : `R$ ${Math.round(v).toLocaleString("pt-BR")}`;

const SCENARIO_PRESETS = [0, 5, 10];

export default function CommercialPlanningPage() {
  const { canView, canEdit: checkEdit } = useAuth();
  const canEdit = checkEdit("planejamento_comercial");
  const annual = useCommercialAnnualPlan(2027);
  const [include4blue, setInclude4blue] = useState(false);
  const plan = useCommercialPlan(include4blue);
  const sellerHistory = useSellerMonthHistory(plan.sellers);
  const { growthPct, setScenario, active: scenarioActive } = useGoalScenario();

  const [funnelId, setFunnelId] = useState("");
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
  const annualSettings = annual.query.data?.settings as AnnualSettings | undefined;
  const topDownActive = !!annualSettings?.enabled && !validateAnnual(annual.query.data!.target, annualSettings);
  const currentMonth = topDownActive ? "2027-01" : windowMonths[3] || windowMonths[0];

  useEffect(() => { if (topDownActive) setInclude4blue(false); }, [topDownActive]);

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
              Plano de MRR (12 meses), quotas por vendedor e cobertura de pipeline.
              {lastRealizedLabel && ` Último MRR oficial${include4blue ? "" : " (sem 4blue)"}: ${lastRealizedLabel}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="flex items-center gap-2 mr-3 text-xs text-muted-foreground">
              <Switch checked={include4blue} onCheckedChange={setInclude4blue} disabled={topDownActive} />
              Incluir 4blue
            </label>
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

        <Tabs defaultValue="plano">
          <TabsList>
            <TabsTrigger value="plano">Plano de MRR & Quotas</TabsTrigger>
            {canView("base_expansion") && <TabsTrigger value="base">Potencial da Base (Upsell & Cross-sell)</TabsTrigger>}
          </TabsList>
          {canView("base_expansion") && <TabsContent value="base" className="mt-4"><BaseExpansionPanel /></TabsContent>}
          <TabsContent value="plano" className="mt-4 space-y-6">
        {plan.loading ? (
          <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Carregando plano...</CardContent></Card>
        ) : (
          <>
            {!include4blue && <CommercialTopDownPanel annual={annual} rows={rows} seed={decemberSeed} avgChurn={plan.avgChurn} sellers={plan.sellers} canEdit={canEdit} />}
            {include4blue && <p className="text-sm text-muted-foreground">Desative Incluir 4blue para planejar a meta Yampa de 2027.</p>}
            <PlanMrrBridge
              rows={rows}
              loading={plan.loading}
              canEdit={canEdit && !topDownActive}
              onSave={plan.saveOverride}
            />

            <QuotasPanel
              sellers={plan.sellers}
              historyByMonth={sellerHistory.byMonth}
              rows={rows}
              savedQuotas={plan.quotaRows}
              currentMonth={currentMonth}
              canEdit={canEdit}
              onOpenMonth={plan.loadQuotas}
              onSave={plan.saveQuotas}
            />

            <PipelineCoverage
              funnels={funnel.funnels}
              funnelId={funnelId}
              onFunnelChange={setFunnelId}
              kpis={funnel.kpis}
              openPipeline={funnel.openPipeline}
              rows={rows}
              currentMonth={currentMonth}
              loading={funnel.loading}
              hasFunnelData={funnel.hasFunnelData}
            />
          </>
        )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
