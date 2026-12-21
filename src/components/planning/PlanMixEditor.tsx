import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PLAN_FAMILY_NAMES, planColor } from '@/lib/planFamilies';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const parse = (v: string) => (v === '' ? NaN : Number(v));
const shown = (v: number | undefined) => (v == null || Number.isNaN(v) ? '' : v);
interface Props { value: number[][] | undefined; history: number[] | null; onChange: (value: number[][]) => void }

/** Mix de planos (%) mês a mês, com aplicação em massa e sugestão do histórico. */
export function PlanMixEditor({ value, history, onChange }: Props) {
  const rows = Array.from({ length: 12 }, (_, i) => PLAN_FAMILY_NAMES.map((_, j) => value?.[i]?.[j] ?? 0));
  const [bulk, setBulk] = useState<string[]>(PLAN_FAMILY_NAMES.map(() => ''));
  const [from, setFrom] = useState('0');
  const [to, setTo] = useState('11');
  const bulkSum = bulk.reduce((a, v) => a + (Number(v) || 0), 0);
  const bulkInvalid = Number(from) > Number(to) || bulk.some((v) => v === '' || !(Number(v) >= 0)) || Math.abs(bulkSum - 100) > 0.001;
  const month = (current: string, change: (v: string) => void, label: string) => <Select value={current} onValueChange={change}>
    <SelectTrigger aria-label={label} className="h-8 w-24"><SelectValue /></SelectTrigger>
    <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i)}>{m}</SelectItem>)}</SelectContent>
  </Select>;
  return <div className="space-y-3 min-w-[420px]">
    <div className="rounded-md border bg-muted/30 p-2 space-y-2">
      <p className="text-xs font-medium">Aplicar um mix a vários meses</p>
      <div className="flex flex-wrap items-end gap-2">
        {PLAN_FAMILY_NAMES.map((name, j) => <label key={name} className="text-[11px] text-muted-foreground">
          {name}
          <Input aria-label={`Mix em massa ${name} (%)`} type="number" min="0" step="any" className="h-8 w-20 text-right px-1" value={bulk[j]} onChange={(e) => setBulk(bulk.map((v, k) => (k === j ? e.target.value : v)))} />
        </label>)}
        {month(from, setFrom, 'Mês inicial do mix')}
        {month(to, setTo, 'Mês final do mix')}
        <Button size="sm" variant="outline" disabled={bulkInvalid} onClick={() => onChange(rows.map((row, i) => (i >= Number(from) && i <= Number(to) ? bulk.map(Number) : row)))}>Aplicar mix</Button>
        <Button size="sm" variant="outline" disabled={!history} onClick={() => { setBulk(history!.map(String)); onChange(rows.map(() => [...history!])); }}>Usar histórico de 2026</Button>
      </div>
      <p className="text-[11px] text-muted-foreground">Soma do mix em massa: {bulkSum.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% (deve ser 100%). O histórico considera operações pagas de 2026, sem 4blue, sem cross-sell e sem Bônus Iluminismo.</p>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-xs" aria-label="Mix de planos por mês">
        <thead><tr className="text-muted-foreground"><th className="text-left font-medium py-1">Mês</th>{PLAN_FAMILY_NAMES.map((name) => <th key={name} className="font-medium px-1 text-right whitespace-nowrap"><span className="inline-block h-2 w-2 rounded-full mr-1" style={{ background: planColor(name) }} />{name}</th>)}<th className="text-right font-medium">Soma</th></tr></thead>
        <tbody>{rows.map((row, i) => {
          const total = row.reduce((a, v) => a + (Number.isFinite(v) ? v : 0), 0);
          return <tr key={MONTHS[i]}>
            <td className="py-0.5 pr-2 font-medium">{MONTHS[i]}</td>
            {row.map((v, j) => <td key={j} className="px-1 py-0.5"><Input aria-label={`Mix ${PLAN_FAMILY_NAMES[j]} em ${MONTHS[i]} (%)`} type="number" min="0" step="any" className="h-7 w-full min-w-16 text-right px-1" value={shown(v)} onChange={(e) => onChange(rows.map((r, k) => (k === i ? r.map((x, l) => (l === j ? parse(e.target.value) : x)) : r)))} /></td>)}
            <td className={`text-right tabular-nums pl-2 ${Math.abs(total - 100) > 0.001 ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>{total.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </div>;
}
