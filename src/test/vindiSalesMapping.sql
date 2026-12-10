-- Read-only checks for the Vindi-area reassignment requested on 2026-12-10.
-- Each assertion raises division-by-zero if the persisted rule is violated.
SELECT 1 / CASE WHEN NOT EXISTS (
  SELECT 1 FROM public.commission_price_map WHERE lower(trim(area)) = 'vindi'
) THEN 1 ELSE 0 END AS no_vindi_area_prices;

SELECT 1 / CASE WHEN (
  SELECT count(*) FROM public.commission_price_map m
  JOIN public.profiles p ON p.user_id = m.seller_user_id
  WHERE m.price_id IN ('vindi_plan_641124', 'vindi_plan_663971')
    AND m.area = 'Sales' AND m.seller_label = 'Izadora Nogueira'
    AND p.full_name = 'Izadora Nogueira'
) = 2 THEN 1 ELSE 0 END AS reassigned_prices_have_izadora;

SELECT 1 / CASE WHEN NOT EXISTS (
  SELECT 1 FROM public.stripe_conversions c
  JOIN public.commission_price_map m ON m.price_id = c.stripe_price_id
  WHERE m.price_id IN ('vindi_plan_641124', 'vindi_plan_663971')
    AND (c.area IS DISTINCT FROM 'Sales'
      OR c.assigned_seller_id IS DISTINCT FROM m.seller_user_id)
) AND EXISTS (
  SELECT 1 FROM public.stripe_conversions
  WHERE stripe_price_id = 'vindi_plan_663971'
) THEN 1 ELSE 0 END AS sales_share_price_attribution;