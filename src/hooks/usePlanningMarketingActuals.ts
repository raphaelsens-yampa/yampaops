import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllPaged } from '@/lib/supabasePaged';
import { planningOrigin, type PlanningConversion } from '@/lib/commercialTopDown';
import type { MarketingActuals } from '@/lib/planMrrBreakdown';

/** Mesma leitura para tela e exportação; falhas não viram realizados zero. */
export const planningMarketingActualsQuery = (from: string, to: string, include4blue = true) => ({
  queryKey: ['planning-marketing-actuals', from, to, include4blue],
  queryFn: async (): Promise<MarketingActuals> => {
    const [sales, coupons, links, trials, campaigns, metrics] = await Promise.all([
      fetchAllPaged<PlanningConversion & { converted_at: string }>(() => supabase.from('stripe_conversions')
        .select('converted_at,customer_email,coupon_id,origem_cliente,plan_name,product_name,payment_status,conversion_type,is_reactivation,mrr,mrr_net,delta_mrr,stripe_event_id,attribution_source')
        .eq('payment_status', 'paid').gte('converted_at', `${from}-01T00:00:00-03:00`).lt('converted_at', `${to}-01T00:00:00-03:00`).order('id') as never),
      fetchAllPaged<any>(() => supabase.from('tactical_campaign_coupons').select('coupon_id').eq('is_campaign', true).order('coupon_id') as never),
      fetchAllPaged<any>(() => supabase.from('tactical_campaign_manual_links').select('email_norm,is_campaign').order('email_norm').order('id') as never),
      fetchAllPaged<any>(() => supabase.from('metas_trials_daily').select('id,company_id,data_freetrial')
        .gte('data_freetrial', `${from}-01`).lt('data_freetrial', `${to}-01`).order('id') as never),
      fetchAllPaged<any>(() => supabase.from('campaign_history').select('id,ref_month').gte('ref_month', `${from}-01`).lt('ref_month', `${to}-01`).order('id') as never),
      fetchAllPaged<any>(() => supabase.from('campaign_history_metrics').select('id,slug').eq('slug', 'leads_total').order('id') as never),
    ]);
    for (const result of [sales, coupons, links, trials, campaigns, metrics]) if (result.error) throw new Error(result.error);
    const out: MarketingActuals = {};
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
    const entry = (month: string) => out[month] ??= { mrr: Array(6).fill(null), sales: Array(6).fill(0), leads: null, freetrials: null };
    const ctx = { couponIds: new Set<string>(coupons.data.map(x => x.coupon_id)), manualByEmail: new Map<string, boolean>(links.data.map(x => [String(x.email_norm || '').trim().toLowerCase(), x.is_campaign])) };
    const covered = new Set<string>();
    for (const row of sales.data) {
      const part = planningOrigin(row, ctx);
      if (!part || (!include4blue && part.index === 5)) continue;
      const month = new Date(row.converted_at).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
      const a = entry(month);
      covered.add(month);
      a.mrr[part.index] = (a.mrr[part.index] ?? 0) + part.value;
      a.sales[part.index]++;
    }
    // A successful paid dataset establishes valid zero channels only in months with operations.
    for (const month of covered) entry(month).mrr = entry(month).mrr.map((v, i) => !include4blue && i === 5 ? null : v ?? 0);
    const seen = new Set<string>();
    for (const row of trials.data) {
      const month = String(row.data_freetrial).slice(0, 7);
      const key = `${row.company_id ?? row.id}|${row.data_freetrial}`;
      if (seen.has(key) || month > today) continue;
      seen.add(key);
      const a = entry(month); a.freetrials = (a.freetrials ?? 0) + 1;
    }
    if (campaigns.data.length && metrics.data.length) {
      const values = await fetchAllPaged<any>(() => supabase.from('campaign_history_values').select('campaign_id,actual_value')
        .in('campaign_id', campaigns.data.map(x => x.id)).in('metric_id', metrics.data.map(x => x.id)).order('id') as never);
      if (values.error) throw new Error(values.error);
      const months = new Map(campaigns.data.map(x => [x.id, String(x.ref_month).slice(0, 7)]));
      for (const v of values.data) {
        if (v.actual_value == null) continue;
        const a = entry(months.get(v.campaign_id)!); a.leads = (a.leads ?? 0) + Number(v.actual_value);
      }
    }
    return out;
  },
});
export const usePlanningMarketingActuals = (from: string, to: string, include4blue = true) => useQuery(planningMarketingActualsQuery(from, to, include4blue));