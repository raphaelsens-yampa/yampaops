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
import { annualQuotaView, bulkQuotaEdits, quotaKey } from "@/lib/annualQuotas";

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
}

export function QuotasPanel({ sellers, historyByMonth, rows, savedQuotas, currentMonth, canEdit, onOpenMonth, onSave, windowMonths: sharedWindow, onWindowMonthsChange, assumptionsDirty = false, settings, planMixSuggested = false }: Props) {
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
  const view = useMemo(() => annualQuotaView(annualRows, sellers, savedQuotas, historyByMonth, currentMonth, windowMonths, edits), [annualRows, sellers, savedQuotas, historyByMonth, currentMonth, windowMonths, edits]);
  const dirty = Object.keys(edits).length > 0;
  const invalid = Object.values(edits).some(v => v.trim() === '' || !Number.isFinite(Number(v)) || Number(v) < 0);
  const annualTotal = view.reduce((a,v) => a+v.total,0);
  const annualTarget = annualRows.some(r => r.newMrrTarget == null) ? null : view.reduce((a,v) => a+v.target,0);
  function applyBulk() {
    try {
      setEdits(bulkQuotaEdits(edits, view.map(v => v.month), bulkSeller === 'all' ? sellers.map(s => s.id) : [bulkSeller], `${year}-${bulkFrom}`, `${year}-${bulkTo}`, bulkValue));
    } catch(e) { toast.error(e instanceof Error ? e.message : "Revise a edição em massa."); }
  }
  async function save() {
    if (!canEdit || invalid || loading || loadError) return;
    setSaving(true);
    try {
      const payload = view.flatMap(v => v.cells.filter(c => c.edited).map(c => ({year_month:`${v.month}-01`, seller_id:c.sellerId, quota_new_mrr:Math.round(c.value), weight:c.weight, is_manual:true})));
      await onSave(payload);
      setEdits({});
      toast.success("Quotas salvas para todos os meses ajustados.");
    } catch(e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar. Seus ajustes continuam em tela."); }
    finally { setSaving(false); }
  }
  const monthSelect = (value: string, change: (v:string)=>void, label: string) => <Select value={value} onValueChange={change}><SelectTrigger aria-label={label} className="w-28"><SelectValue/></SelectTrigger><SelectContent>{MONTHS.map((m,i) => <SelectItem key={m} value={String(i+1).padStart(2,'0')}>{m}</SelectItem>)}</SelectContent></Select>;
  return <div className="space-y-6">
  {settings && <PlanGoalDistribution annualRows={annualRows} quotaView={view} settings={settings} sellers={sellers} year={year} mixSuggested={planMixSuggested} assumptionsDirty={assumptionsDirty} />}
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
        <div><Label className="text-xs">Vendedor</Label><Select value={bulkSeller} onValueChange={setBulkSeller}><SelectTrigger aria-label="Vendedor da edição em massa" className="w-48"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todos os vendedores</SelectItem>{sellers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
        <div><Label className="text-xs">De</Label>{monthSelect(bulkFrom,setBulkFrom,"Mês inicial da edição")}</div>
        <div><Label className="text-xs">Até</Label>{monthSelect(bulkTo,setBulkTo,"Mês final da edição")}</div>
        <div><Label htmlFor="bulk-quota" className="text-xs">Quota mensal (R$)</Label><Input id="bulk-quota" type="number" min="0" className="w-36" value={bulkValue} onChange={e=>setBulkValue(e.target.value)} /></div>
        <Button variant="outline" onClick={applyBulk} disabled={saving || loading || !!loadError || !sellers.length}>Aplicar aos meses</Button>
      </div><p className="text-xs text-muted-foreground">Substitui o valor nos meses escolhidos para o vendedor selecionado (ou todos). Não grava até clicar em Salvar quotas do ano.</p>
    </div>}
    <div className="overflow-x-auto"><Table aria-label="Quotas anuais por vendedor"><TableHeader><TableRow><TableHead>Mês</TableHead>{sellers.map(s=><TableHead key={s.id} className="text-right">{s.name}</TableHead>)}<TableHead className="text-right">Total distribuído</TableHead><TableHead className="text-right">Alvo do plano</TableHead><TableHead className="text-right">Diferença</TableHead></TableRow></TableHeader><TableBody>
      {view.map((v,i) => <TableRow key={v.month}><TableCell className="font-medium whitespace-nowrap">{labelMonth(v.month)}</TableCell>{v.cells.map(c => {
        const name = sellers.find(s=>s.id===c.sellerId)?.name;
        return <TableCell key={c.sellerId} className="text-right"><div className="min-w-24">{canEdit ? <Input aria-label={`Quota de ${name} em ${labelMonth(v.month)}`} type="number" min="0" step="1" disabled={saving || loading || !!loadError} className={`h-8 text-right ${c.edited ? 'border-primary' : ''}`} value={edits[quotaKey(v.month,c.sellerId)] ?? String(c.value)} onChange={e=>setEdits(prev=>({...prev,[quotaKey(v.month,c.sellerId)]:e.target.value}))}/> : money(c.value)}<span className="text-[10px] text-muted-foreground">{c.edited ? 'ajuste não salvo' : c.isManual ? 'manual' : 'automático'} · Realizado: {money(c.realized)}</span></div></TableCell>;
      })}<TableCell className="text-right tabular-nums">{money(v.total)}</TableCell><TableCell className="text-right tabular-nums">{money(annualRows[i].newMrrTarget)}</TableCell><TableCell className={`text-right tabular-nums ${annualRows[i].newMrrTarget != null && Math.abs(v.total-v.target)>1 ? 'text-destructive' : ''}`}>{annualRows[i].newMrrTarget == null ? '—' : money(v.total-v.target)}</TableCell></TableRow>)}
      <TableRow className="font-semibold bg-muted/30"><TableCell>Total do ano</TableCell>{sellers.map(s=><TableCell key={s.id} className="text-right">{money(view.reduce((a,v)=>a+(v.cells.find(c=>c.sellerId===s.id)?.value||0),0))}</TableCell>)}<TableCell className="text-right">{money(annualTotal)}</TableCell><TableCell className="text-right">{money(annualTarget)}</TableCell><TableCell className="text-right">{annualTarget == null ? '—' : money(annualTotal-annualTarget)}</TableCell></TableRow>
    </TableBody></Table></div>
    {invalid && <p role="alert" className="text-destructive text-sm">Informe quotas válidas, não negativas. Campos vazios não são salvos.</p>}
    {canEdit && <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={!dirty || saving} onClick={()=>setEdits({})}>Descartar ajustes</Button><Button disabled={!dirty || invalid || saving || loading || !!loadError} onClick={save}>{saving ? 'Salvando...' : 'Salvar quotas do ano'}</Button></div>}
    <p className="text-xs text-muted-foreground">Rateio automático usa o histórico anterior ao início do plano, na janela selecionada. Quotas manuais salvas permanecem; sem histórico, ajuste manualmente. Diferença = distribuído − alvo do plano. Descarte ou salve os ajustes antes de trocar de ano.</p>
  </CardContent></Card>
  </div>;
}
