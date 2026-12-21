import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export function HiringCalendar({ value, onChange }: { value: number[]; onChange: (value: number[]) => void }) {
  const total = value.reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);
  return <div className="space-y-2 min-w-[220px]">
    <p className="text-xs text-muted-foreground">Quantidade que entra em cada mês. Use 0 para não contratar; as entradas acumulam na equipe nos meses seguintes.</p>
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
      {MONTHS.map((month, i) => <label key={month} className="text-xs text-muted-foreground">
        {month}
        <Input aria-label={`Contratações em ${month}`} type="number" min="0" step="1" className="h-8 text-center px-1" value={Number.isNaN(value[i]) ? '' : value[i] ?? 0} onChange={e => onChange(value.map((n, j) => j === i ? e.target.value === '' ? NaN : Number(e.target.value) : n))} />
      </label>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs font-medium">Total de contratações no ano: {total}</p>
      <Button size="sm" variant="outline" onClick={() => onChange(Array(12).fill(0))}>Não contratar no ano</Button>
    </div>
  </div>;
}