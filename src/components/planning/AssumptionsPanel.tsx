import { useMemo } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { monthlyHires, roundMrr, suggestedCampaignMrr, type AnnualSettings } from "@/lib/commercialTopDown";
import { HiringCalendar } from './HiringCalendar';
import { CampaignCalendar } from './CampaignCalendar';
import { PlanMixEditor } from './PlanMixEditor';
import { PLAN_FAMILY_NAMES } from '@/lib/planFamilies';
import {
  ASSUMPTION_DEFAULTS, assumptionEffect, buildAssumptionCatalog, resolveExpansion,
  type AnnualDraft, type AssumptionContext, type AssumptionItem, campaignConversionNote, campaignCplNote } from "@/lib/commercialAssumptions";
import { SCENARIOS, type OriginFilter, type Scenario } from "@/lib/baseExpansion";
import type { SellerLite } from "@/hooks/useCommercialPlan";

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const money = (v: number | null) => (v == null ? "—" : `R$ ${roundMrr(v).toLocaleString("pt-BR")}`);
const SCENARIO_LABEL: Record<Scenario, string> = { pessimista: "Pessimista", realista: "Realista", otimista: "Otimista" };
const ORIGIN_LABEL: Record<OriginFilter, string> = { todas: "Todas", yampa: "Yampa", "4blue": "4blue" };
const SCENARIO_PRESETS = [0, 5, 10];

interface Props {
  draft: AnnualDraft;
  context: Omit<AssumptionContext, "draft">;
  dirty: boolean;
  saving: boolean;
  canEdit: boolean;
  topDownActive: boolean;
  sellers: SellerLite[];
  funnels: Array<{ ac_group_id: string; title: string }>;
  funnelId: string;
  historyShares: number[] | null;
  historyPlanMix: number[] | null;
  historyPlanTickets: Array<number | null> | null;
  onTarget: (v: number) => void;
  onPatch: (p: Partial<AnnualSettings>) => void;
  onScenario: (pct: number) => void;
  onReset: () => void;
  onSave: () => void;
}

