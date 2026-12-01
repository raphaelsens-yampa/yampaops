# Revisão do "Atualizar MRR BPO/Vindi"

## Situação confirmada
A foto do Metabase de 01/12 já traz 41 clientes Vindi (R$ 5.650,69). A rotina ainda acrescenta 33 linhas Vindi (R$ 89,50 hoje; até R$ 456 em 29/11), o que duplica. As linhas de BPO da Stripe (11 linhas, R$ 5.489 em 01/12) também podem incluir planos "Time Financeiro", que são plano completo e não cross-sell.

## O que muda
1. A rotina deixa de ler a Vindi e para de criar linhas de complemento Vindi.
2. Da Stripe, só entram assinaturas de BPO cross-sell (BPO sem "Time Financeiro"), pela mesma regra usada no filtro Cross-sell.
3. Regra de soma do BPO: se o cliente não está no Metabase, entra com o valor do BPO; se já está, soma o add-on só quando o valor do Metabase for menor que base + BPO (evita contar duas vezes quem o Metabase já cobra com o BPO incluído).
4. Limpeza: apagar as linhas de complemento Vindi já gravadas e refazer o ajuste da foto mais recente, atualizando o resumo diário.
5. O botão passa a se chamar "Atualizar MRR BPO (cross-sell)".
6. Filtro Gateway "Vindi" em Metas Estratégicas passa a ler os clientes com gateway Vindi da própria foto do Metabase; "Stripe" deixa de descontar a Vindi calculada.

## Detalhes técnicos
- `stripe-bpo-mrr-sync`: remover bloco 1b e o loop de `vindiByEmail`; filtrar preços/assinaturas com `isCrossSellPlan` (nickname/produto sem "time financeiro"); o rebase de `stripe_bpo_mrr_runs` apaga também `stripe-bpo-vindi-%`.
- SQL de limpeza: `delete from metas_ativos_pagantes_daily where company_id like 'stripe-bpo-vindi-%'` (com backup), depois rodar o sync e recalcular `metas_snapshot_diario`.
- Gateway: `vindi` = `gateway='vindi'` nas linhas do Metabase; `stripe` = origem yampa e `gateway<>'vindi'`.
- Atualizar a regra correspondente no AGENTS.md.
