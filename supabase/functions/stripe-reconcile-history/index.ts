import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const schema = z.object({ from: z.string().datetime({ offset: true }), to: z.string().datetime({ offset: true }), offset: z.number().int().min(0).default(0), limit: z.number().int().min(1).max(100).default(50), dry_run: z.boolean().default(true) });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return json({ error: 'Missing configuration' }, 500);
  const sb = createClient(url, key);
  const { data: auth } = await sb.auth.getUser((req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!auth.user) return json({ error: 'unauthorized' }, 401);
  const { data: admin } = await sb.rpc('has_role', { _user_id: auth.user.id, _role: 'admin' });
  if (!admin) return json({ error: 'forbidden' }, 403);
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  const b = parsed.data;
  if (Date.parse(b.from)>=Date.parse(b.to)) return json({ error: 'Invalid period' }, 400);
  try {
    const { data: rows, error } = await sb.from('stripe_conversions').select('id,stripe_customer_id,customer_email,stripe_price_id,mrr,converted_at,conversion_type,previous_mrr,previous_price_id,previous_conversion_id,is_reactivation,plan_name')
      .eq('payment_status','paid').gte('converted_at',b.from).lt('converted_at',b.to)
      .or('origem_cliente.is.null,origem_cliente.neq.4blue').order('converted_at').order('id').range(b.offset,b.offset+b.limit-1);
    if (error) throw error;
    const result = { scanned: rows?.length ?? 0, changed: 0, unchanged: 0, manual_preserved: 0, evidence: {} as Record<string,number>, changes: [] as any[], next_offset: b.offset+(rows?.length ?? 0), has_more: rows?.length===b.limit };
    for (const r of rows ?? []) {
      // BPO add-on baselines were separately reconciled; never replace them with software MRR.
      if (/bpo/i.test(r.plan_name ?? '') && !/time financeiro/i.test(r.plan_name ?? '')) { result.unchanged++; continue; }
      // Explicit, justified manual classifications are not automatically overwritten.
      const { data: manual, error: manualErr } = await sb.from('integration_sync_errors').select('payload').eq('entity_type','stripe_manual_edit').eq('ac_id',r.id).order('created_at',{ascending:false}).limit(1);
      if (manualErr) throw manualErr;
      const diff = manual?.[0]?.payload?.diff ?? {};
      if (['conversion_type','previous_mrr','is_reactivation'].some(k => k in diff)) { result.manual_preserved++; continue; }
      const at = new Date(r.converted_at);
      const month = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit'}).format(at);
      const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',year:'numeric',month:'numeric'}).formatToParts(at);
      const year = Number(parts.find(p=>p.type==='year')?.value), m = Number(parts.find(p=>p.type==='month')?.value);
      const until = new Date(Date.UTC(year,m,0)).toISOString().slice(0,10);
      const { data: cls, error: clsErr } = await sb.rpc('classify_stripe_conversion_at',{p_customer_id:r.stripe_customer_id,p_email:r.customer_email,p_price_id:r.stripe_price_id,p_mrr:r.mrr,p_at:r.converted_at,p_self_id:r.id,p_evidence_until:until});
      if (clsErr) throw clsErr;
      const c = cls?.[0];
      if (!c) throw new Error('Missing classification');
      result.evidence[c.evidence] = (result.evidence[c.evidence] ?? 0)+1;
      const patch = { conversion_type:c.conversion_type,previous_mrr:c.previous_mrr,previous_price_id:c.previous_price_id,previous_conversion_id:c.previous_conversion_id,is_reactivation:c.is_reactivation };
      if (r.conversion_type===patch.conversion_type && Number(r.previous_mrr)===Number(patch.previous_mrr) && r.is_reactivation===patch.is_reactivation) { result.unchanged++; continue; }
      if (!b.dry_run) {
        const { error: auditErr } = await sb.from('integration_sync_errors').insert({entity_type:'stripe_history_reconciliation',ac_id:r.id,error_message:'Conciliação autorizada com histórico oficial Metabase/Stripe',payload:{before:r,after:patch,evidence:c.evidence,requested_by:auth.user.id},resolved:true});
        if (auditErr) throw auditErr;
        const { error: updateErr } = await sb.from('stripe_conversions').update(patch).eq('id',r.id);
        if (updateErr) throw updateErr;
      }
      result.changed++;
      result.changes.push({id:r.id,month,before:r.conversion_type,after:c.conversion_type,reactivation:c.is_reactivation,evidence:c.evidence});
    }
    return json({ok:true,dry_run:b.dry_run,...result});
  } catch(e) {return json({error:(e as Error).message},500);}
});