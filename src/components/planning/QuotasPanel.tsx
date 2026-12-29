import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { PlanRow } from "@/lib/commercialPlan";
import type { QuotaRow, SellerLite } from "@/hooks/useCommercialPlan";
import { PlanGoalDistribution } from "./PlanGoalDistribution";
import type { AnnualSettings } from "@/lib/commercialTopDown";
import { annualQuotaView, bulkQuotaEdits, hiringStages, quotaKey, quotaRedistributionIssues, suggestRedistribution, type PlannedHire } from "@/lib/annualQuotas";
import { Badge } from "@/components/ui/badge";

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const labelMonth = (ym: string) => `${MONTHS[Number(ym.slice(5))-1]}/${ym.slice(2,4)}`;
const money = (v: number | null | undefined) => v == null ? "—" : `R$ ${(Math.round(v) || 0).toLocaleString("pt-BR")}`;
type QuotaSave = Pick<QuotaRow, "year_month" | "seller_id" | "quota_new_mrr" | "weight" | "is_manual">;
interface Props {
  sellers: SellerLite[];
  historyByMonth: Record<string, Record<string, number>>;
  rows: PlanRow[];
  savedQuotas: QuotaRow[];
  currentMonth: string;
  canEdit: boolean;
  onOpenMonth: (ym: string) => Promise<void>;
  onSave: (rows: QuotaSave[]) => Promise<void>;
  windowMonths?: number;
  onWindowMonthsChange?: (v: number) => void;
  assumptionsDirty?: boolean;
  /** Premissas em tela (campanha por mês, mix e ticket de planos). */
  settings?: AnnualSettings;
  planMixSuggested?: boolean;
  /** Contratações previstas nas Premissas (viram vendedores a partir do mês de entrada). */
  hires?: PlannedHire[];
  hireQuotas?: Array<Array<number | null>>;
  planYear?: string;
  onSaveHireQuotas?: (quotas: Array<Array<number | null>>) => Promise<void>;
}

