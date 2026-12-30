import { useState } from "react";
import { Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lockedGrowth, lockedRatesEndMrr, monthlyGrowthRates, roundMrr, type AnnualSettings } from "@/lib/commercialTopDown";

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const money = (v: number) => `R$ ${roundMrr(v).toLocaleString("pt-BR")}`;
const pct = (v: number) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

interface Props {
  target: number;
  settings: AnnualSettings;
  onChange: (rates: Array<number | null> | undefined) => void;
  onTarget?: (v: number) => void;
  wide?: boolean;
}

/** Taxa de crescimento de cada mês: informar um valor trava o mês; os automáticos fecham a meta de dezembro. */
export function GrowthRateEditor({ target, settings, onChange, onTarget, wide }: Props) {
  const [bulk, setBulk] = useState("");
  const locks = lockedGrowth(settings);
  const rates = monthlyGrowthRates(target, settings);
  const lockedCount = locks.filter((v) => v != null).length;
  const set = (i: number, v: number | null) => {
    const next = locks.map((old, j) => (j === i ? v : old));
    onChange(next.some((x) => x != null) ? next : undefined);
  };
  const startOk = Number.isFinite(settings.startMrr) && settings.startMrr > 0;
  const endLocked = !rates && lockedCount > 0 && startOk ? roundMrr(lockedRatesEndMrr(settings)) : null;
  const avg = rates ? rates.reduce((a, b) => a + b, 0) / 12 : null;
  const bulkValue = Number(bulk.replace(",", "."));
  const bulkOk = bulk.trim() !== "" && Number.isFinite(bulkValue) && bulkValue >= 0 && bulkValue <= 100;

  return (
    <div className="space-y-2 min-w-[240px]">
      <div className={`grid gap-1.5 ${wide ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-3 sm:grid-cols-4"}`}>
        {MONTHS.map((m, i) => {
          const locked = locks[i] != null;
          const shown = locked ? locks[i] : rates ? Math.round(rates[i] * 100) / 100 : null;
          return (
            <div key={m} className="text-[11px] text-muted-foreground">
              <div className="flex items-center justify-between h-4">
                <span className="flex items-center gap-1">{m}{locked && <Lock className="h-3 w-3 text-primary" aria-hidden />}</span>
                {locked && (
                  <button type="button" aria-label={`Voltar ${m} ao automático`} title="Voltar ao automático" className="text-muted-foreground hover:text-foreground" onClick={() => set(i, null)}>
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              <Input
                aria-label={`Taxa de crescimento ${m} (% a.m.)`}
                type="number" min="0" max="100" step="0.01"
                className={`h-8 w-full px-1 text-center ${locked ? "border-primary font-semibold text-foreground" : ""}`}
                value={shown == null || Number.isNaN(shown) ? "" : shown}
                onChange={(e) => set(i, e.target.value === "" ? null : Number(e.target.value))}
              />
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        {avg != null ? `Média do ano: ${pct(avg)} a.m. · ` : ""}
        {lockedCount === 0 ? "Todos os meses no automático (distribuição atual do plano)." : lockedCount === 12 ? "Todos os meses travados: a meta de dezembro precisa acompanhar as taxas." : `${lockedCount} ${lockedCount === 1 ? "mês travado" : "meses travados"}; os demais se recalculam na mesma proporção para fechar ${money(target)} em dezembro.`}
      </p>
      {endLocked != null && (
        <div role="alert" className="rounded-md border border-destructive/40 p-2 text-xs space-y-1.5">
          <p>Com as taxas travadas, dezembro fecha em <strong>{money(endLocked)}</strong>, diferente da meta de {money(target)}.</p>
          {onTarget && <Button size="sm" variant="outline" onClick={() => onTarget(endLocked)}>Usar {money(endLocked)} como meta de dezembro</Button>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="Taxa para todos os meses (% a.m.)" placeholder="% a.m." inputMode="decimal" className="h-8 w-24 text-center" value={bulk} onChange={(e) => setBulk(e.target.value)} />
        <Button size="sm" variant="outline" disabled={!bulkOk} onClick={() => { onChange(Array(12).fill(bulkValue)); setBulk(""); }}>Aplicar em todos os meses</Button>
        {lockedCount > 0 && <Button size="sm" variant="ghost" onClick={() => onChange(undefined)}>Voltar à distribuição automática</Button>}
      </div>
    </div>
  );
}
