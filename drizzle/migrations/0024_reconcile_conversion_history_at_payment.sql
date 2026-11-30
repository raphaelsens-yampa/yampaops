CREATE OR REPLACE FUNCTION public.reconciled_conversion_kind(p_mrr numeric, p_previous numeric, p_official text, p_reactivation boolean)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT CASE WHEN p_reactivation THEN 'new' WHEN p_official = 'regular' THEN 'renewal'
 WHEN coalesce(p_previous,0) <= 0 THEN 'new'
 WHEN round(p_mrr,2) > round(p_previous,2) THEN 'upsell'
 WHEN round(p_mrr,2) < round(p_previous,2) THEN 'downgrade' ELSE 'renewal' END;
$$;
REVOKE ALL ON FUNCTION public.reconciled_conversion_kind(numeric,numeric,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reconciled_conversion_kind(numeric,numeric,text,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.classify_stripe_conversion_at(p_customer_id text, p_email text, p_price_id text, p_mrr numeric, p_at timestamptz, p_self_id uuid DEFAULT NULL, p_evidence_until date DEFAULT NULL)
RETURNS TABLE(conversion_type text, previous_mrr numeric, previous_price_id text, previous_conversion_id uuid, is_reactivation boolean, evidence text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
 v_email text := lower(trim(coalesce(p_email,'')));
 v_day date := (coalesce(p_at,now()) AT TIME ZONE 'America/Sao_Paulo')::date;
 v_month date := date_trunc('month',v_day)::date;
 v_until date := greatest(v_day,coalesce(p_evidence_until,v_day));
 v_prev record; v_off record; v_before record;
 v_addon boolean := false; v_kind text; v_recovered boolean := false; v_base numeric := 0;
 v_name text;
BEGIN
 SELECT coalesce(plan_name,price_name,offer_name,'') INTO v_name FROM commission_price_map WHERE price_id=p_price_id LIMIT 1;
 IF coalesce(v_name,'')='' AND p_self_id IS NOT NULL THEN SELECT plan_name INTO v_name FROM stripe_conversions WHERE id=p_self_id; END IF;
 v_addon := coalesce(v_name,'') ~* 'bpo' AND coalesce(v_name,'') !~* 'time financeiro';
 SELECT s.id,s.mrr,s.stripe_price_id,s.converted_at,s.is_reactivation INTO v_prev
 FROM stripe_conversions s
 WHERE s.id IS DISTINCT FROM p_self_id AND s.payment_status='paid'
 AND s.converted_at < coalesce(p_at,now())
 AND ((p_customer_id IS NOT NULL AND s.stripe_customer_id=p_customer_id) OR (v_email<>'' AND lower(trim(s.customer_email))=v_email))
 AND ((coalesce(s.plan_name,'') ~* 'bpo' AND coalesce(s.plan_name,'') !~* 'time financeiro') = v_addon)
 ORDER BY s.converted_at DESC,s.id LIMIT 1;
 previous_conversion_id := v_prev.id; previous_price_id := v_prev.stripe_price_id;
 v_base := coalesce(v_prev.mrr,0); evidence := CASE WHEN v_prev.id IS NULL THEN 'first_paid_subscription' ELSE 'earlier_paid_conversion' END;
 IF NOT v_addon AND v_email<>'' THEN
   SELECT d.* INTO v_off FROM metas_ativos_pagantes_daily d
   WHERE lower(trim(d.email))=v_email AND d.company_id NOT LIKE 'stripe-bpo-%'
   AND d.status_assinatura ILIKE 'ativ%' AND d.data_snapshot>=v_month
   AND d.data_snapshot < (v_month+interval '1 month')::date AND d.data_snapshot<=v_until
   ORDER BY d.data_snapshot DESC,d.mrr DESC,d.id DESC LIMIT 1;
   SELECT d.* INTO v_before FROM metas_ativos_pagantes_daily d
   WHERE lower(trim(d.email))=v_email AND d.company_id NOT LIKE 'stripe-bpo-%' AND d.data_snapshot<v_day
   ORDER BY d.data_snapshot DESC,CASE WHEN d.status_assinatura ILIKE 'ativ%' THEN 0 ELSE 1 END,d.mrr DESC,d.id DESC LIMIT 1;
   v_kind := lower(v_off.classificacao_company);
   -- A second paid change in the same month is not another new/recovered account.
   IF v_prev.converted_at IS NOT NULL AND (v_prev.converted_at AT TIME ZONE 'America/Sao_Paulo')::date>=v_month THEN
     v_kind := NULL;
   ELSIF v_kind='recuperado' THEN
     v_recovered:=true; v_base:=0; evidence:='metabase_recovered';
   ELSIF v_kind='regular' THEN
     v_base:=p_mrr; evidence:='metabase_regular';
   ELSIF v_kind IN ('upsell','downsell') AND v_off.previous_mrr>0 THEN
     v_base:=v_off.previous_mrr; evidence:='metabase_plan_change';
   ELSIF p_price_id LIKE 'vindi_%' AND v_before.status_assinatura ILIKE 'ativ%' AND coalesce(v_before.gateway,'') NOT ILIKE 'vindi%' THEN
     v_base:=coalesce(v_before.mrr,v_base); evidence:='gateway_migration';
   ELSIF v_kind LIKE 'novo%' AND v_off.data_inicio>=v_month THEN
     v_base:=0; evidence:='metabase_new';
   ELSIF v_before.status_assinatura ILIKE 'ativ%' AND v_before.data_inicio<v_month THEN
     v_base:=coalesce(v_before.mrr,v_base); evidence:='metabase_prior_active';
   ELSIF v_before.status_assinatura ILIKE 'cancel%' AND v_before.data_cancelamento<v_day THEN
     v_recovered:=true; v_base:=0; evidence:='metabase_prior_churn';
   END IF;
 END IF;
 IF evidence IN ('first_paid_subscription','earlier_paid_conversion') AND NOT v_addon THEN
   IF EXISTS(SELECT 1 FROM stripe_churn_events c WHERE (lower(trim(c.customer_email))=v_email OR c.stripe_customer_id=p_customer_id) AND c.canceled_at<coalesce(p_at,now()) AND (v_prev.converted_at IS NULL OR c.canceled_at>v_prev.converted_at)) THEN
     v_recovered:=true;v_base:=0;evidence:='confirmed_prior_churn';
   END IF;
 END IF;
 previous_mrr:=greatest(coalesce(v_base,0),0); is_reactivation:=v_recovered;
 conversion_type:=reconciled_conversion_kind(p_mrr,previous_mrr,v_kind,v_recovered);
 IF previous_mrr=0 OR evidence IN ('metabase_regular','metabase_recovered','metabase_plan_change','metabase_new','metabase_prior_active','gateway_migration') THEN
   previous_conversion_id:=NULL; previous_price_id:=CASE WHEN previous_mrr>0 THEN coalesce(v_off.stripe_price_id,v_before.stripe_price_id) ELSE NULL END;
 END IF;
 RETURN NEXT;
END;
$$;
REVOKE ALL ON FUNCTION public.classify_stripe_conversion_at(text,text,text,numeric,timestamptz,uuid,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.classify_stripe_conversion_at(text,text,text,numeric,timestamptz,uuid,date) TO service_role;

CREATE OR REPLACE FUNCTION public.classify_stripe_conversion(p_customer_id text,p_email text,p_price_id text,p_mrr numeric,p_self_id uuid DEFAULT NULL)
RETURNS TABLE(conversion_type text,previous_mrr numeric,previous_price_id text,previous_conversion_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT c.conversion_type,c.previous_mrr,c.previous_price_id,c.previous_conversion_id FROM classify_stripe_conversion_at(p_customer_id,p_email,p_price_id,p_mrr,coalesce((SELECT converted_at FROM stripe_conversions WHERE id=p_self_id),now()),p_self_id) c;
$$;