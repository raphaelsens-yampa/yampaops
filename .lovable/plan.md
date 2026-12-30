# Plano de MRR com a visão completa da operação

## Objetivo
Abrir o "New MRR" da seção Plano de MRR nas partes que hoje ficam escondidas dentro dele (Marketing por Campanhas, Marketing por Freetrials e Recuperação), com meta e realizado lado a lado, sem transformar a tabela em uma faixa de 40 colunas. A exportação para o Google Sheets acompanha a mesma abertura.

## O que passa a aparecer

A conta do mês continua fechando do mesmo jeito:

```text
New MRR = Campanhas + Freetrials + Recuperação + Cross-sell + Parcerias (4blue e outros)
Net MRR = New MRR + Upsell − Churn MRR − Downsell
```

Cross-sell (vendas de Complementos da Yampa) aparece em bloco próprio, do mesmo jeito que o Upsell. Parcerias (4blue e outros) fica sozinha no seu bloco. As duas já fazem parte do New MRR alvo hoje; abertas, a soma das partes bate com o total.

| Bloco | Colunas (cada uma com Alvo e Real.) |
|---|---|
| Marketing · Campanhas | Leads Campanhas, % Conv. Campanhas, New MRR Campanhas |
| Marketing · Freetrials | Freetrials, % Conv. Freetrials, New MRR Freetrials |
| Recuperação | Recuperação MRR (+ atingimento) |
| Cross-sell (Complementos) | Cross-sell alvo, Real., atingimento |
| Parcerias (4blue e outros) | Parcerias MRR alvo, Real., atingimento |
| New MRR total | New MRR alvo, Real., atingimento (como hoje) |
| Expansão | Upsell alvo, Real., atingimento (como hoje) |
| Saídas | Churn MRR, Churn %, Downsell (como hoje) |
| Resultado | Net MRR alvo, MRR fim previsto, Real. MRR fim (como hoje) |

De onde vem cada número:

- Alvos de Campanhas, Freetrials e Recuperação: as mesmas contas da seção Origem vs Conversão (split por origem do mês, premissas de conversão, ARPA e CPL). Nenhuma premissa nova.
- Real. Recuperação MRR: realizado oficial de recuperados do Metabase, que hoje é somado dentro do Real. New MRR.
- Real. New MRR Campanhas e Freetrials: vendas novas pagas do mês, separadas em "com campanha" e "sem campanha" pela mesma classificação já usada no split por origem.
- Real. Cross-sell: vendas pagas de Complementos do mês, pela mesma classificação do split por origem.
- Real. Parcerias: vendas pagas de clientes com origem 4blue no mês.
- Real. Freetrials: Freetrials iniciados no mês, da base diária de trials.
- Real. Leads Campanhas: leads registrados no Histórico de Campanhas para as campanhas daquele mês.
- Real. % Conv.: vendas realizadas ÷ leads (ou Freetrials) realizados do mês.

Mês sem dado realizado mostra "—", nunca zero.

## Navegação da tela (UX/UI)

- Faixa de resumo acima da tabela, com um cartão por bloco (Campanhas, Freetrials, Recuperação, Cross-sell, Parcerias, Upsell, Churn, Net MRR): alvo do ano, realizado até agora e atingimento.
- Seletor de visão logo acima da tabela:
  - Resumo (padrão): uma coluna de alvo e uma de realizado por bloco, cabendo na tela sem rolagem lateral.
  - Marketing: abre Campanhas e Freetrials com leads, conversão e New MRR.
  - Receita: Recuperação, Cross-sell, Parcerias (4blue e outros), New MRR total e Upsell.
  - Saídas e resultado: Churn, Churn %, Downsell, Net MRR e MRR fim.
  - Completa: todos os blocos juntos.
- Cabeçalho em duas linhas: a de cima com o nome do bloco em faixa colorida, a de baixo com Alvo / Real. / Ating.
- Coluna "Mês" fixa à esquerda e cabeçalho fixo no topo ao rolar.
- Linha "Total do ano" no rodapé, em cinza e negrito, com média nas colunas de percentual.
- A visão escolhida fica guardada no navegador.

## Exportação para o Google Sheets

- Aba "Plano de MRR" ganha as novas colunas na mesma ordem dos blocos da tela, com a linha "Total do ano" em cinza/negrito e média nas colunas de % (Taxa, Churn % e as duas conversões).
- Valores em dinheiro seguem como moeda sem centavos; leads e Freetrials como números inteiros.
- O texto de abertura da aba explica a conta `New MRR = Campanhas + Freetrials + Recuperação + Cross-sell + Parcerias (4blue e outros)`.
- Demais abas não mudam.

## Passos

1. Conferir nos dados reais as quatro fontes de realizado (recuperados do Metabase, vendas pagas com/sem campanha, Freetrials iniciados por mês, leads por campanha) e o que existe para os meses já fechados.
2. Criar o cálculo único da abertura mensal (alvos e realizados por bloco), com testes: a soma das partes do New MRR tem de ser igual ao New MRR do mês, em alvo e em realizado.
3. Passar a carregar os realizados por bloco junto com o plano.
4. Refazer a tabela do Plano de MRR com blocos, seletor de visão, cartões de resumo e linha de totais.
5. Atualizar a aba do Google Sheets e seus testes.
6. Conferir na tela (todas as visões) e com uma exportação de teste em planilha nova.

## Detalhes técnicos

- Novo helper puro `src/lib/planMrrBreakdown.ts`: recebe `PlanRow[]`, `AnnualSettings`, benchmarks de campanha e os realizados por bloco; reutiliza `originSplitForMonth`, `originConversionAnalysis` e `newMrrExclUpsell`. Tela e exportação consomem só esse helper.
- `RealizedMonth` ganha `recoveredMrr` (de `recuperados_mrr`, com o mesmo desconto 4blue já aplicado em `useCommercialPlan`); `newMrr` total não muda.
- Novo hook de realizados de marketing: vendas pagas do ano classificadas por `planningOrigin` (índices 0 Campanha, 1 Sem campanha, 4 Cross-sell e 5 Parcerias), Freetrials de `metas_trials_daily` por `data_freetrial`, leads de `campaign_history` + `campaign_history_values` por `ref_month`; leituras com `fetchAllPaged`, mês em São Paulo, excluindo lau.marcelly@gmail.com.
- Meses fora do plano anual (antes de jan/27) mostram só os realizados; alvos por bloco ficam vazios porque o split por origem só existe no plano anual.
- `PlanMrrBridge.tsx` passa a montar colunas a partir de uma lista declarativa de blocos, compartilhada com `planningSheetsExport.ts` para tela e planilha não divergirem.
- Sem mudança de banco e sem alteração na função de exportação (ela só recebe as abas prontas).

## Pontos a confirmar

- Real. Leads Campanhas depende do cadastro no Histórico de Campanhas; campanha sem leads lançados aparece como "—".
- Real. New MRR de Campanhas/Freetrials vem das vendas pagas e pode ter pequena diferença contra o total oficial do Metabase em meses fechados; nesse caso o Real. New MRR total continua sendo o oficial e a tabela mostra uma linha de aviso com a diferença não classificada, em vez de escondê-la em algum bloco.
- O filtro "sem 4blue" do planejamento, quando ativo, zera o realizado de Parcerias; a coluna mostra "—" nesse caso.
