CREATE TABLE public.commercial_annual_plans (year integer PRIMARY KEY CHECK (year BETWEEN 2027 AND 2100), target_mrr numeric NOT NULL CHECK(target_mrr > 0), settings jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(settings)='object'), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.commercial_annual_plans TO authenticated;
GRANT ALL ON public.commercial_annual_plans TO service_role;
ALTER TABLE public.commercial_annual_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gestores consultam plano anual" ON public.commercial_annual_plans FOR SELECT TO authenticated USING(public.is_tatico_or_admin(auth.uid()));
CREATE POLICY "Gestores criam plano anual" ON public.commercial_annual_plans FOR INSERT TO authenticated WITH CHECK(public.is_tatico_or_admin(auth.uid()));
CREATE POLICY "Gestores alteram plano anual" ON public.commercial_annual_plans FOR UPDATE TO authenticated USING(public.is_tatico_or_admin(auth.uid())) WITH CHECK(public.is_tatico_or_admin(auth.uid()));
INSERT INTO public.commercial_annual_plans(year,target_mrr) VALUES(2027,462000);