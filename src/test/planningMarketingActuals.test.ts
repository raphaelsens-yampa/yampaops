import { beforeEach, describe, expect, it, vi } from 'vitest';
import { planningMarketingActualsQuery } from '@/hooks/usePlanningMarketingActuals';
const fixtures = vi.hoisted(() => ({ rows: {} as Record<string, any[]>, error: '' }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: (table: string) => {
  const chain: any = { table };
  for (const method of ['select', 'eq', 'gte', 'lt', 'order', 'in']) chain[method] = () => chain;
  return chain;
} } }));
vi.mock('@/lib/supabasePaged', () => ({ fetchAllPaged: async (query: any) => ({ data: fixtures.rows[query().table] ?? [], error: fixtures.error }) }));
beforeEach(() => {
  fixtures.error = '';
  fixtures.rows = {
    stripe_conversions: [
      { converted_at: '2026-07-01T01:00:00Z', customer_email: 'a@a.com', conversion_type: 'new', payment_status: 'paid', mrr_net: 200, coupon_id: 'campaign' },
      { converted_at: '2026-06-02T12:00:00Z', customer_email: 'b@a.com', conversion_type: 'new', payment_status: 'paid', mrr_net: 300 },
      { converted_at: '2026-06-02T12:00:00Z', customer_email: 'c@a.com', conversion_type: 'new', payment_status: 'paid', mrr_net: 100, plan_name: 'BPO' },
      { converted_at: '2026-06-02T12:00:00Z', customer_email: 'd@a.com', conversion_type: 'new', payment_status: 'paid', mrr_net: 65, origem_cliente: '4blue' },
      { converted_at: '2026-06-02T12:00:00Z', customer_email: 'lau.marcelly@gmail.com', conversion_type: 'new', payment_status: 'paid', mrr_net: 1000 },
    ],
    tactical_campaign_coupons: [{ coupon_id: 'campaign' }],
    metas_trials_daily: [
      { id: 1, company_id: 'a', data_freetrial: '2026-06-01' }, { id: 2, company_id: 'a', data_freetrial: '2026-06-01' }, { id: 3, company_id: 'b', data_freetrial: '2026-06-02' },
    ],
    campaign_history: [{ id: 'camp', ref_month: '2026-06-01' }], campaign_history_metrics: [{ id: 'leads' }], campaign_history_values: [{ campaign_id: 'camp', actual_value: 20 }],
  };
});
describe('Realizados por operação do planejamento', () => {
  it('usa mês de São Paulo, deduplica trials e separa Complementos de Parcerias', async () => {
    const out = await planningMarketingActualsQuery('2026-06', '2026-08').queryFn();
    expect(out['2026-06'].mrr).toEqual([200, 300, 0, 0, 100, 65]);
    expect(out['2026-06'].sales.slice(0, 2)).toEqual([1, 1]);
    expect(out['2026-06'].freetrials).toBe(2);
    expect(out['2026-06'].leads).toBe(20);
    expect(out['2026-07']).toBeUndefined();
  });
  it('mantém fonte indisponível como falha e não como zero', async () => {
    fixtures.error = 'sem acesso';
    await expect(planningMarketingActualsQuery('2026-06', '2026-08').queryFn()).rejects.toThrow('sem acesso');
  });
});