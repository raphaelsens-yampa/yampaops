-- Each failed rule raises division_by_zero; run with the database read-query tool.
SELECT rule, 1 / (actual = expected)::integer AS passed
FROM (VALUES
  ('origem anterior deve ser 4blue', public.commercial_4blue_recovery_eligible('yampa','yampa','+Lucro',179),false),
  ('origem anterior ausente não é 4blue comprovado',public.commercial_4blue_recovery_eligible(NULL,'yampa','+Lucro',179),false),
  ('retorno deve ser Yampa',public.commercial_4blue_recovery_eligible('4blue','4blue','+Lucro',179),false),
  ('Bônus Iluminismo não conta',public.commercial_4blue_recovery_eligible('4blue','yampa','Bônus Iluminismo',179),false),
  ('Bonus Iluminismo sem acento não conta',public.commercial_4blue_recovery_eligible('4blue','yampa','Bonus Iluminismo',179),false),
  ('MRR de 65 não conta',public.commercial_4blue_recovery_eligible('4blue','yampa','+Lucro',65),false),
  ('Time Financeiro de 1599 conta',public.commercial_4blue_recovery_eligible('4blue','yampa','Time Financeiro',1599),true),
  ('+Resultado de 1899 conta',public.commercial_4blue_recovery_eligible('4blue','yampa','+Resultado',1899),true),
  ('retorno válido conta',public.commercial_4blue_recovery_eligible('4blue','yampa','+Lucro',179),true)
) AS cases(rule,actual,expected);