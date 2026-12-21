import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCommercialAnnualPlan } from "@/hooks/useCommercialAnnualPlan";
import { buildAnnualPlan, validateAnnual, type AnnualSettings } from "@/lib/commercialTopDown";
import { COMPARISON_METRICS, compareWithGoals, officialMonthlyGoals, type OfficialGoalLike } from "@/lib/commercialAssumptions";

const YEAR = 2027;
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const money = (v: number | null) => (v == null ? "—" : `R$ ${v.toLocaleString("pt-BR")}`);

/**
 * Plano Comercial simulado (premissas salvas do Top-down) ao lado das metas
 * oficiais mensais. Somente leitura: nunca grava no Cadastro de Metas.
 */
export function CommercialPlanComparison({ goals }: { goals: OfficialGoalLike[] }) {
  const annual = useCommercialAnnualPlan(YEAR);
  const data = annual.query.data;
  const settings = data?.settings as AnnualSettings | undefined;
  const valid = !!data && !!settings?.enabled && settings.scope === "general" && !validateAnnual(data.target, settings);
  const rows = useMemo(
    () => (valid ? compareWithGoals(buildAnnualPlan(YEAR, data!.target, settings!), officialMonthlyGoals(goals, YEAR)) : []),
    [valid, data, settings, goals],
  );
  if (!valid) return null;
  const withGoal = rows.filter((r) => COMPARISON_METRICS.some((m) => r.metrics[m.key].goal != null)).length;

  return (
    <Card>
      <CardContent className="pt-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-heading font-semibold text-base flex items-center gap-2">
              Plano Comercial simulado × Meta oficial · {YEAR}
              <Badge variant="outline">simulação</Badge>
            </h3>
            <p className="text-sm text-muted-foreground">
              Plano Geral calculado pelas premissas salvas do Planejamento Comercial, ao lado das metas mensais Gerais cadastradas. Não altera o cadastro de metas.
            </p>
          </div>
          <Link to="/planejamento-comercial?tab=premissas" className="text-sm text-primary underline-offset-4 hover:underline">Ajustar premissas</Link>
        </div>
        {withGoal === 0 && (
          <p className="text-sm rounded-lg border p-3 text-muted-foreground">
            Ainda não há metas oficiais mensais de {YEAR} cadastradas para Total de MRR, New MRR ou Churn MRR. O plano simulado aparece sozinho até o cadastro existir.
          </p>
        )}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead rowSpan={2}>Mês</TableHead>
                {COMPARISON_METRICS.map((m) => <TableHead key={m.key} colSpan={3} className="text-center border-l">{m.label}</TableHead>)}
              </TableRow>
              <TableRow>
                {COMPARISON_METRICS.map((m) => ["Plano", "Meta oficial", "Diferença"].map((label, i) => (
                  <TableHead key={`${m.key}-${label}`} className={`text-right ${i === 0 ? "border-l" : ""}`}>{label}</TableHead>
                )))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.yearMonth}>
                  <TableCell className="font-medium">{MONTHS[Number(r.yearMonth.slice(5)) - 1]}/{String(YEAR).slice(2)}</TableCell>
                  {COMPARISON_METRICS.map((m) => {
                    const c = r.metrics[m.key];
                    return [
                      <TableCell key={`${m.key}-p`} className="text-right tabular-nums border-l">{money(c.plan)}</TableCell>,
                      <TableCell key={`${m.key}-g`} className="text-right tabular-nums">{c.goal == null ? <span className="text-xs text-muted-foreground">sem meta cadastrada</span> : money(c.goal)}</TableCell>,
                      <TableCell key={`${m.key}-d`} className="text-right tabular-nums">
                        {c.diff == null ? "—" : `${c.diff > 0 ? "+" : c.diff < 0 ? "−" : ""}${money(Math.abs(c.diff))}${c.diffPct == null ? "" : ` (${c.diffPct > 0 ? "+" : ""}${c.diffPct.toLocaleString("pt-BR")}%)`}`}
                      </TableCell>,
                    ];
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">Diferença = plano simulado − meta oficial. Só entram metas da empresa, sem origem, vendedor, time ou campanha, cadastradas para um mês inteiro.</p>
      </CardContent>
    </Card>
  );
}
