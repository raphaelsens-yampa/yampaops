# Planejamento Comercial: campanha por mês e meta por plano e vendedor

## Objetivo
1. Informar, mês a mês, se haverá campanha e quanto de MRR ela deve trazer; nos meses sem campanha, a meta do mês continua a mesma e é redistribuída entre as outras origens.
2. Criar um bloco que distribui a meta da área por plano e por mês, e mostra o rateio por vendedor, cruzado com o planejamento por origem.

## 1. "Campanha no mês" na Sazonalidade do crescimento líquido

Em Premissas → Sazonalidade do crescimento líquido, cada mês ganha, ao lado do peso:
- Campanha no mês: Sim ou Não.
- MRR esperado com campanhas: campo em reais, habilitado só quando for Sim.
- Ações em massa: "Marcar todos como Sim", "Marcar todos como Não" e aplicar um mesmo MRR a um intervalo de meses.

Regras de cálculo:
- O New MRR total de cada mês não muda (segue meta anual, sazonalidade, equipe e churn).
- Mês com campanha: "Novo · Campanha" recebe o MRR informado. O restante do New MRR do mês é dividido entre as outras cinco origens, na proporção do split por origem.
- Mês sem campanha: "Novo · Campanha" fica em R$ 0 e todo o New MRR do mês é dividido entre as outras cinco origens, na mesma proporção.
- Mês com Sim e sem valor informado: usa o percentual de "Novo · Campanha" do split, como hoje.
- Se o MRR de campanha informado for maior que o New MRR do mês, o salvamento é bloqueado com aviso indicando o mês.
- Planos já salvos, sem essa informação, continuam iguais (todos os meses tratados como Sim, pelo percentual do split).
- Valores sempre inteiros, com arredondamento universal, e a soma das origens bate com o New MRR do mês.

Reflexos:
- A tabela "Split por origem" do Top-down passa a mostrar o valor mensal já redistribuído, com indicação dos meses sem campanha.
- O resumo de efeito das Premissas mostra o total de MRR de campanha no ano e quantos meses estão sem campanha.
- O bloco "Plano Comercial simulado × Meta oficial" das Metas Estratégicas não muda de total, só passa a usar o Upsell redistribuído.

## 2. Novo bloco "Meta da área por plano e vendedor"

Fica na aba Quotas, acima de "Quotas por vendedor".

Meta da área (por mês) = Novo · Campanha + Novo · Sem campanha + Recuperações + Upsell + Cross-sell. Origem 4blue fica fora.

Premissa nova: mix de planos, em percentual, para as cinco famílias (+Controle, +Lucro, +Clareza, +Resultado, Time Financeiro).
- Informado mês a mês, somando 100% em cada mês.
- Edição em massa: aplicar um mix a um intervalo de meses.
- Botão "Usar histórico": sugere o mix a partir das vendas pagas dos últimos 12 meses fechados, sem 4blue e sem Bônus Iluminismo. É só sugestão; nada é gravado até salvar.
- Cross-sell entra inteiro em Time Financeiro (regra já existente: BPO = Time Financeiro); o mix informado vale para as demais origens da área.

O que o bloco mostra, com seletor de visão:
- Por plano × mês: 12 linhas, uma coluna por plano, com MRR e quantidade estimada de vendas (MRR ÷ ticket do plano), total do mês e total do ano.
- Por origem × plano: para o mês escolhido (ou o ano), o cruzamento das cinco origens com os cinco planos.
- Por vendedor × mês: a meta por plano de cada vendedor, usando a participação dele nas quotas do mês. Só vendedores habilitados nas Premissas. Se o mês não tiver quotas, usa a mesma regra de rateio já aplicada às quotas.
- Linha de conferência: meta da área, total distribuído por plano e total das quotas dos vendedores, com a diferença destacada quando não baterem.

Ticket por plano: premissa editável por família, com sugestão vinda do mesmo histórico; sem ticket informado, a quantidade aparece como "—".

Exportar Excel do bloco (três visões em abas).

## Fora do escopo
- Gravar qualquer valor como meta oficial ou recriar metas Yampa.
- Mudar a meta anual, a curva mensal total ou o churn.
- Refazer "Cobertura de Pipeline".
- Alterar as quotas já salvas.

## Detalhes técnicos
- `AnnualSettings` (em `commercial_annual_plans.settings`, sem migration): `campaignByMonth?: boolean[12]`, `campaignMrrByMonth?: (number|null)[12]`, `planMixByMonth?: number[12][5]`, `planTickets?: (number|null)[5]`. Todos opcionais, para manter planos antigos válidos.
- `commercialTopDown.ts`: nova função pura `monthlyOriginSplit(newMrr, shares, campaignOn, campaignMrr)` com `allocateMoney`, usada por `buildAnnualPlan` (Upsell) e pela tabela de split; validação dos novos campos em `validateAnnual`; `normalizeAnnual` descarta listas inválidas.
- Novo `src/lib/planGoalDistribution.ts` (puro): `areaGoalByMonth`, `distributeByPlan`, `originPlanMatrix`, `sellerPlanGoals`, `suggestedPlanMix` (usa `planFamily`/`isExcludedPlan` e `planningOrigin`), todos conservando centavos.
- `commercialAssumptions.ts`: novas chaves no catálogo e em `ASSUMPTION_SETTING_KEYS`; `assumptionEffect` com totais de campanha.
- Componentes: `CampaignCalendar.tsx` (dentro de `AssumptionsPanel` e do diálogo Top-down), `PlanGoalDistribution.tsx` (aba Quotas), editor de mix em Premissas. Leitura do histórico pelo hook de histórico anual já existente, com `fetchAllPaged`.
- Testes: `commercialTopDown.test.ts` (mês sem campanha redistribui e conserva o total; valor informado; excesso bloqueado; plano antigo inalterado) e novo `planGoalDistribution.test.ts` (4blue fora, cross-sell em Time Financeiro, soma por plano = meta da área, rateio por vendedor = quota, mix inválido bloqueado).
- Conferência na tela com gravação interceptada, como nas entregas anteriores.
- Uma regra nova em AGENTS.md sobre o split mensal por origem e a distribuição por plano; memória do projeto atualizada com as duas regras de negócio.
