// Recover missing historical payments, not today's subscription price or another invoice.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import Stripe from 'npm:stripe@14.21.0';
import { z } from 'npm:zod@3';
import { recurringMonths } from '../_shared/historicalInvoice.ts';
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const schema = z.object({ days: z.number().int().min(1).max(365).default(30), from: z.string().datetime({ offset: true }).optional(), to: z.string().datetime({ offset: true }).optional(), starting_after: z.string().regex(/^in_/).optional(), invoice_ids: z.array(z.string().regex(/^in_/)).max(100).optional(), dry_run: z.boolean().default(false) });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
  if (!url || !key || !stripeKey) return json({ error: 'Missing configuration' }, 500);
  const sb = createClient(url, key);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = await sb.auth.getUser(token);
  if (!auth.user) return json({ error: 'unauthorized' }, 401);
  const { data: admin } = await sb.rpc('has_role', { _user_id: auth.user.id, _role: 'admin' });
  if (!admin) return json({ error: 'forbidden' }, 403);
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  const b = parsed.data;
  const stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16' });
  const result = { scanned: 0, inserted: 0, skipped: 0, failed: 0, unmapped: 0, errors: [] as string[], dry_run: b.dry_run, has_more: false, next_cursor: null as string | null };
  try {
    const from = Math.floor((b.from ? Date.parse(b.from) : Date.now() - b.days * 86400000) / 1000);
    const to = Math.floor((b.to ? Date.parse(b.to) : Date.now()) / 1000);
    if (from >= to) return json({ error: 'Invalid period' }, 400);
    const page = b.invoice_ids ? null : await stripe.invoices.list({ status: 'paid', limit: 100, created: { gte: from, lt: to }, ...(b.starting_after ? { starting_after: b.starting_after } : {}), expand: ['data.charge'] });
    const invoices = b.invoice_ids ? await Promise.all(b.invoice_ids.map(id => stripe.invoices.retrieve(id, { expand: ['charge'] }))) : page?.data ?? [];
    result.has_more = page?.has_more ?? false;
    result.next_cursor = result.has_more ? page?.data.at(-1)?.id ?? null : null;
    // Chronological processing makes earlier recovered records available to later changes.
    invoices.sort((a, c) => (a.status_transitions.paid_at ?? a.created) - (c.status_transitions.paid_at ?? c.created));
    for (const inv of invoices) {
      result.scanned++;
      if (inv.status !== 'paid' || inv.amount_paid <= 0 || !['subscription_create','subscription_update'].includes(inv.billing_reason ?? '')) { result.skipped++; continue; }
      const charge = typeof inv.charge === 'object' ? inv.charge : null;
      if (charge?.refunded || charge?.disputed) { result.skipped++; continue; }
      const subId = typeof inv.subscription === 'string' ? inv.subscription : inv.subscription?.id;
      if (!subId) { result.skipped++; continue; }
      let lines = inv.lines.data;
      if (inv.lines.has_more) {
        lines = [];
        for await (const line of stripe.invoices.listLineItems(inv.id, { limit: 100 })) lines.push(line);
      }
      for (const line of lines) {
        if (!line.price?.recurring || line.proration || line.amount <= 0) continue;
        try {
          const price = line.price, months = recurringMonths(price);
          if (months <= 0) continue;
          const { data: existing, error: exErr } = await sb.from('stripe_conversions').select('id').eq('stripe_subscription_id', subId).eq('stripe_price_id', price.id).limit(1);
          if (exErr) throw exErr;
          if (existing?.length) { result.skipped++; continue; }
          const customerId = typeof inv.customer === 'string' ? inv.customer : inv.customer?.id;
          if (!customerId) continue;
          const email = inv.customer_email?.trim().toLowerCase() ?? null;
          const paidAt = new Date((inv.status_transitions.paid_at ?? inv.created) * 1000).toISOString();
          const { data: duplicate, error: dupErr } = await sb.from('stripe_conversions').select('id').eq('stripe_customer_id',customerId).eq('stripe_price_id',price.id).eq('converted_at',paidAt).limit(1);
          if (dupErr) throw dupErr;
          if (duplicate?.length) { result.skipped++; continue; }
          const { data: pm, error: mapErr } = await sb.from('commission_price_map').select('area,offer_name,plan_name,price_name,seller_user_id').eq('price_id', price.id).limit(1).maybeSingle();
          if (mapErr) throw mapErr;
          if (!pm) result.unmapped++;
          const discount = line.discount_amounts.reduce((sum, d) => sum + d.amount, 0) / 100;
          const gross = line.amount / 100;
          const mrr = Math.round(gross / months * 100) / 100;
          const mrrNet = Math.round((gross - discount) / months * 100) / 100;
          const { data: cls, error: clsErr } = await sb.rpc('classify_stripe_conversion_at', { p_customer_id: customerId, p_email: email, p_price_id: price.id, p_mrr: mrr, p_at: paidAt });
          if (clsErr) throw clsErr;
          const c = cls?.[0];
          if (!c) throw new Error('Missing classification');
          if (!b.dry_run) {
            const row = { stripe_event_id: `recover_invoice_${inv.id}_${price.id}`, stripe_subscription_id: subId, stripe_customer_id: customerId, stripe_price_id: price.id, stripe_invoice_id: inv.id, customer_email: email,
              area: pm?.area ?? 'desconhecida', product_name: pm?.offer_name ?? line.description, plan_name: pm?.plan_name ?? pm?.price_name ?? price.nickname ?? line.description,
              mrr, mrr_net: mrrNet, gross_amount: gross, net_amount: gross - discount, discount_amount: discount, net_amount_source: 'invoice', converted_at: paidAt,
              conversion_type: c.conversion_type, previous_mrr: c.previous_mrr, previous_price_id: c.previous_price_id, previous_conversion_id: c.previous_conversion_id, is_reactivation: c.is_reactivation,
              assigned_seller_id: pm?.seller_user_id ?? null, attribution_source: 'stripe_history_reconciliation', origem_cliente: 'yampa', payment_status: 'paid', payment_checked_at: new Date().toISOString() };
            const { error } = await sb.from('stripe_conversions').insert(row);
            if (error) throw error;
          }
          result.inserted++;
        } catch (e) { result.failed++; result.errors.push(`${inv.id}: ${(e as Error).message}`); }
      }
    }
    return json({ ok: result.failed === 0, ...result });
  } catch (e) { return json({ error: (e as Error).message, ...result }, 500); }
});
