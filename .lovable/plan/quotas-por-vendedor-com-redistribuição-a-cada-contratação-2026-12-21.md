# Quotas por vendedor com redistribuição a cada contratação

## Objetivo
Cada contratação informada em Premissas → Calendário de contratações passa a aparecer em Quotas por vendedor como um novo vendedor a partir do mês de entrada. Daquele mês em diante, a meta precisa ser redistribuída incluindo essa pessoa, e o mesmo vale para cada nova entrada no ano.

## Como vai funcionar na tela

1. Novas colunas na tabela de quotas
   - Uma coluna por contratação prevista: "Contratação 1 · entra em Jul", "Contratação 2 · entra em Jul", "Contratação 3 · entra em Out" etc.
   - Antes do mês de entrada a célula fica bloqueada, mostrando "—". Do mês de entrada até dezembro vira campo editável.
   - Sem contratações no ano, a tabela fica igual à de hoje.

2. Etapas de redistribuição
   - O ano é dividido em etapas, uma por mês em que a equipe cresce. Exemplo com entradas em julho e outubro: Jan–Jun (equipe atual), Jul–Set (+1), Out–Dez (+2).
   - Uma faixa acima da tabela lista as etapas com a situação de cada uma: "Redistribuição pendente" ou "Redistribuída".
   - Os meses pendentes ficam destacados na tabela, com a diferença para o alvo em vermelho.

3. Trava de salvamento (opção escolhida: total igual ao alvo)
   - Em todo mês a partir da primeira contratação, a soma das quotas de todos, incluindo os novos vendedores, precisa bater com o Alvo do plano daquele mês.
   - Enquanto houver mês afetado com diferença, "Salvar quotas do ano" fica bloqueado e a tela diz quais meses faltam e quanto sobra ou falta em cada um.
   - Os meses anteriores à primeira contratação seguem a regra atual, sem trava.

4. Ajuda para redistribuir
   - Botão "Sugerir redistribuição" por etapa: divide o alvo de cada mês entre a equipe disponível, mantendo a proporção atual entre os vendedores existentes e dando ao novo vendedor uma parte igual à média deles. É só um ponto de partida; nada é gravado até salvar.
   - A Edição em massa passa a listar também as contratações e só aplica valores nos meses em que a pessoa já entrou.

5. Reflexos no restante do planejamento
   - Em "Meta da área por plano e vendedor", a visão por vendedor passa a incluir as contratações, com a mesma regra de rateio pelas quotas do mês.
   - Se o calendário de contratações mudar nas Premissas (mês ou quantidade), as etapas são recalculadas e os meses que deixarem de bater voltam a ficar pendentes.
   - Se uma contratação for removida das Premissas, a quota dela sai da soma e o mês volta a ficar pendente até ser redistribuído.

## Fora do escopo
- Gravar quotas como metas oficiais ou recriar metas Yampa.
- Criar usuários na plataforma para as contratações previstas.
- Alterar o Top-down, o split por origem ou a régua de Headcount x Capacidade.

## Detalhes técnicos
- As quotas dos vendedores cadastrados continuam em `commercial_plan_quotas` (por `seller_id`). As contratações previstas ainda não são usuários, então suas quotas ficam nas premissas do plano anual (`commercial_annual_plans.settings`), em um novo campo `hireQuotas` (por posição da contratação × 12 meses). Sem mudança de tabelas.
- `src/lib/annualQuotas.ts`: novos helpers puros `plannedHires(settings)` (lista de contratações com mês de entrada, a partir de `monthlyHires`), `hiringStages(settings)` (etapas), `quotaRedistributionIssues(view, stages)` (meses afetados cuja soma difere do alvo, tolerância de R$ 1) e `suggestRedistribution(...)`; `annualQuotaView` passa a receber as contratações como colunas adicionais com células indisponíveis antes da entrada.
- `validateAnnual`/`normalizeAnnual` em `commercialTopDown.ts` aceitam e limpam `hireQuotas` (valores inteiros não negativos; descarta posições além do total de contratações).
- `QuotasPanel.tsx`: colunas extras, faixa de etapas, destaque e bloqueio do botão salvar; o salvamento grava as quotas dos vendedores na tabela e as das contratações nas premissas, na mesma ação, informando erro se uma das duas falhar.
- `PlanGoalDistribution.tsx` recebe as colunas de contratação pela mesma `quotaView`.
- Testes em `src/test/annualQuotas.test.ts`: sem contratação nada muda; entrada em julho cria coluna bloqueada até junho; duas entradas no mesmo mês e entradas em meses diferentes geram as etapas corretas; mês afetado com soma diferente do alvo bloqueia; soma igual libera; sugestão conserva o alvo do mês.
- Memória do projeto atualizada com a regra de redistribuição obrigatória.
