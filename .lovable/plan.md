# Vindi no Cohort das campanhas

## O que será entregue
- Um botão **“Consultar Vindi (ao vivo)”** ao lado da consulta da Stripe no Cohort.
- A consulta usa os mesmos contatos e modos da Stripe, busca assinaturas da Vindi e grava status, plano, MRR líquido, ativação e cancelamento no Cohort.
- O Metabase continua sendo a fonte oficial e não será sobrescrito; a tabela e os arquivos exportados identificarão a fonte como **“Vindi (ao vivo)”**.
- A consulta terá progresso, cancelamento, atualização dos indicadores e mensagens de sucesso/erro.

## Verificação
- Testar a escolha da melhor assinatura e o cálculo de MRR da Vindi.
- Implantar a função e testar uma campanha real sem alterar resultados oficiais do Metabase.
- Conferir no navegador o botão, a consulta e a atualização da tabela.

## Detalhes técnicos
- Nova função `cohort-vindi-live`, com autenticação Admin/Tático, paginação e consulta à API da Vindi usando a chave já configurada.
- Ajustes somente em `CohortPanel.tsx` e nos rótulos/helpers do Cohort, sem mudar regras de metas ou vendas.