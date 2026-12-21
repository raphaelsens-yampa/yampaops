import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { roundMrr, type AnnualSettings } from '@/lib/commercialTopDown';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
type Patch = Pick<AnnualSettings, 'campaignByMonth' | 'campaignMrrByMonth'>;
interface Props { on: boolean[] | undefined; mrr: Array<number | null> | undefined; onChange: (patch: Partial<Patch>) => void; wide?: boolean;
  /** Valor que o split daria em cada mês e o New MRR do mês, para preencher o campo. */
  suggested?: Array<{ campaign: number; newMrr: number }> | null }
const full = <T,>(list: T[] | undefined, fallback: T) => Array.from({ length: 12 }, (_, i) => list?.[i] ?? fallback);

/** Campanha no mês (Sim/Não) e MRR esperado, com marcação em massa. */
const brl = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;
export function CampaignCalendar({ on, mrr, onChange, wide = false, suggested }: Props) {
  const active = full(on, true);
  const values = full<number | null>(mrr, null);
  const without = active.filter((v) => !v).length;
  return <div className="space-y-2 min-w-[260px]">
    <p className="text-xs text-muted-foreground">Não = sem campanha: a meta do mês é redistribuída pelas outras origens. Com Sim, preencha o MRR esperado com a campanha; o restante do New MRR do mês é dividido entre as outras origens.</p>
    <div className={`grid grid-cols-2 gap-2 ${wide ? "sm:grid-cols-4" : ""}`}>
      {MONTHS.map((month, i) => <div key={month} className="rounded-md border p-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium truncate">{month}</span>
          <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
            {active[i] ? 'Sim' : 'Não'}
            <Switch aria-label={`Campanha em ${month}`} checked={active[i]} onCheckedChange={(v) => onChange({ campaignByMonth: active.map((x, j) => (j === i ? v : x)), campaignMrrByMonth: values })} />
          </label>
        </div>
        <Input aria-label={`MRR esperado com campanhas em ${month}`} type="number" min="0" step="1" placeholder={active[i] ? 'R$' : 'sem campanha'} disabled={!active[i]} className="h-8 text-right px-2"
          value={!active[i] ? '' : values[i] == null ? (suggested ? suggested[i].campaign : '') : Number.isNaN(values[i]) ? '' : values[i]!}
          onChange={(e) => onChange({ campaignByMonth: active, campaignMrrByMonth: values.map((x, j) => (j === i ? (e.target.value === '' ? NaN : roundMrr(Number(e.target.value))) : x)) })} />
        <p className="text-[10px] text-muted-foreground leading-tight">{!active[i] ? 'Meta redistribuída pelas outras origens' : `${values[i] == null ? 'Calculado pelo split' : 'Informado'}${suggested ? ` · New MRR do mês ${brl(suggested[i].newMrr)}` : ''}`}</p>
      </div>)}
    </div>
    <p className="text-xs font-medium">Meses sem campanha: {without}</p>
  </div>;
}
