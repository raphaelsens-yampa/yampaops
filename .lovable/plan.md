# Fechamento do MRR de Novembro/2026

## Situação encontrada
- A tabela de fechamento mensal (`metas_ativos_pagantes_monthly`) não tem nenhum registro de novembro.
- A foto diária de 30/11 veio incompleta (403 linhas, R$ 24.097). As de 28/11, 29/11 e 01/12 vieram completas.

## Passos
1. Reler do Metabase a base oficial de ativos pagantes do último dia de novembro (30/11), substituindo a foto incompleta. Se o Metabase ainda devolver a foto incompleta, usar a última foto completa de novembro (29/11) e avisar.
2. Rodar o cálculo do BPO cross-sell da Stripe para essa data, com a regra atual: sem "Time Financeiro", sem duplicar quem o Metabase já conta, e mantendo quem está com pagamento em aberto.
3. Fechar novembro com `close_ativos_pagantes_month('2026-11-01')`. O fechamento grava o MRR oficial do Metabase, o BPO e o total.
4. Conferir em Metas Estratégicas se novembro aparece com o número fechado e trazer o valor final, separado em Metabase + BPO = total.
5. Deixar o mês pronto para receber depois o MRR do 2.0, que fica como uma parcela separada para não se misturar com o oficial.

## Detalhes técnicos
- Usar `ativos-ingest` com a data 30/11, depois `stripe-bpo-mrr-sync` com a mesma data.
- Antes de gravar, guardar uma cópia das linhas de 30/11.
