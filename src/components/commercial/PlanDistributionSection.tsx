import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ORIGIN_KINDS, ORIGIN_LABEL, planDistribution, planPieData, type OriginSale } from "@/lib/commercialOriginReport";

const COLORS = ["hsl(var(--chart-logo))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--chart-cx))", "hsl(var(--chart-finance))", "hsl(var(--chart-partner))", "hsl(var(--muted-foreground))"];
const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const pct = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function PlanDistributionSection({ sales, monthly, currentMonth, year }: {
  sales: OriginSale[]; monthly: Map<string, Map<string, number>>; currentMonth: string; year: number;
}) {
  const [metric, setMetric] = useState<"count" | "mrr">("count");
  const rows = useMemo(() => planDistribution(sales, monthly, currentMonth), [sales, monthly, currentMonth]);
  return (
    <section className="space-y-4 border-t border-border pt-6" aria-label="Distribuição de planos vendidos">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold">Planos vendidos · {year}</h2>
        <ToggleGroup type="single" value={metric} onValueChange={(v) => { if (v === "count" || v === "mrr") setMetric(v); }} aria-label="Métrica dos gráficos">
          <ToggleGroupItem value="count" aria-label="Quantidade">Quantidade</ToggleGroupItem>
          <ToggleGroupItem value="mrr" aria-label="MRR">MRR</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {ORIGIN_KINDS.map((kind) => {
          const series = planPieData(rows.filter((r) => r.kind === kind), metric);
          const total = series.reduce((sum, r) => sum + r.value, 0);
          return (
            <div key={kind} className="min-w-0 space-y-2">
              <h3 className="text-center text-sm font-semibold">{ORIGIN_LABEL[kind]}</h3>
              <p className="text-center text-xs text-muted-foreground">{metric === "mrr" ? money(total) : `${total} vendas`}</p>
              <div className="h-52" role="img" aria-label={`Distribuição de ${metric === "mrr" ? "MRR" : "quantidade"} por plano — ${ORIGIN_LABEL[kind]}`}>
                {total > 0 ? <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={series} dataKey="value" nameKey="name" outerRadius="85%" isAnimationActive={false} stroke="hsl(var(--background))" strokeWidth={2}>
                      {series.map((r, i) => <Cell key={r.name} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={({ active, payload }) => {
                      const point = payload?.[0];
                      if (!active || !point) return null;
                      const value = Number(point.value);
                      return <div className="rounded-md border border-border bg-popover p-2 text-xs text-popover-foreground shadow-md">{point.name}: {metric === "mrr" ? money(value) : value} · {pct(value / total * 100)}</div>;
                    }} />
                  </PieChart>
                </ResponsiveContainer> : <p className="flex h-full items-center justify-center text-sm text-muted-foreground">Sem vendas no período</p>}
              </div>
              <ul className="space-y-1 text-xs">
                {series.map((r, i) => <li key={r.name} className="flex items-start justify-between gap-2">
                  <span className="flex min-w-0 items-start gap-1.5"><svg width="10" height="10" className="mt-0.5 shrink-0" aria-hidden="true"><rect width="10" height="10" rx="2" fill={COLORS[i % COLORS.length]} /></svg><span className="break-words">{r.name}</span></span>
                  <span className="shrink-0 tabular-nums">{pct(r.value / total * 100)}</span>
                </li>)}
              </ul>
            </div>
          );
        })}
      </div>
      {ORIGIN_KINDS.map((kind) => {
        const group = rows.filter((r) => r.kind === kind);
        const total = group.reduce((a, r) => ({ count: a.count + r.count, mrr: a.mrr + r.mrr, active: a.active + r.active }), { count: 0, mrr: 0, active: 0 });
        return <div key={kind} className="rounded-md border border-border">
          <h3 className="border-b border-border bg-muted/50 px-3 py-2 text-sm font-semibold">{ORIGIN_LABEL[kind]}</h3>
          <Table className="table-fixed text-xs lg:text-sm [&_th]:px-2 [&_td]:p-2">
            <colgroup><col className="w-[36%]" /><col className="w-[13%]" /><col className="w-[23%]" /><col className="w-[14%]" /><col className="w-[14%]" /></colgroup>
            <TableHeader><TableRow><TableHead className="text-left">Plano vendido</TableHead><TableHead className="text-right">Qtd.</TableHead><TableHead className="text-right">MRR vendido</TableHead><TableHead className="text-right">Ativos</TableHead><TableHead className="text-right">% Ativo</TableHead></TableRow></TableHeader>
            <TableBody>
              {group.map((r) => <TableRow key={r.plan}><TableCell className="break-words font-medium">{r.plan}</TableCell><TableCell className="text-right tabular-nums">{r.count}</TableCell><TableCell className="text-right tabular-nums">{money(r.mrr)}</TableCell><TableCell className="text-right tabular-nums">{r.active}</TableCell><TableCell className="text-right tabular-nums">{pct(r.active / r.count * 100)}</TableCell></TableRow>)}
              <TableRow className="bg-muted/50 font-semibold"><TableCell>Total</TableCell><TableCell className="text-right tabular-nums">{total.count}</TableCell><TableCell className="text-right tabular-nums">{money(total.mrr)}</TableCell><TableCell className="text-right tabular-nums">{total.active}</TableCell><TableCell className="text-right tabular-nums">{total.count ? pct(total.active / total.count * 100) : "—"}</TableCell></TableRow>
            </TableBody>
          </Table>
        </div>;
      })}
    </section>
  );
}