export function QuotasPanel({ sellers, historyByMonth, rows, savedQuotas, currentMonth, canEdit, onOpenMonth, onSave, windowMonths: sharedWindow, onWindowMonthsChange, assumptionsDirty = false, settings, planMixSuggested = false, hires = [], hireQuotas, planYear = "2027", onSaveHireQuotas }: Props) {
  const [year, setYear] = useState(currentMonth.slice(0,4));
  const [localWindow, setLocalWindow] = useState(6);
  const windowMonths = sharedWindow ?? localWindow;
  const [edits, setEdits] = useState<Record<string,string>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bulkSeller, setBulkSeller] = useState("all");
  const [bulkFrom, setBulkFrom] = useState("01");
  const [bulkTo, setBulkTo] = useState("12");
  const [bulkValue, setBulkValue] = useState("");
  useEffect(() => { setYear(currentMonth.slice(0,4)); }, [currentMonth]);
  useEffect(() => {
    let alive = true;
    setLoading(true); setLoadError(null);
    onOpenMonth(`${year}-01`).catch(e => { if (alive) setLoadError(e instanceof Error ? e.message : "Falha ao carregar quotas."); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [year, onOpenMonth]);
  const years = [...new Set([currentMonth.slice(0,4), ...rows.map(r => r.yearMonth.slice(0,4))])].sort();
  const annualRows = useMemo(() => Array.from({length:12}, (_, i) => {
    const ym = `${year}-${String(i+1).padStart(2,'0')}`;
    return rows.find(r => r.yearMonth === ym) ?? {...rows[0], yearMonth:ym, newMrrTarget:null} as PlanRow;
  }), [year, rows]);
  const activeHires = useMemo(() => year === planYear ? hires : [], [year, planYear, hires]);
  const view = useMemo(() => annualQuotaView(annualRows, sellers, savedQuotas, historyByMonth, currentMonth, windowMonths, edits, activeHires, hireQuotas), [annualRows, sellers, savedQuotas, historyByMonth, currentMonth, windowMonths, edits, activeHires, hireQuotas]);
  const columns = useMemo(() => [...sellers, ...activeHires.map(h => ({id:h.id, name:h.name}))], [sellers, activeHires]);
  const stages = hiringStages(activeHires).filter(s => s.extra > 0);
  const allIssues = quotaRedistributionIssues(view, activeHires);
  const issues = allIssues.filter(i => i.blocking);
  const excess = allIssues.filter(i => !i.blocking && i.diff > 1);
  // Meses em que a distribuição não fechou o alvo: salvar é permitido, com aviso.
  const short = view.filter(v => v.targetKnown && v.total - v.target < -1 && !issues.some(i => i.month === v.month)).map(v => ({month: v.month, diff: v.total - v.target}));
  const shortMonths = new Set(short.map(i => i.month));
  const pendingMonths = new Set(issues.map(i => i.month));
  const excessMonths = new Set(excess.map(i => i.month));
  const inStage = (month: string, from: number, to: number) => Number(month.slice(5)) >= from && Number(month.slice(5)) <= to;
  const stagePending = (from: number, to: number) => issues.some(i => inStage(i.month, from, to));
  const stageShort = (from: number, to: number) => short.some(i => inStage(i.month, from, to));
  const assumptionsBlock = assumptionsDirty && activeHires.length > 0;
  const isAvailable = (month: string, id: string) => view.find(v => v.month === month)?.cells.find(c => c.sellerId === id)?.available ?? false;
  const dirty = Object.keys(edits).length > 0;
  const invalid = Object.values(edits).some(v => v.trim() === '' || !Number.isFinite(Number(v)) || Number(v) < 0);
  const annualTotal = view.reduce((a,v) => a+v.total,0);
  const annualTarget = annualRows.some(r => r.newMrrTarget == null) ? null : view.reduce((a,v) => a+v.target,0);
  function applyBulk() {
    try {
      setEdits(bulkQuotaEdits(edits, view.map(v => v.month), bulkSeller === 'all' ? columns.map(s => s.id) : [bulkSeller], `${year}-${bulkFrom}`, `${year}-${bulkTo}`, bulkValue, isAvailable));
    } catch(e) { toast.error(e instanceof Error ? e.message : "Revise a edição em massa."); }
  }
  async function save() {
    if (!canEdit || invalid || loading || loadError || issues.length || assumptionsBlock) return;
    setSaving(true);
    try {
      // Contratações ainda não são usuários: suas quotas ficam nas premissas do plano anual.
      if (view.some(v => v.cells.some(c => c.isHire && c.edited))) {
        if (!onSaveHireQuotas) throw new Error("Não foi possível salvar as quotas das contratações.");
        await onSaveHireQuotas(activeHires.map(h => view.map(v => { const c = v.cells.find(x => x.sellerId === h.id); return c?.available && c.value != null ? Math.round(c.value) : null; })));
      }
      const payload = view.flatMap(v => v.cells.filter(c => c.edited && !c.isHire).map(c => ({year_month:`${v.month}-01`, seller_id:c.sellerId, quota_new_mrr:Math.round(c.value ?? 0), weight:c.weight, is_manual:true})));
      await onSave(payload);
      setEdits({});
      toast.success("Quotas salvas para todos os meses ajustados.");
    } catch(e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar. Seus ajustes continuam em tela."); }
    finally { setSaving(false); }
  }
  const monthSelect = (value: string, change: (v:string)=>void, label: string) => <Select value={value} onValueChange={change}><SelectTrigger aria-label={label} className="w-28"><SelectValue/></SelectTrigger><SelectContent>{MONTHS.map((m,i) => <SelectItem key={m} value={String(i+1).padStart(2,'0')}>{m}</SelectItem>)}</SelectContent></Select>;
  return <div className="space-y-6">
  {settings && <PlanGoalDistribution annualRows={annualRows} quotaView={view.map(v => ({month:v.month, total:v.total, cells:v.cells.filter(c => c.available).map(c => ({sellerId:c.sellerId, value:c.value ?? 0}))}))} settings={settings} sellers={columns} year={year} mixSuggested={planMixSuggested} assumptionsDirty={assumptionsDirty} />}
  <Card><CardContent className="pt-6 space-y-5">
    <div className="flex flex-wrap justify-between gap-3">
      <div><h3 className="font-heading font-semibold text-base">Quotas por vendedor · Ano inteiro</h3><p className="text-sm text-muted-foreground">Janeiro a dezembro, com ajustes individuais ou em massa. Valores em R$ de New MRR; as metas oficiais não são alteradas.</p></div>
      <div className="flex gap-2 items-end">
        <div><Label className="text-xs">Ano</Label><Select value={year} onValueChange={setYear} disabled={dirty || saving}><SelectTrigger aria-label="Ano das quotas" className="w-24"><SelectValue/></SelectTrigger><SelectContent>{years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select></div>
        <div><Label className="text-xs">Janela de histórico</Label><Select value={String(windowMonths)} onValueChange={v => {setLocalWindow(Number(v)); onWindowMonthsChange?.(Number(v));}} disabled={saving}><SelectTrigger aria-label="Janela de histórico das quotas" className="w-28"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="3">3 meses</SelectItem><SelectItem value="6">6 meses</SelectItem></SelectContent></Select></div>
      </div>
    </div>
    {loading && <p role="status">Carregando quotas do ano...</p>}
    {loadError && <p role="alert" className="text-destructive">Não foi possível carregar as quotas. {loadError} <Button variant="link" onClick={() => {setLoading(true); onOpenMonth(`${year}-01`).then(()=>setLoadError(null)).catch(e=>setLoadError(e.message)).finally(()=>setLoading(false));}}>Tentar novamente</Button></p>}
    {canEdit && <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
      <h4 className="font-semibold text-sm">Edição em massa</h4>
      <div className="flex flex-wrap gap-3 items-end">
        <div><Label className="text-xs">Vendedor</Label><Select value={bulkSeller} onValueChange={setBulkSeller}><SelectTrigger aria-label="Vendedor da edição em massa" className="w-48"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todos os vendedores</SelectItem>{columns.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
        <div><Label className="text-xs">De</Label>{monthSelect(bulkFrom,setBulkFrom,"Mês inicial da edição")}</div>
        <div><Label className="text-xs">Até</Label>{monthSelect(bulkTo,setBulkTo,"Mês final da edição")}</div>
        <div><Label htmlFor="bulk-quota" className="text-xs">Quota mensal (R$)</Label><Input id="bulk-quota" type="number" min="0" className="w-36" value={bulkValue} onChange={e=>setBulkValue(e.target.value)} /></div>
        <Button variant="outline" onClick={applyBulk} disabled={saving || loading || !!loadError || !columns.length}>Aplicar aos meses</Button>
      </div><p className="text-xs text-muted-foreground">Substitui o valor nos meses escolhidos para o vendedor selecionado (ou todos); contratações só recebem valor a partir do mês de entrada. Não grava até clicar em Salvar quotas do ano.</p>
    </div>}
    {stages.length > 0 && <section aria-label="Redistribuição por contratação" className="rounded-lg border border-primary/30 p-3 space-y-3">
      <div><h4 className="font-semibold text-sm">Redistribuição por contratação</h4><p className="text-xs text-muted-foreground">Cada contratação das Premissas entra como novo vendedor no mês informado. Daquele mês em diante, informe a quota de cada novo vendedor e ajuste as demais. Você pode salvar com a soma acima ou abaixo do alvo do plano; os meses que não fecharem 100% ficam sinalizados.</p></div>
      <ul className="space-y-2">{stages.map(st => { const pending = stagePending(st.from, st.to); return <li key={st.from} className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex flex-wrap items-center gap-2"><strong>{MONTHS[st.from-1]}{st.to > st.from ? `–${MONTHS[st.to-1]}` : ''}</strong><span className="text-muted-foreground">equipe atual + {st.extra} {st.extra === 1 ? 'contratação' : 'contratações'}</span><Badge variant={pending ? 'destructive' : 'outline'}>{pending ? 'Redistribuição pendente' : stageShort(st.from, st.to) ? 'Distribuição incompleta' : 'Redistribuída'}</Badge></span>
        {canEdit && <Button size="sm" variant="outline" aria-label={`Sugerir redistribuição de ${MONTHS[st.from-1]} a ${MONTHS[st.to-1]}`} disabled={saving || loading || !!loadError} onClick={() => setEdits(prev => suggestRedistribution(view, st, prev))}>Sugerir redistribuição</Button>}
      </li>; })}</ul>
      <p className="text-xs text-muted-foreground">A sugestão mantém a proporção atual entre os vendedores existentes e dá a cada contratação a média deles. Nada é gravado até salvar.</p>
    </section>}
    <div className="overflow-x-auto"><Table aria-label="Quotas anuais por vendedor"><TableHeader><TableRow><TableHead>Mês</TableHead>{columns.map(s=><TableHead key={s.id} className="text-right">{s.name}</TableHead>)}<TableHead className="text-right">Total distribuído</TableHead><TableHead className="text-right">Alvo do plano</TableHead><TableHead className="text-right">Diferença</TableHead></TableRow></TableHeader><TableBody>
      {view.map((v,i) => <TableRow key={v.month} className={pendingMonths.has(v.month) ? "bg-destructive/5" : ""}><TableCell className="font-medium whitespace-nowrap">{labelMonth(v.month)}{pendingMonths.has(v.month) ? <span className="block text-[10px] text-destructive">redistribuir</span> : shortMonths.has(v.month) ? <span className="block text-[10px] text-destructive">abaixo do alvo</span> : excessMonths.has(v.month) && <span className="block text-[10px] text-muted-foreground">acima do alvo</span>}</TableCell>{v.cells.map(c => {
        const name = columns.find(s=>s.id===c.sellerId)?.name;
        if (!c.available) return <TableCell key={c.sellerId} className="text-right text-muted-foreground">—</TableCell>;
        return <TableCell key={c.sellerId} className="text-right"><div className="min-w-24">{canEdit ? <Input aria-label={`Quota de ${name} em ${labelMonth(v.month)}`} type="number" min="0" step="1" disabled={saving || loading || !!loadError} className={`h-8 text-right ${c.edited ? 'border-primary' : ''}`} value={edits[quotaKey(v.month,c.sellerId)] ?? (c.value == null ? '' : String(c.value))} onChange={e=>setEdits(prev=>({...prev,[quotaKey(v.month,c.sellerId)]:e.target.value}))}/> : money(c.value)}<span className="text-[10px] text-muted-foreground">{c.isHire ? (c.edited ? 'ajuste não salvo' : c.value == null ? 'informe a quota' : 'contratação prevista') : `${c.edited ? 'ajuste não salvo' : c.isManual ? 'manual' : 'automático'} · Realizado: ${money(c.realized)}`}</span></div></TableCell>;
      })}<TableCell className="text-right tabular-nums">{money(v.total)}</TableCell><TableCell className="text-right tabular-nums">{money(annualRows[i].newMrrTarget)}</TableCell><TableCell className={`text-right tabular-nums ${annualRows[i].newMrrTarget != null && Math.abs(v.total-v.target)>1 ? 'text-destructive' : ''}`}>{annualRows[i].newMrrTarget == null ? '—' : money(v.total-v.target)}</TableCell></TableRow>)}
      <TableRow className="font-semibold bg-muted/30"><TableCell>Total do ano</TableCell>{columns.map(s=><TableCell key={s.id} className="text-right">{money(view.reduce((a,v)=>a+(v.cells.find(c=>c.sellerId===s.id)?.value||0),0))}</TableCell>)}<TableCell className="text-right">{money(annualTotal)}</TableCell><TableCell className="text-right">{money(annualTarget)}</TableCell><TableCell className="text-right">{annualTarget == null ? '—' : money(annualTotal-annualTarget)}</TableCell></TableRow>
    </TableBody></Table></div>
    {issues.length > 0 && <p role="alert" className="text-destructive text-sm">Informe a quota do novo vendedor antes de salvar (pode ser zero): {issues.map(i => labelMonth(i.month)).join(' · ')}.</p>}
    {short.length > 0 && <p role="status" aria-label="Distribuição incompleta" className="text-sm rounded-lg border border-destructive/40 p-3">Atenção: a distribuição não fechou 100% do alvo em {short.map(i => `${labelMonth(i.month)} (faltam ${money(-i.diff)})`).join(' · ')}. Você pode salvar assim mesmo, mas o que faltar nesses meses pode pesar a meta em outros meses do ano.</p>}
    {excess.length > 0 && <p role="status" className="text-sm text-muted-foreground rounded-lg border p-3">Aviso: as quotas excedem o alvo do plano em {excess.map(i => `${labelMonth(i.month)} (+${money(i.diff)})`).join(' · ')}. Você pode salvar assim mesmo.</p>}
    {assumptionsBlock && <p role="alert" className="text-destructive text-sm">Salve as premissas antes de salvar as quotas: o calendário de contratações em tela ainda não foi gravado.</p>}
    {invalid && <p role="alert" className="text-destructive text-sm">Informe quotas válidas, não negativas. Campos vazios não são salvos.</p>}
    {canEdit && <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={!dirty || saving} onClick={()=>setEdits({})}>Descartar ajustes</Button><Button disabled={!dirty || invalid || saving || loading || !!loadError || issues.length > 0 || assumptionsBlock} onClick={save}>{saving ? 'Salvando...' : 'Salvar quotas do ano'}</Button></div>}
    <p className="text-xs text-muted-foreground">Rateio automático usa o histórico anterior ao início do plano, na janela selecionada. Quotas manuais salvas permanecem; sem histórico, ajuste manualmente. Diferença = distribuído − alvo do plano. Descarte ou salve os ajustes antes de trocar de ano.</p>
  </CardContent></Card>
  </div>;
}
