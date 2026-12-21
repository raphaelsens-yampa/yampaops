/** Planejamento de esforço, não medição de atividades ou reuniões no CRM. */
export function workingDaysInMonth(ym: string): number {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) return 0;
  const [year, month] = ym.split('-').map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  let count = 0;
  for (let d = 1; d <= days; d++) {
    const weekday = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    if (weekday !== 0 && weekday !== 6) count++;
  }
  return count;
}

export function commercialEffort(quota: number, arpa: number, conversionPct: number, ym: string) {
  const days = workingDaysInMonth(ym);
  if (!Number.isFinite(quota) || quota < 0 || !Number.isFinite(arpa) || arpa <= 0 ||
      !Number.isFinite(conversionPct) || conversionPct <= 0 || conversionPct > 100 || !days) return null;
  // Arredondar para cima garante que os volumes cubram a quota informada.
  const sales = Math.ceil(quota / arpa);
  const freetrials = Math.ceil(sales / (conversionPct / 100));
  return { sales, freetrials, salesPerWeek: Math.ceil(sales * 5 / days),
    freetrialsPerDay: Math.ceil(freetrials / days), days };
}
/** Régua por vendedor: divide a meta do mês pela equipe disponível (ativos + contratações já iniciadas). */
export function sellerEffort(target: number, headcount: number, arpa: number, conversionPct: number, ym: string) {
  if (!Number.isFinite(target) || target < 0 || !Number.isInteger(headcount) || headcount <= 0) return null;
  const perSeller = target / headcount;
  const effort = commercialEffort(perSeller, arpa, conversionPct, ym);
  return effort ? { perSeller, ...effort } : null;
}
