import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { Download, Layers } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PlanRow } from '@/lib/commercialPlan';
import type { SellerLite } from '@/hooks/useCommercialPlan';
import { ORIGIN_LABELS, type AnnualSettings } from '@/lib/commercialTopDown';
import { PLAN_FAMILY_NAMES, planColor } from '@/lib/planFamilies';
import { AREA_ORIGIN_INDEXES, planGoalMonths, planQuantity, sellerPlanGoals } from '@/lib/planGoalDistribution';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const labelMonth = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]}/${ym.slice(2, 4)}`;
const money = (v: number | null | undefined) => (v == null ? '—' : `R$ ${(Math.round(v) || 0).toLocaleString('pt-BR')}`);
const add = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] || 0));
const zeros = () => PLAN_FAMILY_NAMES.map(() => 0);
type View = 'plano' | 'origem' | 'vendedor';
interface QuotaMonth { month: string; total: number; cells: Array<{ sellerId: string; value: number }> }
interface Props {
  annualRows: PlanRow[];
  quotaView: QuotaMonth[];
  settings: AnnualSettings;
  sellers: SellerLite[];
  year: string;
  mixSuggested: boolean;
  assumptionsDirty: boolean;
}

export function PlanGoalDistribution({ annualRows, quotaView, settings, sellers, year, mixSuggested, assumptionsDirty }: Props) {
  const [view, setView] = useState<View>('plano');
  const [period, setPeriod] = useState('ano');
  const months = useMemo(() => planGoalMonths(annualRows, settings), [annualRows, settings]);
  const tickets = settings.planTickets;
  const available = months.filter((m): m is NonNullable<typeof m> => m != null);
  const inPeriod = available.filter((m) => period === 'ano' || m.month === period);

  const yearPlans = available.reduce((a, m) => add(a, m.plans), zeros());
  const yearArea = available.reduce((a, m) => a + m.area, 0);
  const yearQuotas = quotaView.filter((q) => available.some((m) => m.month === q.month)).reduce((a, q) => a + q.total, 0);
  const yearFourBlue = available.reduce((a, m) => a + (m.split[5] || 0), 0);
  const gap = yearQuotas - yearArea;

  const matrix = inPeriod.reduce((acc, m) => acc.map((row, i) => add(row, m.matrix[i])), AREA_ORIGIN_INDEXES.map(zeros));
  const sellerRows = useMemo(() => {
    const totals = new Map(sellers.map((s) => [s.id, { plans: zeros(), quota: 0 }]));
    for (const m of inPeriod) {
      const quotas = quotaView.find((q) => q.month === m.month)?.cells.filter((c) => totals.has(c.sellerId)) ?? [];
      for (const goal of sellerPlanGoals(m.plans, quotas)) {
        const row = totals.get(goal.sellerId)!;
        row.plans = add(row.plans, goal.plans);
        row.quota += quotas.find((q) => q.sellerId === goal.sellerId)?.value || 0;
      }
    }
    return sellers.map((s) => ({ seller: s, ...totals.get(s.id)! }));
  }, [inPeriod, quotaView, sellers]);

  const qty = (mrr: number, plan: number) => planQuantity(mrr, tickets?.[plan]);
  const cell = (mrr: number, plan: number, key: string | number) => <TableCell key={key} className="text-right tabular-nums">
    {money(mrr)}<span className="block text-[10px] text-muted-foreground">{qty(mrr, plan) == null ? '—' : `${qty(mrr, plan)} ${qty(mrr, plan) === 1 ? "venda" : "vendas"}`}</span>
  </TableCell>;
  const planHeads = PLAN_FAMILY_NAMES.map((name) => <TableHead key={name} className="text-right whitespace-nowrap"><span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: planColor(name) }} />{name}</TableHead>);
  const total = (list: number[]) => list.reduce((a, b) => a + b, 0);

  function exportExcel() {
    const wb = XLSX.utils.book_new();
    const round = (v: number) => Math.round(v);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(available.map((m) => ({ Mês: labelMonth(m.month), ...Object.fromEntries(PLAN_FAMILY_NAMES.flatMap((n, i) => [[`${n} (MRR)`, round(m.plans[i])], [`${n} (vendas)`, qty(m.plans[i], i) ?? '']])), 'Meta da área': round(m.area) }))), 'Plano x mês');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(available.flatMap((m) => AREA_ORIGIN_INDEXES.map((o, i) => ({ Mês: labelMonth(m.month), Origem: ORIGIN_LABELS[o], ...Object.fromEntries(PLAN_FAMILY_NAMES.map((n, p) => [n, round(m.matrix[i][p])])), Total: round(total(m.matrix[i])) })))), 'Origem x plano');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(available.flatMap((m) => {
      const quotas = quotaView.find((q) => q.month === m.month)?.cells ?? [];
      return sellerPlanGoals(m.plans, quotas).map((g) => ({ Mês: labelMonth(m.month), Vendedor: sellers.find((s) => s.id === g.sellerId)?.name ?? g.sellerId, ...Object.fromEntries(PLAN_FAMILY_NAMES.map((n, p) => [n, round(g.plans[p])])), 'Meta da área': round(g.total), 'Quota do mês': round(quotas.find((q) => q.sellerId === g.sellerId)?.value || 0) }));
    })), 'Vendedor x mês');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `meta_area_por_plano_${year}.xlsx`);
  }

  return <Card><CardContent className="pt-6 space-y-4">
    <div className="flex flex-wrap justify-between gap-3">
      <div>
        <h3 className="font-heading font-semibold text-base flex items-center gap-2"><Layers className="h-4 w-4 text-primary" />Meta da área por plano e vendedor · {year}</h3>
        <p className="text-sm text-muted-foreground">Meta da área = Novo com e sem campanha, Recuperações, Upsell e Cross-sell. A Origem Parcerias (4blue e outros) fica fora. Não altera as metas oficiais.</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Select value={view} onValueChange={(v) => setView(v as View)}>
          <SelectTrigger aria-label="Visão da meta por plano" className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="plano">Por plano × mês</SelectItem><SelectItem value="origem">Por origem × plano</SelectItem><SelectItem value="vendedor">Por vendedor × mês</SelectItem></SelectContent>
        </Select>
        {view !== 'plano' && <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger aria-label="Período da meta por plano" className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="ano">Ano inteiro</SelectItem>{available.map((m) => <SelectItem key={m.month} value={m.month}>{labelMonth(m.month)}</SelectItem>)}</SelectContent>
        </Select>}
        <Button variant="outline" onClick={exportExcel} disabled={!available.length}><Download className="h-4 w-4 mr-2" />Exportar Excel</Button>
      </div>
    </div>
    <div className="flex flex-wrap gap-2">
      {mixSuggested && <Badge variant="outline">Mix de planos sugerido pelo histórico de 2026, ainda não salvo</Badge>}
      {assumptionsDirty && <Badge variant="outline">Simulação com premissas não salvas</Badge>}
    </div>
    {!available.length ? <p className="text-sm text-muted-foreground rounded-lg border p-4">Sem distribuição para {year}: informe o mix de planos em Premissas → Mix de planos da área e confira se o plano do ano tem New MRR e campanha válidos.</p> : <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" role="status" aria-label="Conferência da meta da área">
        {[['Meta da área no ano', money(yearArea)], ['Distribuído por plano', money(total(yearPlans))], ['Quotas dos vendedores', money(yearQuotas)], ['Quotas − meta da área', money(gap)]].map(([title, value], i) => <div key={title} className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className={`text-lg font-semibold tabular-nums ${i === 3 && Math.abs(gap) > 1 ? 'text-destructive' : ''}`}>{value}</p>
        </div>)}
      </div>
      {Math.abs(gap) > 1 && <p className="text-xs text-muted-foreground">As quotas somam o New MRR que você distribuiu aos vendedores; a Origem Parcerias (4blue e outros) do plano é {money(yearFourBlue)} no ano. Para as quotas baterem com a meta da área, ajuste-as em Quotas por vendedor.</p>}
      <div className="overflow-x-auto">
        {view === 'plano' && <Table aria-label="Meta da área por plano e mês"><TableHeader><TableRow><TableHead>Mês</TableHead>{planHeads}<TableHead className="text-right">Meta da área</TableHead></TableRow></TableHeader><TableBody>
          {annualRows.map((r, i) => { const m = months[i]; return <TableRow key={r.yearMonth}>
            <TableCell className="font-medium whitespace-nowrap">{labelMonth(r.yearMonth)}{settings.campaignByMonth?.[Number(r.yearMonth.slice(5)) - 1] === false && <span className="block text-[10px] text-muted-foreground">sem campanha</span>}</TableCell>
            {m ? m.plans.map((v, p) => cell(v, p, p)) : PLAN_FAMILY_NAMES.map((n) => <TableCell key={n} className="text-right">—</TableCell>)}
            <TableCell className="text-right font-semibold tabular-nums">{money(m?.area)}</TableCell>
          </TableRow>; })}
          <TableRow className="font-semibold bg-muted/30"><TableCell>Total do ano</TableCell>{yearPlans.map((v, p) => cell(v, p, p))}<TableCell className="text-right tabular-nums">{money(yearArea)}</TableCell></TableRow>
        </TableBody></Table>}
        {view === 'origem' && <Table aria-label="Meta da área por origem e plano"><TableHeader><TableRow><TableHead>Origem</TableHead>{planHeads}<TableHead className="text-right">Total</TableHead></TableRow></TableHeader><TableBody>
          {AREA_ORIGIN_INDEXES.map((o, i) => <TableRow key={o}><TableCell className="font-medium whitespace-nowrap">{ORIGIN_LABELS[o]}</TableCell>{matrix[i].map((v, p) => cell(v, p, p))}<TableCell className="text-right font-semibold tabular-nums">{money(total(matrix[i]))}</TableCell></TableRow>)}
          <TableRow className="font-semibold bg-muted/30"><TableCell>Total</TableCell>{PLAN_FAMILY_NAMES.map((_, p) => cell(total(matrix.map((row) => row[p])), p, p))}<TableCell className="text-right tabular-nums">{money(total(matrix.map(total)))}</TableCell></TableRow>
        </TableBody></Table>}
        {view === 'vendedor' && <Table aria-label="Meta da área por vendedor e plano"><TableHeader><TableRow><TableHead>Vendedor</TableHead>{planHeads}<TableHead className="text-right">Meta da área</TableHead><TableHead className="text-right">Quota</TableHead></TableRow></TableHeader><TableBody>
          {sellerRows.map((row) => <TableRow key={row.seller.id}><TableCell className="font-medium whitespace-nowrap">{row.seller.name}</TableCell>{row.plans.map((v, p) => cell(v, p, p))}<TableCell className="text-right font-semibold tabular-nums">{money(total(row.plans))}</TableCell><TableCell className="text-right tabular-nums">{money(row.quota)}</TableCell></TableRow>)}
          {!sellerRows.length && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Nenhum vendedor habilitado nas Premissas.</TableCell></TableRow>}
          {sellerRows.length > 0 && <TableRow className="font-semibold bg-muted/30"><TableCell>Total</TableCell>{PLAN_FAMILY_NAMES.map((_, p) => cell(total(sellerRows.map((r) => r.plans[p])), p, p))}<TableCell className="text-right tabular-nums">{money(total(sellerRows.map((r) => total(r.plans))))}</TableCell><TableCell className="text-right tabular-nums">{money(total(sellerRows.map((r) => r.quota)))}</TableCell></TableRow>}
        </TableBody></Table>}
      </div>
      <p className="text-xs text-muted-foreground">Cross-sell entra inteiro em Time Financeiro; as demais origens seguem o mix de planos do mês. Meses sem campanha têm a meta redistribuída pelas outras origens. Por vendedor, cada plano é rateado pela participação nas quotas do mês (divisão igual quando não há quota). Vendas = MRR ÷ ticket do plano; sem ticket, não há quantidade.</p>
    </>}
  </CardContent></Card>;
}
