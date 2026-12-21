# Aba Premissas no Planejamento Comercial, com comparação nas Metas

## Objetivo
Reunir em uma aba única todas as premissas que o Planejamento Comercial usa, permitir ajustá-las ali e mostrar o resultado simulado ao lado das metas oficiais no painel de Metas. O cadastro oficial de metas não é alterado.

## O que o usuário verá

### 1. Nova aba "Premissas" em Sales → Planejamento Comercial
Fica ao lado de "Plano de MRR & Quotas" e "Potencial da Base". Cada premissa aparece em uma linha com: valor atual, de onde vem (informada, histórico ou calculada), se pode ser ajustada e o que ela afeta.

Grupos e premissas:

| Grupo | Premissas | Editável |
|---|---|---|
| Meta e base (Geral) | Meta de MRR em 31/12/2027; MRR inicial em 01/01/2027; Churn MRR mensal | Sim |
| Sazonalidade | 12 pesos mensais | Sim |
| Split por origem | Novo Campanha, Novo Sem campanha, Recuperações, Upsell, Cross-sell, Origem 4blue (soma 100%); ticket médio 4blue | Sim, com botão "Usar mix histórico de 2026" |
| Equipe e capacidade | Vendedores ativos considerados; capacidade por vendedor; produtividade (%); contratações previstas | Sim |
| Crescimento mensal | Cenário (Cadastrado, +5%, +10%, personalizado); base de crescimento cadastrada | Cenário sim; base só leitura |
| Histórico usado como referência | Churn médio dos 3 últimos meses fechados; último MRR oficial Geral; mix pago de 2026 | Só leitura |
| Funil e pipeline | Funil selecionado; taxa de ganho e ticket médio (3 meses); cobertura alvo | Funil e cobertura sim; taxa e ticket só leitura |
| Quotas | Janela de histórico para rateio (meses) | Sim |
| Potencial da Base | Origem, cenário (pessimista/realista/otimista), meses de rampa, trilhas de upsell e cross-sell | Sim |

Comportamento:
- Ao ajustar, um resumo no topo da aba mostra o efeito imediato: MRR final, New MRR necessário no ano, média mensal e vendedores necessários.
- Mantém as regras já definidas: MRR sempre Geral com o disclaimer, valores inteiros com arredondamento universal, headcount só com usuários ativos, capacidade sem valor presumido.
- Botões "Salvar premissas" e "Descartar alterações". Quem não pode editar vê tudo em modo leitura.
- O diálogo Top-down continua existindo e passa a ler e gravar as mesmas premissas, sem duplicar valores.

### 2. Comparação no painel de Metas
Em Metas Estratégicas, um bloco "Plano Comercial simulado × Meta oficial", somente leitura, mês a mês de 2027:
- MRR final, New MRR e Churn MRR do plano simulado ao lado da meta oficial cadastrada e da diferença em R$ e %.
- Meses sem meta oficial cadastrada aparecem como "sem meta cadastrada", sem inventar valor.
- Selo "simulação" e link para a aba Premissas. Aparece apenas quando as premissas estão válidas e salvas.

## Fora do escopo
- Gravar o plano como meta oficial (pode vir depois, com confirmação).
- Recriar metas Yampa removidas.
- Mudar regras de cálculo já existentes do Top-down, quotas ou pipeline.

## Detalhes técnicos
- `src/lib/commercialAssumptions.ts` (novo, puro e testado): monta o catálogo de premissas (grupo, rótulo, valor, fonte, editável, impacto) a partir das configurações anuais, do plano e do funil; e `compareWithGoals(planRows, officialGoals)` devolve plano, meta e diferença por mês, com meta ausente como nula.
- Premissas hoje guardadas só na tela (cobertura alvo, janela de quotas, funil escolhido, cenário/rampa/trilhas do Potencial da Base) passam a morar em `commercial_annual_plans.settings` (jsonb já existente), como campos opcionais validados por `normalizeAnnual`; não há mudança de tabela. O cenário de crescimento continua no navegador, pois é compartilhado com as Metas.
- `PipelineCoverage`, `QuotasPanel` e `BaseExpansionPanel` passam a receber esses valores por props com os padrões atuais (1, 6, "realista", 6), sem mudar seus cálculos.
- `src/components/planning/AssumptionsPanel.tsx` (novo) para a aba; `CommercialPlanning.tsx` ganha o `TabsTrigger` e compartilha o mesmo formulário com `CommercialTopDownPanel`.
- `src/components/goals/CommercialPlanComparison.tsx` (novo), montado em `MetabaseTracking.tsx` junto ao seletor de cenário, usando `useCommercialAnnualPlan(2027)` e `buildAnnualPlan`. Primeiro passo da implementação: confirmar de qual leitura as metas oficiais mensais de MRR Geral vêm em `MetabaseTracking` e reutilizá-la, sem nova consulta paralela. O bloco fica fora do placar de TV.
- Acesso: aba e bloco usam a área `planejamento_comercial` do `accessRegistry`.
- Testes: catálogo cobre todas as premissas de `AnnualSettings`; comparação com meta ausente, diferença zero e arredondamento; valores padrão quando o `settings` salvo não tem os campos novos.
- Verificação na tela: ajustar uma premissa, salvar, recarregar e conferir o reflexo no bloco de Metas.
