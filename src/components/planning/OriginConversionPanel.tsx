import { useMemo } from 'react';
import { GitBranch } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { PlanRow } from '@/lib/commercialPlan';
import type { AnnualSettings } from '@/lib/commercialTopDown';
import { originConversionAnalysis } from '@/lib/originConversion';
import { CAMPAIGN_ARPA, type CampaignBenchmarks } from '@/lib/campaignBenchmarks';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const monthLabel = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]}/${ym.slice(2, 4)}`;
const money = (value: number | null | undefined) => value == null ? '—' : `R$ ${Math.round(value).toLocaleString('pt-BR')}`;
const money2 = (value: number | null | undefined) => value == null ? '—' : `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percent2 = (value: number | null | undefined) => value == null ? '—' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const integer = (value: number | null | undefined) => value == null ? '—' : Math.round(value).toLocaleString('pt-BR');
const percent = (value: number | null | undefined) => value == null ? '—' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

interface Props {
  rows: PlanRow[];
  settings: AnnualSettings;
  /** Médias do Histórico de Campanhas. */
  benchmarks: CampaignBenchmarks | null;
  benchmarksState: 'loading' | 'error' | 'ready';
}

export function OriginConversionPanel({ rows, settings, benchmarks, benchmarksState }: Props) {
  const analysis = useMemo(() => originConversionAnalysis(rows, settings, benchmarks), [rows, settings, benchmarks]);
  const monthlyFreetrials = analysis.monthly.filter((row) => row.usesFreetrial);
  const campaigns = analysis.monthly.filter((row) => row.usesLeads && row.mrr > 0);
  const campaign = analysis.origins.find((origin) => origin.usesLeads);
  const informed = settings.campaignLeadSalesPct ?? null;
  const conversion = informed ?? benchmarks?.leadConversionPct ?? null;
  const informedCpl = settings.campaignCpl ?? null;
  const cpl = informedCpl ?? benchmarks?.cpl ?? null;
  const hasBenchmarks = conversion != null && cpl != null;
  const cplText = informedCpl != null
    ? `CPL alvo de ${money2(informedCpl)}, informado nas Premissas${benchmarks?.cpl != null ? ` (média do Histórico de Campanhas: ${money2(benchmarks.cpl)})` : ''}`
    : `CPL alvo de ${money2(cpl)}, média do CPL realizado de ${benchmarks?.cplCampaigns ?? 0} campanhas (ajustável nas Premissas)`;
  const conversionText = informed != null
    ? `conversão Leads → venda de ${percent2(informed)}, informada nas Premissas${benchmarks?.leadConversionPct != null ? ` (média do Histórico de Campanhas: ${percent2(benchmarks.leadConversionPct)})` : ''}`
    : `conversão Leads → venda de ${percent2(conversion)}, média de ${benchmarks?.conversionCampaigns ?? 0} campanhas do Histórico de Campanhas (ajustável nas Premissas)`;
  if (!rows.length) return null;

  return (
    <Card className="border-primary/20">
      <CardContent className="pt-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-heading font-semibold text-lg flex items-center gap-2"><GitBranch className="h-5 w-5 text-primary" />Origem vs Conversão</h2>
          <p className="text-sm text-muted-foreground">O MRR de cada origem e o esforço de conversão correspondente, sem misturar novas vendas com recuperações ou expansão da base.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            ['New MRR + Upsell no ano', money(analysis.totalMrr)],
            ['Vendas estimadas · novas origens', integer(analysis.totalSales)],
            ['Freetrials no ano · Sem campanha', integer(analysis.totalFreetrials)],
            ['Vendas de campanha no ano', integer(analysis.campaignSales)],
            ['Leads de campanha no ano', integer(analysis.campaignLeads)],
            ['Investimento projetado em campanhas', money(analysis.campaignInvestment)],
          ].map(([label, value]) => <div key={label} className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-lg font-semibold tabular-nums">{value}</p></div>)}
        </div>

        <p className="text-xs text-muted-foreground rounded-lg border bg-muted/20 p-3">Novo · Sem campanha usa a conversão Vendas / Freetrials das Premissas ({percent(settings.freetrialSalesPct ?? 12)}). Novo · Campanha usa Lead → venda com a conversão e o CPL alvo das Premissas, que vêm preenchidos com as médias do Histórico de Campanhas. Recuperações, Upsell, Cross-sell e Origem Parcerias (4blue e outros) não são convertidos em volume. As taxas são referências de planejamento, não uma medição do funil.</p>

        <section aria-label="Resumo anual por origem" className="space-y-2">
          <h3 className="font-heading font-semibold text-base">Resumo anual por origem</h3>
          <div className="overflow-x-auto">
            <Table aria-label="Resumo anual de Origem vs Conversão">
              <TableHeader><TableRow>{['Origem', 'Caminho de conversão', 'MRR alvo', '% do total', 'Conversão', 'Vendas estimadas', 'Freetrials', 'Leads alvo'].map((label) => <TableHead key={label} className="text-right first:text-left nth-[2]:text-left">{label}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {analysis.origins.map((origin) => <TableRow key={origin.originIndex}>
                  <TableCell className="font-medium whitespace-nowrap">{origin.origin}</TableCell>
                  <TableCell className="text-muted-foreground min-w-52">{origin.path}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(origin.mrr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{percent(origin.sharePct)}</TableCell>
                  <TableCell className="text-right tabular-nums">{percent(origin.conversionPct)}</TableCell>
                  <TableCell className="text-right tabular-nums">{integer(origin.sales)}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">{integer(origin.freetrials)}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">{integer(origin.leads)}</TableCell>
                </TableRow>)}
              </TableBody>
            </Table>
          </div>
        </section>

        <section aria-label="Campanhas" className="space-y-2">
          <div>
            <h3 className="font-heading font-semibold text-base">Campanhas · vendas, leads e investimento</h3>
            <p className="text-xs text-muted-foreground">
              {benchmarksState === 'loading' ? 'Carregando as médias do Histórico de Campanhas...'
                : benchmarksState === 'error' ? 'Não foi possível ler o Histórico de Campanhas; leads e investimento ficam indisponíveis.'
                : hasBenchmarks ? `Cada mês com campanha é uma campanha. ARPA de R$ ${CAMPAIGN_ARPA}; ${conversionText}; ${cplText}. Investimento = Leads alvo × CPL alvo. Vendas e leads arredondados para cima.`
                : 'O Histórico de Campanhas ainda não tem campanhas com leads, vendas e CPL realizados; leads e investimento ficam indisponíveis.'}
            </p>
          </div>
          {campaigns.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum mês com MRR de campanha no plano.</p> : (
            <div className="overflow-x-auto">
              <Table aria-label="Campanhas do plano">
                <TableHeader><TableRow>{['Campanha (mês)', 'MRR alvo', 'Vendas (qtd.)', 'Conversão Leads → venda', 'Leads alvo', 'CPL alvo', 'Investimento projetado'].map((label) => <TableHead key={label} className="text-right first:text-left">{label}</TableHead>)}</TableRow></TableHeader>
                <TableBody>
                  {campaigns.map((row) => <TableRow key={row.month}>
                    <TableCell className="font-medium whitespace-nowrap">{monthLabel(row.month)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(row.mrr)}</TableCell>
                    <TableCell className="text-right tabular-nums">{integer(row.sales)}</TableCell>
                    <TableCell className="text-right tabular-nums">{percent2(row.conversionPct)}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{integer(row.leads)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money2(row.cpl)}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{money(row.investment)}</TableCell>
                  </TableRow>)}
                  <TableRow className="font-semibold bg-muted/30">
                    <TableCell>Total do ano</TableCell>
                    <TableCell className="text-right tabular-nums">{money(analysis.campaignMrr)}</TableCell>
                    <TableCell className="text-right tabular-nums">{integer(analysis.campaignSales)}</TableCell>
                    <TableCell className="text-right tabular-nums">{percent2(campaign?.conversionPct)}</TableCell>
                    <TableCell className="text-right tabular-nums">{integer(analysis.campaignLeads)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money2(campaign?.cpl)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(analysis.campaignInvestment)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        <section aria-label="Detalhe mensal de Freetrials" className="space-y-2">
          <div><h3 className="font-heading font-semibold text-base">Detalhe mensal · Freetrials (Novo · Sem campanha)</h3><p className="text-xs text-muted-foreground">Volumes arredondados para cima; dias úteis de segunda a sexta, sem descontar feriados.</p></div>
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
