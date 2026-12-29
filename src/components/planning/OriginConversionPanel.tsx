import { useMemo } from 'react';
import { GitBranch } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { PlanRow } from '@/lib/commercialPlan';
import type { AnnualSettings } from '@/lib/commercialTopDown';
import { originConversionAnalysis } from '@/lib/originConversion';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const monthLabel = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]}/${ym.slice(2, 4)}`;
const money = (value: number | null | undefined) => value == null ? '—' : `R$ ${Math.round(value).toLocaleString('pt-BR')}`;
const integer = (value: number | null | undefined) => value == null ? '—' : Math.round(value).toLocaleString('pt-BR');
const percent = (value: number | null | undefined) => value == null ? '—' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

interface Props {
  rows: PlanRow[];
  settings: AnnualSettings;
}

export function OriginConversionPanel({ rows, settings }: Props) {
  const analysis = useMemo(() => originConversionAnalysis(rows, settings), [rows, settings]);
  const monthlyFreetrials = analysis.monthly.filter((row) => row.usesFreetrial);
  if (!rows.length) return null;

  return (
    <Card className="border-primary/20">
      <CardContent className="pt-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-heading font-semibold text-lg flex items-center gap-2"><GitBranch className="h-5 w-5 text-primary" />Origem vs Conversão</h2>
          <p className="text-sm text-muted-foreground">O MRR de cada origem e o esforço de conversão correspondente, sem misturar novas vendas com recuperações ou expansão da base.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ['New MRR + Upsell no ano', money(analysis.totalMrr)],
            ['MRR com conversão via Freetrial', money(analysis.freetrialMrr)],
            ['Vendas estimadas · novas origens', integer(analysis.totalSales)],
            ['Freetrials no ano', integer(analysis.totalFreetrials)],
          ].map(([label, value]) => <div key={label} className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-lg font-semibold tabular-nums">{value}</p></div>)}
        </div>

        <p className="text-xs text-muted-foreground rounded-lg border bg-muted/20 p-3">Novo · Campanha e Novo · Sem campanha usam a conversão Vendas / Freetrials das Premissas ({percent(settings.freetrialSalesPct ?? 12)}), cada um em sua própria linha. Recuperações, Upsell, Cross-sell e Origem Parcerias (4blue e outros) não entram no cálculo de Freetrials. A taxa é uma referência de planejamento, não uma medição do funil.</p>

        <section aria-label="Resumo anual por origem" className="space-y-2">
          <h3 className="font-heading font-semibold text-base">Resumo anual por origem</h3>
          <div className="overflow-x-auto">
            <Table aria-label="Resumo anual de Origem vs Conversão">
              <TableHeader><TableRow>{['Origem', 'Caminho de conversão', 'MRR alvo', '% do total', 'Conversão', 'Vendas estimadas', 'Freetrials'].map((label) => <TableHead key={label} className="text-right first:text-left nth-[2]:text-left">{label}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {analysis.origins.map((origin) => <TableRow key={origin.originIndex}>
                  <TableCell className="font-medium whitespace-nowrap">{origin.origin}</TableCell>
                  <TableCell className="text-muted-foreground min-w-52">{origin.path}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(origin.mrr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{percent(origin.sharePct)}</TableCell>
                  <TableCell className="text-right tabular-nums">{percent(origin.conversionPct)}</TableCell>
                  <TableCell className="text-right tabular-nums">{integer(origin.sales)}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">{integer(origin.freetrials)}</TableCell>
                </TableRow>)}
              </TableBody>
            </Table>
          </div>
        </section>

        <section aria-label="Detalhe mensal de Freetrials" className="space-y-2">
          <div><h3 className="font-heading font-semibold text-base">Detalhe mensal · origens com Freetrial</h3><p className="text-xs text-muted-foreground">Volumes arredondados para cima; dias úteis de segunda a sexta, sem descontar feriados.</p></div>
          <div className="overflow-x-auto">
            <Table aria-label="Freetrials mensais por origem">
              <TableHeader><TableRow>{['Mês', 'Origem', 'MRR alvo', 'Vendas', 'Freetrials / mês', 'Dias úteis', 'Freetrials / dia útil'].map((label) => <TableHead key={label} className="text-right first:text-left nth-[2]:text-left">{label}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {monthlyFreetrials.map((row) => <TableRow key={`${row.month}-${row.originIndex}`}>
                  <TableCell className="font-medium whitespace-nowrap">{monthLabel(row.month)}</TableCell>
                  <TableCell className="whitespace-nowrap">{row.origin}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(row.mrr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{integer(row.sales)}</TableCell>
                  <TableCell className="text-right tabular-nums">{integer(row.freetrials)}</TableCell>
                  <TableCell className="text-right tabular-nums">{integer(row.workingDays)}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">{integer(row.freetrialsPerDay)}</TableCell>
                </TableRow>)}
              </TableBody>
            </Table>
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
