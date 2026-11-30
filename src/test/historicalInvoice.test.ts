import { describe, expect, it } from 'vitest';
import { paidInvoiceForConversion, recurringMonths } from '../../supabase/functions/_shared/historicalInvoice';
const invoice = (id: string, subscription: string, price: string, paidAt: number) => ({ id, subscription, status: 'paid', created: paidAt, status_transitions: { paid_at: paidAt }, lines: { data: [{ price: { id: price } }] } });
describe('historical payments', () => {
  it('does not borrow the first purchase from another subscription', () => {
    expect(paidInvoiceForConversion([invoice('old','sub_old','base',1),invoice('addon','sub_bpo','bpo',5)],'sub_bpo','bpo')?.id).toBe('addon');
  });
  it('uses the price of the historical plan change', () => {
    expect(paidInvoiceForConversion([invoice('old','sub','base',1),invoice('upgrade','sub','new_price',5)],'sub','new_price')?.id).toBe('upgrade');
  });
  it('preserves the recorded paid invoice rather than a subsequent renewal', () => {
    expect(paidInvoiceForConversion([invoice('creation','sub','price',1),invoice('renewal','sub','price',5)],'sub','price','creation')?.id).toBe('creation');
  });
  it('does not treat unpaid attempts as earlier sales', () => {
    expect(paidInvoiceForConversion([{ ...invoice('failed','sub','price',1), status:'open' },invoice('paid','sub','price',5)],'sub','price')?.id).toBe('paid');
  });
  it('normalizes an annual payment over 12 months', () => {
    expect(1200 / recurringMonths({ recurring:{ interval:'year',interval_count:1 } })).toBe(100);
  });
});