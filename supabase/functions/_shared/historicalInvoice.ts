/** Historical price/payment selection; never borrow another subscription's invoice. */
export function paidInvoiceForConversion(invoices: any[], subscriptionId: string, priceId?: string | null, invoiceId?: string | null) {
  const eligible = invoices.filter(i => i.status === 'paid'
    && (typeof i.subscription === 'string' ? i.subscription : i.subscription?.id) === subscriptionId
    && (!priceId || i.lines?.data?.some((l: any) => l.price?.id === priceId)));
  const recorded = invoiceId ? eligible.find(i => i.id === invoiceId) : null;
  return recorded ?? eligible.sort((a, b) => (a.status_transitions?.paid_at ?? a.created) - (b.status_transitions?.paid_at ?? b.created))[0] ?? null;
}

export function recurringMonths(price: any): number {
  const count = Number(price?.recurring?.interval_count ?? 1);
  switch (price?.recurring?.interval) {
    case 'year': return count * 12;
    case 'month': return count;
    case 'week': return count / 4.345;
    case 'day': return count / 30;
    default: return 0;
  }
}