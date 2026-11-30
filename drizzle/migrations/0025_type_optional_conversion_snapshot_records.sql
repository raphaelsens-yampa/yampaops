DO $repair$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.classify_stripe_conversion_at(text,text,text,numeric,timestamptz,uuid,date)'::regprocedure) INTO definition;
 IF position('v_prev record; v_off record; v_before record;' in definition)=0 THEN RAISE EXCEPTION 'Unexpected classification function definition'; END IF;
 EXECUTE replace(definition,'v_prev record; v_off record; v_before record;','v_prev record; v_off public.metas_ativos_pagantes_daily%ROWTYPE; v_before public.metas_ativos_pagantes_daily%ROWTYPE;');
END;
$repair$;