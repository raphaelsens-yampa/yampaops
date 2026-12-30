import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Pencil } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip as ReTooltip, CartesianGrid, Legend } from "recharts";
import { type PlanRow } from "@/lib/commercialPlan";
import { useSearchParams } from "react-router-dom";
import { MRR_COLUMNS, SUMMARY_BLOCKS, mrrBreakdownTotals, planMrrBreakdown, type MarketingActuals, type MrrView } from "@/lib/planMrrBreakdown";
import type { AnnualSettings } from "@/lib/commercialTopDown";
import type { CampaignBenchmarks } from "@/lib/campaignBenchmarks";
import type { CommercialPlanMonthRow } from "@/hooks/useCommercialPlan";

const MONTHS_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function monthLabel(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS_SHORT[(m || 1) - 1]}/${String(y).slice(2)}`;
}

const fmtBRL = (v: number | null | undefined) =>
  v == null ? "—" : `R$ ${Math.round(v).toLocaleString("pt-BR")}`;
const fmtRate = (v: number | null | undefined) =>
  v == null ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
const fmtPct = (v: number | null | undefined) =>
  v == null ? "—" : `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`;

interface Props {
  rows: PlanRow[];
  settings: AnnualSettings;
  benchmarks: CampaignBenchmarks | null;
  actuals: MarketingActuals;
  actualsLoading?: boolean;
  actualsError?: boolean;
  annual?: boolean;
  loading: boolean;
  canEdit: boolean;
  onSave: (yearMonth: string, patch: Partial<CommercialPlanMonthRow>) => Promise<void>;
}

export function PlanMrrBridge({ rows, settings, benchmarks, actuals, actualsLoading, actualsError, annual = true, loading, canEdit, onSave }: Props) {
  const today = useMemo(() => monthKeyOfToday(), []);
  const [editing, setEditing] = useState<PlanRow | null>(null);
  const [form, setForm] = useState({ newMrr: "", upsell: "", churnMrr: "", deals: "", ativos: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const [params, setParams] = useSearchParams();
  const views: Array<[MrrView, string]> = [['resumo', 'Resumo'], ['marketing', 'Marketing'], ['receita', 'Receita'], ['saidas', 'Saídas e resultado'], ['completa', 'Completa']];
  const selected = params.get('mrrView') ?? localStorage.getItem('planning-mrr-view') ?? 'resumo';
  const view = views.some(([key]) => key === selected) ? selected : 'resumo';
  const summaryBlocks = SUMMARY_BLOCKS.map(([key, label]) => [key, view === 'resumo' && key === 'trial' ? 'Novos Pagantes (sem campanha)' : label] as const);
  const choose = (v: MrrView) => { localStorage.setItem('planning-mrr-view', v); setParams(p => { p.set('mrrView', v); return p; }, { replace: true }); };
  const breakdown = useMemo(() => planMrrBreakdown(rows, settings, benchmarks, actuals, annual), [rows, settings, benchmarks, actuals, annual]);
  const totals = useMemo(() => mrrBreakdownTotals(breakdown), [breakdown]);
  const columns = MRR_COLUMNS.filter(c => view === 'completa' || c.view === view);
  const groups: Array<{label: string; count: number}> = [];
  columns.forEach(c => { if (groups.at(-1)?.label === c.group) groups.at(-1)!.count++; else groups.push({label: c.group, count: 1}); });
  const format = (v: number | null | undefined, unit = 'money') => unit === 'money' ? fmtBRL(v) : unit === 'pct' ? fmtRate(v) : v == null ? '—' : Math.round(v).toLocaleString('pt-BR');
  const chartData = useMemo(
    () =>
      rows.map((r) => ({
        mes: monthLabel(r.yearMonth),
        previsto: r.mrrEnd,
        realizado: r.realized?.totalMrr ?? null,
      })),
    [rows],
  );

  function openEdit(row: PlanRow) {
    const overrideRow = null;
    void overrideRow;
    setEditing(row);
    setForm({
      newMrr: row.source === "override" && row.newMrrTarget != null ? String(Math.round(row.newMrrTarget)) : "",
      upsell: row.upsellTarget != null ? String(Math.round(row.upsellTarget)) : "",
      churnMrr: row.source === "override" && row.churnMrrTarget != null ? String(Math.round(row.churnMrrTarget)) : "",
      deals: row.source === "override" && row.dealsTarget != null ? String(row.dealsTarget) : "",
      ativos: row.source === "override" && row.ativosTarget != null ? String(row.ativosTarget) : "",
      notes: "",
    });
  }

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    try {
      const n = (v: string) => (v.trim() === "" ? null : Number(v.replace(/\./g, "").replace(",", ".")));
      await onSave(editing.yearMonth, {
        target_new_mrr: n(form.newMrr),
        target_upsell_mrr: n(form.upsell),
        target_churn_mrr: n(form.churnMrr),
        target_deals: form.deals.trim() === "" ? null : Number(form.deals),
        target_ativos: form.ativos.trim() === "" ? null : Number(form.ativos),
        notes: form.notes.trim() === "" ? null : form.notes,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card data-testid="plan-mrr-bridge">
      <CardContent className="pt-6 space-y-4">
        <div>
          <h3 className="font-heading font-semibold text-base">Plano de MRR (bridge mensal)</h3>
          <p className="text-sm text-muted-foreground">
            New MRR = Campanhas + {view === 'resumo' ? 'Novos Pagantes (sem campanha)' : 'Freetrials'} + Recuperação + Cross-sell + Parcerias.
            Net MRR = New MRR + Upsell − Churn MRR − Downsell. Meses fechados mantêm o total oficial do Metabase.
          </p>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
              <ReTooltip formatter={(v: any) => fmtBRL(Number(v))} />
              <Legend />
              <Line type="monotone" dataKey="previsto" name="MRR previsto" stroke="#01B8E0" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="realizado" name="MRR realizado" stroke="#F59E0B" strokeWidth={2} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {summaryBlocks.map(([key, label]) => <div key={key} className="rounded-lg border bg-muted/20 p-3">
            <p className="text-xs font-semibold text-muted-foreground">{label} · ano</p>
            <p className="text-lg font-semibold tabular-nums mt-1">{fmtBRL(totals[key + 'Target'])}</p>
            <p className="text-xs mt-1">Real. {fmtBRL(totals[key + 'Real'])}</p>
            <p className="text-xs text-muted-foreground">Ating. {fmtPct(totals[key + 'Real'] != null && totals[key + 'Target'] > 0 ? totals[key + 'Real'] / totals[key + 'Target'] : null)}</p>
          </div>)}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Visões do Plano de MRR">
          {views.map(([v, label]) => <Button key={v} size="sm" variant={view === v ? 'default' : 'outline'} aria-pressed={view === v} onClick={() => choose(v)}>{label}</Button>)}
        </div>
        <p className="text-xs text-muted-foreground">Alvo e Real. ficam juntos. Recuperação e Cross-sell estão abertos, sem somar duas vezes no New MRR. Parcerias = 4blue e outros.</p>
        {actualsLoading && <p className="text-sm text-muted-foreground">Carregando realizados por operação...</p>}
        {actualsError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar os realizados de Marketing, Cross-sell e Parcerias. Esses campos estão indisponíveis.</p>}
        {breakdown.some(r => r.difference != null && Math.abs(r.difference) > 0.01) && <p role="status" className="text-xs text-muted-foreground">Diferença entre a abertura paga e o New MRR oficial: {breakdown.filter(r => r.difference != null && Math.abs(r.difference) > 0.01).map(r => `${monthLabel(r.month)}: ${fmtBRL(r.difference)}`).join('; ')}. Não atribuída a nenhuma origem.</p>}
        <div className={`max-h-[620px] rounded-lg border [&>div]:overflow-visible ${view === 'resumo' ? 'overflow-y-auto' : 'overflow-auto'}`}>
          <Table aria-label="Plano de MRR por operação" className={view === 'resumo' ? 'table-fixed text-[11px] lg:text-xs max-xl:block' : 'text-xs whitespace-nowrap'}>
            <TableHeader className={`sticky top-0 z-20 bg-card ${view === 'resumo' ? 'max-xl:hidden' : ''}`}>
              <TableRow>
                <TableHead rowSpan={view === 'resumo' ? 1 : 2} className={`sticky left-0 z-30 bg-card ${view === 'resumo' ? 'w-14 px-1' : 'w-20'}`}>Mês</TableHead>
                {view === 'resumo' ? summaryBlocks.map(([key, label]) => <TableHead className="text-right px-1 break-words" key={key}>{label}</TableHead>) : groups.map((g, i) => <TableHead colSpan={g.count} key={i} className="text-center bg-primary/10 text-foreground border-l">{g.label}</TableHead>)}
                {canEdit && <TableHead rowSpan={view === 'resumo' ? 1 : 2} className={view === 'resumo' ? 'w-8 px-0' : 'w-10'} />}
              </TableRow>
              {view !== 'resumo' && <TableRow>{columns.map(c => <TableHead key={c.key} className="text-right">{c.label}</TableHead>)}</TableRow>}
            </TableHeader>
            <TableBody className={view === 'resumo' ? 'max-xl:block' : ''}>
              {loading && <TableRow><TableCell colSpan={columns.length + 2}>Carregando plano...</TableCell></TableRow>}
              {!loading && breakdown.map((b, i) => <TableRow key={b.month} className={`${b.month === today ? 'bg-muted/40' : ''} ${view === 'resumo' ? 'max-xl:grid max-xl:grid-cols-2 max-xl:relative max-xl:p-2' : ''}`}>
                <TableCell className={`sticky left-0 z-10 bg-card font-medium px-2 ${view === 'resumo' ? 'max-xl:static max-xl:col-span-2 max-xl:block max-xl:text-sm' : ''}`}>{monthLabel(b.month)}</TableCell>
                {view === 'resumo' ? summaryBlocks.map(([key, label]) => <TableCell key={key} className="text-right tabular-nums px-1 py-3 max-xl:block max-xl:text-left max-xl:px-2">
                  <span className="xl:hidden block font-semibold mb-1">{label}</span>
                  <div className="whitespace-nowrap">{fmtBRL(b.values[key + 'Target'])}</div><div className="text-muted-foreground mt-1"><span className="block">Real.</span><span className="whitespace-nowrap">{fmtBRL(b.values[key + 'Real'])}</span></div>
                </TableCell>) : columns.map(c => <TableCell key={c.key} className="text-right tabular-nums">{format(b.values[c.key], c.unit)}</TableCell>)}
                {canEdit && <TableCell className={view === 'resumo' ? 'px-0 max-xl:absolute max-xl:right-2 max-xl:top-2' : ''}><Button variant="ghost" size="sm" className={view === 'resumo' ? 'w-7 px-0' : ''} onClick={() => openEdit(rows[i])} aria-label={`Editar plano de ${monthLabel(b.month)}`}><Pencil className="h-4 w-4" /></Button></TableCell>}
              </TableRow>)}
              <TableRow className={`bg-muted text-foreground font-bold ${view === 'resumo' ? 'max-xl:grid max-xl:grid-cols-2 max-xl:p-2' : ''}`}>
                <TableCell className={`sticky left-0 z-10 bg-muted px-2 ${view === 'resumo' ? 'max-xl:static max-xl:col-span-2 max-xl:block' : ''}`}>Total do ano</TableCell>
                {view === 'resumo' ? summaryBlocks.map(([key, label]) => <TableCell className="text-right tabular-nums px-1 max-xl:block max-xl:text-left max-xl:px-2" key={key}><span className="xl:hidden block mb-1">{label}</span><div className="whitespace-nowrap">{fmtBRL(totals[key + 'Target'])}</div><div className="mt-1"><span className="block">Real.</span><span className="whitespace-nowrap">{fmtBRL(totals[key + 'Real'])}</span></div></TableCell>) : columns.map(c => <TableCell key={c.key} className="text-right tabular-nums">{format(totals[c.key], c.unit)}</TableCell>)}
                {canEdit && <TableCell />}
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">Totais: soma de fluxos e volumes; médias dos percentuais disponíveis; MRR fim é o último mês disponível. Real. conversão compara vendas e entradas do mesmo mês, não uma safra. Leads realizados vêm do Histórico de Campanhas; Freetrials são iniciados no mês. Sem registro = —.</p>

        <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Plano de {editing ? monthLabel(editing.yearMonth) : ""}</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Deixe um campo vazio para manter o valor calculado pela base de crescimento.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="plan-new-mrr">New MRR (R$)</Label>
                <Input id="plan-new-mrr" inputMode="decimal" value={form.newMrr} onChange={(e) => setForm({ ...form, newMrr: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-upsell">Upsell (R$, dentro das entradas totais)</Label>
                <Input id="plan-upsell" inputMode="decimal" value={form.upsell} onChange={(e) => setForm({ ...form, upsell: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-churn-mrr">Churn MRR (R$)</Label>
                <Input id="plan-churn-mrr" inputMode="decimal" value={form.churnMrr} onChange={(e) => setForm({ ...form, churnMrr: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-deals">Deals alvo</Label>
                <Input id="plan-deals" inputMode="numeric" value={form.deals} onChange={(e) => setForm({ ...form, deals: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-ativos">Ativos pagantes</Label>
                <Input id="plan-ativos" inputMode="numeric" value={form.ativos} onChange={(e) => setForm({ ...form, ativos: e.target.value })} />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="plan-notes">Observação</Label>
                <Textarea id="plan-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={saving}>{saving ? "Salvando..." : "Salvar plano"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

export function monthKeyOfToday(): string {
  const d = new Date();
  return d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }).slice(0, 7);
}