export function AssumptionsPanel(props: Props) {
  const { draft, context, dirty, saving, canEdit, sellers, onPatch } = props;
  const s = draft.settings;
  const exp = resolveExpansion(s.expansion);
  const items = useMemo(() => buildAssumptionCatalog({ ...context, draft }), [context, draft]);
  const effect = useMemo(() => assumptionEffect(draft), [draft]);
  const groups = useMemo(() => {
    const map = new Map<string, AssumptionItem[]>();
    for (const item of items) map.set(item.group, [...(map.get(item.group) || []), item]);
    return Array.from(map.entries());
  }, [items]);
  const campaignSuggested = useMemo(() => suggestedCampaignMrr(2027, draft.target, draft.settings), [draft]);
  const sharesSum = (s.shares || []).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);

  const num = (label: string, value: number | null | undefined, onChange: (v: number) => void, opts: { money?: boolean; width?: string } = {}) => (
    <Input
      aria-label={label}
      type="number" min="0" step="any"
      className={`h-8 text-right ${opts.width || "w-32"}`}
      value={value == null || Number.isNaN(value) ? "" : value}
      onChange={(e) => onChange(e.target.value === "" ? NaN : opts.money ? roundMrr(Number(e.target.value)) : Number(e.target.value))}
    />
  );

  /** Editor de cada premissa ajustável; as demais mostram só o valor. */
  function editor(item: AssumptionItem) {
    if (!canEdit || !item.editable) return null;
    switch (item.id) {
      case "target": return num(item.label, draft.target, props.onTarget, { money: true });
      case "startMrr": return num(item.label, s.startMrr, (v) => onPatch({ startMrr: v }), { money: true });
      case "churnMrr": return num(item.label, s.churnMrr, (v) => onPatch({ churnMrr: v }), { money: true });
      case "downsellMrr": return num(item.label, s.downsellMrr ?? 0, (v) => onPatch({ downsellMrr: Number.isNaN(v) ? 0 : v }), { money: true });
      case "weights":
        return (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 min-w-[220px]">
            {MONTHS.map((m, i) => (
              <label key={m} className="text-[11px] text-muted-foreground">
                {m}
                {num(`Peso ${m}`, s.weights[i], (v) => onPatch({ weights: s.weights.map((w, j) => (i === j ? v : w)) }), { width: "w-full px-1 text-center" })}
              </label>
            ))}
          </div>
        );
      case "fourBlueTicket": return num(item.label, s.fourBlueTicket ?? null, (v) => onPatch({ fourBlueTicket: Number.isNaN(v) ? null : v }), { money: true });
      case "sellerIds":
        return (
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {sellers.map((seller) => (
              <label key={seller.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={s.sellerIds.includes(seller.id)}
                  onCheckedChange={(v) => onPatch({ sellerIds: v ? [...s.sellerIds, seller.id] : s.sellerIds.filter((id) => id !== seller.id) })}
                />
                {seller.name}
              </label>
            ))}
          </div>
        );
      case "commercialArpa": return num(item.label, s.commercialArpa ?? 200, (v) => onPatch({ commercialArpa: v }), { money: true });
      case "freetrialSalesPct": return num(item.label, s.freetrialSalesPct ?? 12, (v) => onPatch({ freetrialSalesPct: v }));
      case "campaignLeadSalesPct": {
        const avg = context.campaignHistory?.leadConversionPct;
        const informed = s.campaignLeadSalesPct;
        return (
          <div className="space-y-1.5 max-w-xs">
            {num(item.label, informed ?? (avg == null ? null : Math.round(avg * 100) / 100), (v) => onPatch({ campaignLeadSalesPct: v }))}
            <p className="text-xs text-muted-foreground">{campaignConversionNote(informed, context.campaignHistory)}</p>
            {informed != null && avg != null && <Button size="sm" variant="outline" onClick={() => onPatch({ campaignLeadSalesPct: null })}>Usar média do histórico</Button>}
          </div>
        );
      }
      case "campaignCpl": {
        const avg = context.campaignHistory?.cpl;
        const informed = s.campaignCpl;
        return (
          <div className="space-y-1.5 max-w-xs">
            {num(item.label, informed ?? (avg == null ? null : Math.round(avg * 100) / 100), (v) => onPatch({ campaignCpl: v }))}
            <p className="text-xs text-muted-foreground">{campaignCplNote(informed, context.campaignHistory)}</p>
            {informed != null && avg != null && <Button size="sm" variant="outline" onClick={() => onPatch({ campaignCpl: null })}>Usar CPL médio do histórico</Button>}
          </div>
        );
      }
      case "capacity": return num(item.label, s.capacity, (v) => onPatch({ capacity: Number.isNaN(v) ? null : v }), { money: true });
      case "rampPct": return num(item.label, s.rampPct, (v) => onPatch({ rampPct: v }));
      case "hiresByMonth": return <HiringCalendar value={monthlyHires(s)} onChange={v => onPatch({ hiresByMonth: v })} />;
      case "campaignByMonth": return <CampaignCalendar on={s.campaignByMonth} mrr={s.campaignMrrByMonth} onChange={onPatch} suggested={campaignSuggested} />;
      case "planMixByMonth": return <PlanMixEditor value={s.planMixByMonth} history={props.historyPlanMix} onChange={(v) => onPatch({ planMixByMonth: v })} />;
      case "planTickets":
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {PLAN_FAMILY_NAMES.map((name, i) => (
                <label key={name} className="text-[11px] text-muted-foreground">
                  {name}
                  {num(`Ticket ${name}`, s.planTickets?.[i] ?? null, (v) => onPatch({ planTickets: PLAN_FAMILY_NAMES.map((_, j) => (j === i ? (Number.isNaN(v) ? null : v) : s.planTickets?.[j] ?? null)) }), { money: true, width: "w-24" })}
                </label>
              ))}
            </div>
            <Button size="sm" variant="outline" disabled={!props.historyPlanTickets} onClick={() => onPatch({ planTickets: [...props.historyPlanTickets!] })}>Usar tickets do histórico de 2026</Button>
          </div>
        );
      case "scenario":
        return (
          <div className="flex flex-wrap gap-1.5">
            {SCENARIO_PRESETS.map((p) => (
              <Button key={p} size="sm" variant={context.scenarioPct === p ? "default" : "outline"} onClick={() => props.onScenario(p)}>
                {p === 0 ? "Cadastrado" : `+${p}% a.m.`}
              </Button>
            ))}
            {num("Cenário personalizado (% a.m.)", SCENARIO_PRESETS.includes(context.scenarioPct) ? null : context.scenarioPct, (v) => props.onScenario(Number.isFinite(v) ? v : 0), { width: "w-24" })}
          </div>
        );
      case "funnelId":
        return (
          <Select value={props.funnelId} onValueChange={(v) => onPatch({ funnelId: v })}>
            <SelectTrigger aria-label={item.label} className="h-8 w-64"><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>{props.funnels.map((f) => <SelectItem key={f.ac_group_id} value={f.ac_group_id}>{f.title}</SelectItem>)}</SelectContent>
          </Select>
        );
      case "targetCoverage": return num(item.label, s.targetCoverage ?? ASSUMPTION_DEFAULTS.targetCoverage, (v) => onPatch({ targetCoverage: v }), { width: "w-24" });
      case "quotaWindowMonths":
        return (
          <Select value={String(s.quotaWindowMonths ?? ASSUMPTION_DEFAULTS.quotaWindowMonths)} onValueChange={(v) => onPatch({ quotaWindowMonths: Number(v) })}>
            <SelectTrigger aria-label={item.label} className="h-8 w-28"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="3">3 meses</SelectItem><SelectItem value="6">6 meses</SelectItem></SelectContent>
          </Select>
        );
      case "expOrigin":
        return (
          <div className="flex gap-1.5">
            {(Object.keys(ORIGIN_LABEL) as OriginFilter[]).map((o) => (
              <Button key={o} size="sm" variant={exp.origin === o ? "default" : "outline"} onClick={() => onPatch({ expansion: { ...exp, origin: o } })}>{ORIGIN_LABEL[o]}</Button>
            ))}
          </div>
        );
      case "expScenario":
        return (
          <div className="flex gap-1.5">
            {SCENARIOS.map((sc) => (
              <Button key={sc} size="sm" variant={exp.scenario === sc ? "default" : "outline"} onClick={() => onPatch({ expansion: { ...exp, scenario: sc } })}>{SCENARIO_LABEL[sc]}</Button>
            ))}
          </div>
        );
      case "expRamp": return num(item.label, exp.rampMonths, (v) => onPatch({ expansion: { ...exp, rampMonths: v } }), { width: "w-24" });
      case "expTracks": return <p className="text-sm">{item.value}<span className="block text-xs text-muted-foreground">Edite as trilhas na aba Potencial da Base; elas são salvas aqui.</span></p>;
      default:
        if (item.id.startsWith("share_")) {
          const i = Number(item.id.slice(6));
          return num(`${item.label} (%)`, s.shares[i], (v) => onPatch({ shares: s.shares.map((w, j) => (i === j ? v : w)) }), { width: "w-24" });
        }
        return null;
    }
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/30">
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading font-semibold text-lg flex items-center gap-2"><SlidersHorizontal className="h-5 w-5 text-primary" />Premissas do Planejamento Comercial</h2>
              <p className="text-sm text-muted-foreground">Tudo o que o sistema usa para calcular o plano. Ajuste, veja o efeito abaixo e salve para refletir no plano e na comparação das Metas Estratégicas.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dirty && <Badge variant="outline" className="border-amber-500 text-amber-600">alterações não salvas</Badge>}
              {canEdit ? (
                <>
                  <Button variant="outline" disabled={!dirty || saving} onClick={props.onReset}>Descartar alterações</Button>
                  <Button disabled={!dirty || !!effect.issue || saving} onClick={props.onSave}>{saving ? "Salvando..." : "Salvar premissas"}</Button>
                </>
              ) : <Badge variant="outline">somente leitura</Badge>}
            </div>
          </div>
          <p className="text-sm text-muted-foreground rounded-lg border p-3">Meta Geral: o MRR considera todos os canais, incluindo Yampa, Origem Parcerias (4blue e outros), Campanhas e demais operações. Salvar premissas aplica o Top-down ao plano de 2027; as metas oficiais não são alteradas.</p>
          {effect.issue ? (
            <p role="alert" className="text-sm text-destructive">{effect.issue}</p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3" role="status" aria-label="Efeito das premissas">
              {[
                ["MRR final em 31/12/2027", money(effect.mrrEnd)],
                ["New MRR necessário no ano", money(effect.newMrrYear)],
                ["New MRR médio por mês", money(effect.newMrrMonthlyAvg)],
                ["Vendedores necessários (pico)", effect.requiredSellers == null ? "—" : String(effect.requiredSellers)],
                ["MRR de campanhas no ano", money(effect.campaignMrrYear)],
                ["Meses sem campanha", String(effect.monthsWithoutCampaign)],
              ].map(([title, value]) => (
                <div key={title} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{title}</p>
                  <p className="text-lg font-semibold tabular-nums">{value}</p>
                </div>
              ))}
            </div>
          )}
          {dirty && !effect.issue && <p className="text-xs text-muted-foreground">Efeito calculado com os ajustes em tela{props.topDownActive ? "" : " (Top-down ainda não aplicado)"}. Salve para atualizar o plano e a comparação nas Metas.</p>}
        </CardContent>
      </Card>

      {groups.map(([group, list]) => (
        <Card key={group}>
          <CardContent className="pt-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading font-semibold text-base">{group}</h3>
              {group === "Split por origem" && (
                <div className="flex items-center gap-2 text-xs">
                  <span className={Math.abs(sharesSum - 100) > 0.001 ? "text-destructive font-medium" : "text-muted-foreground"}>
                    Soma: {sharesSum.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% (deve ser 100%)
                  </span>
                  {canEdit && <Button size="sm" variant="outline" disabled={!props.historyShares} onClick={() => onPatch({ shares: props.historyShares! })}>Usar mix histórico de 2026</Button>}
                </div>
              )}
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[24%]">Premissa</TableHead>
                    <TableHead className="w-[32%]">Valor</TableHead>
                    <TableHead className="w-[12%]">Fonte</TableHead>
                    <TableHead>O que afeta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium align-top">{item.label}</TableCell>
                      <TableCell className="align-top">{editor(item) ?? <span className="tabular-nums">{item.value}</span>}</TableCell>
                      <TableCell className="align-top">
                        <Badge variant={item.editable ? "outline" : "secondary"}>{item.source}</Badge>
                        {!item.editable && <span className="block text-[11px] text-muted-foreground mt-1">só leitura</span>}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground align-top">{item.impact}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
