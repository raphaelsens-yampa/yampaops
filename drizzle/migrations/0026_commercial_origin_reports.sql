CREATE OR REPLACE FUNCTION public.commercial_origin_sales(p_year integer)
RETURNS TABLE(email text, sale_date date, kind text, mrr numeric, origin_source text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_tatico_or_admin(auth.uid()) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH s AS (
    SELECT lower(c.customer_email) AS e,
      (c.converted_at AT TIME ZONE 'America/Sao_Paulo')::date AS d,
      COALESCE(c.is_reactivation, false) AS rec,
      COALESCE(c.mrr_net, c.mrr, 0) AS v,
      lower(COALESCE(c.origem_cliente, 'yampa')) AS own_origin
    FROM public.stripe_conversions c
    WHERE c.payment_status = 'paid' AND c.conversion_type = 'new'
      AND c.customer_email IS NOT NULL AND c.customer_email <> ''
      AND lower(c.customer_email) <> 'lau.marcelly@gmail.com'
      AND c.converted_at >= make_timestamptz(p_year, 1, 1, 0, 0, 0, 'America/Sao_Paulo')
      AND c.converted_at < make_timestamptz(p_year + 1, 1, 1, 0, 0, 0, 'America/Sao_Paulo')
  )
  SELECT s.e, s.d,
    CASE WHEN NOT s.rec THEN 'novo'
         WHEN lower(COALESCE(ch.o, sn.o, s.own_origin)) = '4blue' THEN 'recuperado_4blue'
         ELSE 'recuperado_yampa' END,
    s.v::numeric,
    CASE WHEN NOT s.rec THEN 'metabase' WHEN ch.o IS NOT NULL THEN 'churn' WHEN sn.o IS NOT NULL THEN 'snapshot' ELSE 'venda' END
  FROM s
  LEFT JOIN LATERAL (
    SELECT d.origem_cliente AS o FROM public.metas_churn_daily d
    WHERE s.rec AND lower(d.email) = s.e AND d.origem_cliente IS NOT NULL
      AND COALESCE(d.churn_at, d.data_ref_churn, d.data_ref_analise) < s.d
    ORDER BY COALESCE(d.churn_at, d.data_ref_churn, d.data_ref_analise) DESC LIMIT 1
  ) ch ON true
  LEFT JOIN LATERAL (
    SELECT a.origem_cliente AS o FROM public.metas_ativos_pagantes_daily a
    WHERE s.rec AND ch.o IS NULL AND lower(a.email) = s.e AND a.origem_cliente IS NOT NULL AND a.data_snapshot < s.d
    ORDER BY a.data_snapshot DESC LIMIT 1
  ) sn ON true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.commercial_origin_cohort_mrr(p_year integer)
RETURNS TABLE(email text, year_month date, mrr numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_tatico_or_admin(auth.uid()) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH em AS (
    SELECT DISTINCT lower(c.customer_email) AS e FROM public.stripe_conversions c
    WHERE c.payment_status = 'paid' AND c.conversion_type = 'new' AND c.customer_email IS NOT NULL
      AND c.converted_at >= make_timestamptz(p_year, 1, 1, 0, 0, 0, 'America/Sao_Paulo')
      AND c.converted_at < make_timestamptz(p_year + 1, 1, 1, 0, 0, 0, 'America/Sao_Paulo')
  ),
  last_day AS (
    SELECT date_trunc('month', d.data_snapshot)::date AS ym, max(d.data_snapshot) AS ds
    FROM public.metas_ativos_pagantes_daily d
    WHERE d.data_snapshot >= make_date(p_year, 1, 1) AND lower(COALESCE(d.status_assinatura, '')) = 'ativo'
    GROUP BY 1
  )
  SELECT em.e, l.ym, max(COALESCE(d.mrr, 0))::numeric
  FROM last_day l
  JOIN public.metas_ativos_pagantes_daily d ON d.data_snapshot = l.ds AND lower(COALESCE(d.status_assinatura, '')) = 'ativo'
  JOIN em ON em.e = lower(d.email)
  GROUP BY em.e, l.ym;
END;
$function$;

REVOKE ALL ON FUNCTION public.commercial_origin_sales(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.commercial_origin_cohort_mrr(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commercial_origin_sales(integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.commercial_origin_cohort_mrr(integer) TO authenticated, service_role;