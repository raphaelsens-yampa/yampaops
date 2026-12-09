import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { PlanDistributionSection } from "@/components/commercial/PlanDistributionSection";
import { AnalyticalExportSection } from "@/components/commercial/AnalyticalExportSection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabasePaged";
import { dayKeySP } from "@/lib/stripeConversions";
import {
  ORIGIN_KINDS, ORIGIN_LABEL, activePercentage, cohortStats, hasBonusCurrentMrr, isExcludedSale, monthlyByKind, totalsByKind, type OriginSale,
} from "@/lib/commercialOriginReport";

const brl = (v: number | null | undefined) =>
  v == null || !Number.isFinite(v) ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const num = (v: number | null | undefined, d = 1) =>
  v == null || !Number.isFinite(v) ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: d });
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const monthLabel = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`;

function useOriginData(year: number) {
  return useQuery({
    queryKey: ["commercial-origin", "plans-4blue-yampa", year],
    queryFn: async () => {
      const [sales, mrr] = await Promise.all([
        fetchAllPaged<OriginSale>(() => (supabase as any).rpc("commercial_origin_plan_sales", { p_year: year }).order("sale_date").order("email").order("plan")),
        fetchAllPaged<{ email: string; year_month: string; mrr: number }>(() =>
          (supabase as any).rpc("commercial_origin_cohort_mrr", { p_year: year }).order("email").order("year_month")),
      ]);
      if (sales.error) throw new Error(sales.error);
      if (mrr.error) throw new Error(mrr.error);
      const today = dayKeySP(new Date());
      const cm = today.slice(0, 4) === String(year) ? today.slice(0, 7) : `${year}-12`;
      const monthly = new Map<string, Map<string, number>>();
      for (const r of mrr.data) {
        const inner = monthly.get(r.email) ?? new Map<string, number>();
        inner.set(String(r.year_month).slice(0, 7), Number(r.mrr));
        monthly.set(r.email, inner);
      }
      return { sales: sales.data.map((s) => ({ ...s, mrr: Number(s.mrr) })).filter((s) => !isExcludedSale(s) && !hasBonusCurrentMrr(monthly, s.email, cm)), monthly };
    },
  });
}

function NewSalesByOrigin({ year }: { year: number }) {
  const { data, isLoading, error } = useOriginData(year);
  const today = dayKeySP(new Date());
  const currentMonth = today.slice(0, 4) === String(year) ? today.slice(0, 7) : `${year}-12`;
  const sales = data?.sales ?? [];
  const totals = useMemo(() => totalsByKind(sales), [sales]);
  const months = useMemo(() => monthlyByKind(sales, year).filter((m) => m.month <= currentMonth), [sales, year, currentMonth]);
  const cohort = useMemo(() => (data ? cohortStats(sales, data.monthly, currentMonth) : null), [data, sales, currentMonth]);
  const safras = useMemo(
    () => data ? months.map((m) => ({ month: m.month, stats: cohortStats(sales.filter((s) => s.sale_date.startsWith(m.month)), data.monthly, currentMonth) })) : [],
    [data, months, sales, currentMonth],
  );
  const fallback = sales.filter((s) => s.kind !== "novo" && s.origin_source === "venda").length;
  const all = ORIGIN_KINDS.reduce((a, k) => ({ count: a.count + totals[k].count, mrr: a.mrr + totals[k].mrr }), { count: 0, mrr: 0 });

  if (isLoading) return <p className="p-6 text-sm text-muted-foreground">Carregando…</p>;
  if (error) return <p className="p-6 text-sm text-destructive">Erro ao carregar: {(error as Error).message}</p>;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Total de entradas {year}</p>
          <p className="text-xl font-bold tabular-nums">{all.count.toLocaleString("pt-BR")}</p>
          <p className="text-xs text-muted-foreground">{brl(all.mrr)} de MRR</p>
        </CardContent></Card>
        {ORIGIN_KINDS.map((k) => (
          <Card key={k}><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{ORIGIN_LABEL[k]}</p>
            <p className="text-xl font-bold tabular-nums">{totals[k].count.toLocaleString("pt-BR")}</p>
            <p className="text-xs text-muted-foreground">
              {brl(totals[k].mrr)} · {all.count ? num((totals[k].count / all.count) * 100) : "—"}% das entradas
            </p>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Mês a mês</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Mês</TableHead>
              {ORIGIN_KINDS.map((k) => <TableHead key={k} className="text-right" colSpan={2}>{ORIGIN_LABEL[k]}</TableHead>)}
              <TableHead className="text-right">Total</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {months.map((m) => (
                <TableRow key={m.month}>
                  <TableCell className="font-medium">{monthLabel(m.month)}</TableCell>
                  {ORIGIN_KINDS.map((k) => [
                    <TableCell key={`${k}-c`} className="text-right tabular-nums">{m[k].count}</TableCell>,
                    <TableCell key={`${k}-m`} className="text-right tabular-nums text-muted-foreground">{brl(m[k].mrr)}</TableCell>,
                  ])}
                  <TableCell className="text-right tabular-nums font-semibold">{ORIGIN_KINDS.reduce((a, k) => a + m[k].count, 0)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cohort por origem — LT e LTV</CardTitle>
          <p className="text-xs text-muted-foreground">
            LT = meses seguidos pagando desde o mês da entrada, pelas fotos mensais do Metabase. LTV = MRR somado nesses meses (receita realizada até {monthLabel(currentMonth)}).
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            {cohort && ORIGIN_KINDS.map((k) => (
              <div key={k} className="rounded-lg border p-4">
                <p className="text-sm font-semibold">{ORIGIN_LABEL[k]}</p>
                <dl className="mt-2 grid grid-cols-2 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">Clientes</dt><dd className="text-right tabular-nums">{cohort[k].clients}</dd>
                  <dt className="text-muted-foreground">Ainda ativos</dt><dd className="text-right tabular-nums">{cohort[k].active} ({cohort[k].clients ? num((cohort[k].active / cohort[k].clients) * 100) : "—"}%)</dd>
                  <dt className="text-muted-foreground" title="Receita mensal média por cliente nos meses observados do cohort">ARPA</dt><dd className="text-right tabular-nums">{brl(cohort[k].arpa)}</dd>
                  <dt className="text-muted-foreground">LT médio</dt><dd className="text-right tabular-nums">{num(cohort[k].avgLt)} meses</dd>
                  <dt className="text-muted-foreground">LTV médio</dt><dd className="text-right tabular-nums font-semibold">{brl(cohort[k].avgLtv)}</dd>
                  <dt className="text-muted-foreground">Receita acumulada</dt><dd className="text-right tabular-nums">{brl(cohort[k].revenue)}</dd>
                </dl>
              </div>
            ))}
          </div>
          <div className="rounded-md border border-border">
            <Table className="table-fixed text-xs lg:text-sm [&_th]:px-1.5 [&_td]:px-1.5 [&_td]:py-3">
              <colgroup>
                <col className="w-[7%]" />
                {ORIGIN_KINDS.map((k) => [
                  <col key={`${k}-n`} className="w-[7%]" />,
                  <col key={`${k}-lt`} className="w-[5%]" />,
                  <col key={`${k}-ltv`} className="w-[11%]" />,
                  <col key={`${k}-active`} className="w-[8%]" />,
                ])}
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead rowSpan={2} className="bg-muted/50">Safra</TableHead>
                  {ORIGIN_KINDS.map((k) => <TableHead key={k} className="border-l-2 border-border bg-muted/50 text-center" colSpan={4}>{ORIGIN_LABEL[k]}</TableHead>)}
                </TableRow>
                <TableRow>
                  {ORIGIN_KINDS.map((k) => [
                    <TableHead key={`${k}-n`} className="border-l-2 border-border text-right">Clientes</TableHead>,
                    <TableHead key={`${k}-lt`} className="text-right whitespace-nowrap">LT</TableHead>,
                    <TableHead key={`${k}-ltv`} className="text-right whitespace-nowrap">LTV</TableHead>,
                    <TableHead key={`${k}-active`} className="text-right">% Ativo</TableHead>,
                  ])}
                </TableRow>
              </TableHeader>
              <TableBody>
                {safras.map(({ month, stats }) => (
                  <TableRow key={month}>
                    <TableCell className="font-medium">{monthLabel(month)}</TableCell>
                    {ORIGIN_KINDS.map((k) => [
                      <TableCell key={`${k}-n`} className="border-l-2 border-border text-right tabular-nums">{stats[k].clients}</TableCell>,
                      <TableCell key={`${k}-lt`} className="text-right tabular-nums">{num(stats[k].avgLt)}</TableCell>,
                      <TableCell key={`${k}-ltv`} className="text-right tabular-nums text-muted-foreground">{brl(stats[k].avgLtv)}</TableCell>,
                      <TableCell key={`${k}-active`} className="text-right tabular-nums">{stats[k].clients ? `${num(activePercentage(stats[k]))}%` : "—"}</TableCell>,
                    ])}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {fallback > 0 && (
            <p className="text-xs text-muted-foreground">
              {fallback} recuperado(s) sem histórico de origem antes do cancelamento usam a origem registrada na venda.
            </p>
          )}
        </CardContent>
      </Card>
      {data && <PlanDistributionSection sales={sales} monthly={data.monthly} currentMonth={currentMonth} year={year} />}
      {data && <AnalyticalExportSection sales={sales} monthly={data.monthly} currentMonth={currentMonth} year={year} />}
    </div>
  );
}

export default function CommercialReports() {
  const [params, setParams] = useSearchParams();
  const year = Number(params.get("ano")) || 2026;
  const tab = params.get("aba") || "origem";
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p, { replace: true }); };
  const currentYear = Number(dayKeySP(new Date()).slice(0, 4));
  const years = Array.from({ length: Math.max(1, currentYear - 2023) }, (_, i) => currentYear - i);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold">Relatórios Comerciais</h1>
            <p className="text-sm text-muted-foreground">Novo = novo pagante oficial do Metabase; recuperados pela origem que o cliente tinha antes de cancelar.</p>
          </div>
          <Select value={String(year)} onValueChange={(v) => set("ano", v)}>
            <SelectTrigger className="w-32" aria-label="Ano"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Tabs value={tab} onValueChange={(v) => set("aba", v)}>
          <TabsList><TabsTrigger value="origem">Novas Vendas × Origem</TabsTrigger></TabsList>
          <TabsContent value="origem" className="pt-4"><NewSalesByOrigin year={year} /></TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
