import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs font-medium">Meses sem campanha: {without}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => onChange({ campaignByMonth: Array(12).fill(true), campaignMrrByMonth: values })}>Marcar todos como Sim</Button>
        <Button size="sm" variant="outline" onClick={() => onChange({ campaignByMonth: Array(12).fill(false), campaignMrrByMonth: values })}>Marcar todos como Não</Button>
      </div>
    </div>
  </div>;
}

/** Aplica o mesmo MRR de campanha a um intervalo de meses que estejam com Sim. */
export function CampaignMrrBulk({ on, mrr, onChange }: Props) {
  const [from, setFrom] = useState('0');
  const [to, setTo] = useState('11');
  const [value, setValue] = useState('');
  const active = full(on, true);
  const values = full<number | null>(mrr, null);
  const total = values.reduce<number>((a, v, i) => a + (active[i] && v != null && Number.isFinite(v) ? v : 0), 0);
  const invalid = Number(from) > Number(to) || (value !== '' && !(Number(value) >= 0));
  const month = (current: string, change: (v: string) => void, label: string) => <Select value={current} onValueChange={change}>
    <SelectTrigger aria-label={label} className="h-8 w-28"><SelectValue /></SelectTrigger>
    <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i)}>{m}</SelectItem>)}</SelectContent>
  </Select>;
  return <div className="space-y-2">
    <p className="text-sm tabular-nums">Total informado no ano: R$ {total.toLocaleString('pt-BR')}</p>
    <div className="flex flex-wrap items-end gap-2">
      {month(from, setFrom, 'Mês inicial do MRR de campanha')}
      {month(to, setTo, 'Mês final do MRR de campanha')}
      <Input aria-label="MRR de campanha para o intervalo" type="number" min="0" step="1" placeholder="R$ por mês" className="h-8 w-32 text-right" value={value} onChange={(e) => setValue(e.target.value)} />
      <Button size="sm" variant="outline" disabled={invalid} onClick={() => onChange({ campaignByMonth: active, campaignMrrByMonth: values.map((x, i) => (i >= Number(from) && i <= Number(to) && active[i] ? (value === '' ? null : roundMrr(Number(value))) : x)) })}>Aplicar aos meses</Button>
    </div>
    <p className="text-xs text-muted-foreground">Só altera meses com campanha. Valor vazio volta ao valor calculado pelo split.</p>
  </div>;
}
