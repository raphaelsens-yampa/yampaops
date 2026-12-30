# Roadmap

## Plano de MRR — operação completa
- [x] Conferir fontes e abrir os cálculos de Marketing, Recuperação, Cross-sell e Parcerias
- [x] Refazer a navegação com visões e metas/realizados por bloco
- [x] Atualizar Sheets: 459 testes passaram; cinco visões e celular conferidos; planilha nova e atualização no mesmo link verificadas


## Origem vs Conversão (29/12/2026)
- [x] Seção própria no Planejamento Comercial com resumo anual e detalhe mensal por origem
- [x] Aba Origem vs Conversão na exportação para Google Sheets
- [x] 443 testes passaram; tela validou resumo anual, 24 linhas mensais e payload da exportação sem criar planilha real

## Quotas anuais e seleção de vendedores
- [x] Visão de janeiro a dezembro com edição individual e em massa, salva em conjunto
- [x] Eficiência somente para vendedores habilitados nas Premissas
- [x] 42 testes passaram; tela validou março–maio, gravação em conjunto, falha sem perder ajustes, recarga e somente habilitados (gravação simulada)

## Eficiência comercial em Quotas
- [x] Premissas ajustáveis R$200 e 12%, régua por vendedor e esforço por dia útil
- [x] Remover Cobertura de Pipeline sem alterar metas oficiais
- [x] 36 testes passaram; tela validou 50 vendas/417 Freetrials, conversão 15%/334 e bloqueio de 0%; sem gravação real

## Calendário mensal de contratações (21/12/2026)
- [x] Quantidade por mês nas Premissas e Top-down; planos antigos mantêm a data escolhida
- [x] Capacidade acumulada e rateio mensal; zero no ano preserva a distribuição sem contratação
- [x] 46 testes passaram; tela validou fevereiro/maio/dezembro, capacidade acumulada, recarga, Top-down e zero no ano com gravação simulada

## Mês de entrada do headcount (21/12/2026)
- [x] Seleção do mês nas Premissas e no Top-down, salva junto do plano anual
- [x] Equipe e capacidade só incluem contratações a partir do mês escolhido
- [x] Rateio mensal combina sazonalidade e equipe disponível, mantendo meta anual e churn
- [x] 42 testes passaram; tela validou julho, capacidade mensal e recarga com salvamento simulado, sem alterar premissas reais

## Aba Premissas e comparação nas Metas (21/12/2026)
- [x] Aba Premissas com 9 grupos, fonte, impacto, efeito imediato, salvar/descartar
- [x] Cobertura alvo, janela de quotas, funil e Potencial da Base guardados junto das premissas
- [x] Bloco "Plano Comercial simulado × Meta oficial" nas Metas Estratégicas, somente leitura
- [x] Testes e tela validados (gravação interceptada; premissas reais intactas)

## Ajustes do planejamento Geral (21/12/2026)
- [x] MRR Geral obrigatório, disclaimer e arredondamento universal
- [x] Origem 4blue no split com MRR e quantidade estimada
- [x] Validar usuários explicitamente ativos no headcount
- [x] 39 testes passaram; tela validou MRR Geral inteiro, .5 para cima, Origem 4blue/quantidade e exclusão de ex-colaboradores

## Planejamento Comercial 2027 (21/12/2026)
- [x] Meta anual R$462 mil registrada separadamente das metas oficiais
- [x] Top-down com base inicial explícita, churn, pesos mensais, prévia e persistência
- [x] Split por origem sem sobreposição e referência histórica paga sem 4blue
- [x] Headcount x Capacidade, equipe selecionável, produtividade e contratações previstas; histórico apenas como referência
- [x] 36 testes passaram; prévia, distribuição inválida, salvamento, origens, capacidade e recarga validados na tela em plano temporário removido

## Metas Operacionais — padrão Yampa (10/12/2026)
- [x] Filtro Todos, 4blue e Yampa com padrão Yampa no painel interno
- [x] Filtrar metas e realizados; geral como alternativa de Yampa, sem duplicar metas específicas
- [x] 22 testes passaram; padrão e três filtros validados em Sales/CS sem erros; links existentes de TV abrem ambos os placares

## Carteira de CS — clientes ativos e churns (10/12/2026)
- [x] Manter o CS responsável nos clientes em churn
- [x] Substituir os filtros por Ativos, Churns e Todos, sem limite de 90 dias
- [x] Testar a seleção e validar os dados e o encarteiramento na tela

## Relatórios Comerciais — recuperados 4blue e famílias de planos
- [x] Excluir retornos 4blue que não voltaram como Yampa fora de Bônus Iluminismo/R$65
- [x] Unificar aliases e cores dos planos; listar nomes sem enquadramento
- [x] 22 testes e 7 regras SQL autenticadas passaram; 23 recuperados 4blue / R$6.451,90 conciliados nos gráficos e tabelas
- [x] Enquadrar os nomes restantes: BPO → Time Financeiro, Bônus Iluminismo fora, e-mails sem plano definidos pelo usuário

## Relatórios Comerciais — distribuição anual de planos
- [x] Trazer o plano de cada venda com a classificação existente
- [x] Tabela por tipo/plano com quantidade, MRR e permanência ativa; pizzas de quantidade e MRR
- [x] 7 testes passaram; totais anuais conciliados e gráficos/tabelas validados com dados reais em desktop e celular

## Relatórios Comerciais — Novas Vendas × Origem e cohort (09/12/2026)
- [x] Criar subseção Sales e primeira aba com visão anual e mês a mês de 2026
- [x] Classificar Novo (Metabase) e recuperados pela origem anterior ao cancelamento (2026: 1.001 / 275 Yampa / 75 4blue)
- [x] Cohort por origem e safra com LT e LTV; 13 testes passaram e tela validada sem erros

## Cohort de campanhas — consulta Vindi ao vivo (09/12/2026)
- [x] Adicionar botão Vindi com os mesmos critérios da Stripe, preservando o Metabase
- [x] 4 testes da integração + 7 testes do Cohort passaram; campanha temporária identificou 3/3 clientes e reconsulta preservou o Metabase; dados de teste removidos

## Metas Estratégicas — atualização Cross-sell (07/12/2026)
- [x] Identificar bloqueio quando a base de clientes chega antes dos totais oficiais
- [x] Atualizar a última base completa do mês e recarregar o estoque Cross-sell e filtros
- [x] 12 testes passaram; botão atualizou base de 06/12: Cross-sell R$ 11.678 / 22 clientes, total R$ 323.622,40; valores persistem ao reabrir e novembro permanece R$ 326.894,84

## Conversões por Área — conciliação 2026 (30/11/2026)
- [x] Incluir vendas e recuperações da lista oficial do Metabase ausentes no painel (465, nov/2025–nov/2026)
- [x] Reclassificar 320 cobranças pela lista do Metabase (renovações deixam de ser venda nova)
- [x] Conciliação mensal por cliente: contagens batem com o Metabase (diferença só de BPO avulso/cross-sell)

## Metas Estratégicas — NET MRR por origem (30/10/2026)
- [x] Reproduzir Yampa com crescimento positivo e NET negativo; comparar fotos mensais e fluxos
- [x] Calcular NET pela variação do MRR da mesma origem entre meses consecutivos e exibir valores negativos/zero
- [x] 9 testes passaram; conferido na tela: outubro Yampa +R$ 953,46 e 4blue −R$ 1.820; sem alterar metas cadastradas

## Metas Estratégicas — projeção geral por origem (30/10/2026)
- [x] Reproduzir novembro com meta incorreta e confirmar mistura de metas gerais/Yampa no denominador
- [x] Isolar fatores gerais e preservar metas específicas cadastradas por origem
- [x] Executar 23 testes e validar na tela: geral Nov R$ 349.031/Dez R$ 352.521; Yampa Nov R$ 315.000/Dez R$ 320.000 preservados

## Metas Operacionais — dias sem base (30/10/2026)
- [x] Remover a nota do rodapé
- [x] Usar pagamentos confirmados na Stripe para dias sem base fechada, incluindo 29/10
- [x] Validar testes e 29/10 no sistema e na TV (R$ 1.777)

## Metas Táticas — Recuperados FT como vendas + padrão do placar (30/10/2026)
- [x] Recuperados FT somam como venda nova em "Vendas do dia / no período" (contados na fonte do realizado, sem duplicar o MRR)
- [x] Testar a regra e validar no navegador o card de vendas com a nota de low-touch + recuperados FT
- [x] Placar da direita abre por padrão em "MRR do dia"

## Metas Táticas — Vendas no Período com low-touch (30/10/2026)

- [x] Contar as vendas Low-touch no card de meta "Vendas no período" (outubro: 90 de 132, antes 73)
- [x] Testar a partição (low-touch soma em Vendas e em Upsell, nunca nas demais métricas) e validar no navegador sem duplicar o card pequeno

## Metas Táticas — filtro de período "de até" (30/10/2026)

- [x] Seletor Hoje / 7 dias / 30 dias / Mês atual / Trimestre atual / Personalizado, com data "de" e "até"
- [x] Acumular realizados e metas do período nos cards, no placar e na missão individual (metas somadas por dia útil)
- [x] Limitar o intervalo a no máximo 1 ano e paginar as leituras de volume (1.086 conversões pagas em 2026)
- [x] Validar no navegador: hoje inalterado (meta diária consolidada), 7 dias (9 de 30), mês (73 de 132 = 6×22 dias úteis) e personalizado 15/10–30/10; 179 testes e typecheck OK

## Precificação — Tabela de Serviços (27/10/2026)
- [x] Ordenação por valores nos cabeçalhos das colunas (validada no navegador)
- [x] Custo/mês, Custo Total, Mínimo/mês e Mínimo Total independentes (validado no navegador)
- [x] Reordenar a sequência das colunas (arrastar o cabeçalho), com posição salva no navegador (validado: Produto movido e mantido após recarregar)


## Precificação Serviços — salvamento da Keila (27/10/2026)
- [x] Reproduzir a recusa de salvamento na conta da Keila
- [x] Publicar o catálogo de forma atômica respeitando as permissões de precificação
- [x] Validar criação na conta da Keila, permanência após recarregar e formulário preservado em falha; 3 testes passaram e catálogo original restaurado após a verificação

## Bases de campanhas — telefone da Stripe e do Metabase (21/10/2026)
- [x] Salvar o telefone da conta de cobrança na Stripe quando a campanha é consultada em tempo real
- [x] Cruzar também o telefone das bases do Metabase (pré-churn e churn) por e-mail
- [x] Testar a ordem de prioridade das fontes e validar a cobertura na tela (160 testes; 7→89 telefones em 116 clientes; 0→5 em 35 clientes)

## Bases de campanhas — telefone e campanha (21/10/2026)
- [x] Incluir telefone disponível na base e nome da campanha na tabela e nos arquivos CSV/XLSX
- [x] Validar com clientes reais e testar o cruzamento dos telefones (5 testes; CSV com 116 clientes e 7 telefones disponíveis)

## Atendimentos — caixas de entrada e CSAT (19/10/2026)
- [x] Permitir marcar mais de uma caixa de entrada (soma das caixas; "(sem caixa)" disponível)
- [x] Testar a regra de multisseleção e validar os totais na tela (682 geral; 433 com duas caixas; 260 com uma)
- [x] Adicionar gauge de CSAT (score, nota média, respostas) e validar com setembro (87,9%) e março (74,2%)

## Recuperações táticas — filtros históricos (19/10/2026)
- [x] Adicionar trimestre atual e período personalizado limitado a um ano
- [x] Carregar o histórico completo do período e a comparação anterior
- [x] Testar limites e validar filtros no painel (12 testes; consulta de 2025 e bloqueio acima de um ano verificados)

## Vendas 4blue — cobertura 2026 (19/10/2026)
- [x] Corrigir paginação da importação diária e testar leitura histórica completa
- [x] Completar as vendas de 2026 e reconciliar cada mês com o Metabase (453 adicionadas; 532 no ano disponível)
- [x] Validar os totais na tela: 2026 R$ 34.580/532; Q2 R$ 12.025/185; Q3 R$ 11.310/174; reexecução sem duplicatas

## Funis CRM (17/09/2026)
- [x] Auditoria e correção dos fechamentos duplicados (ganhos/perdidos inflados)
- [x] Trocar card "Movimentações" por "MRR Gerado" (1a linha, ao lado de Ticket Médio Ganho) e descer "Ciclo médio de fechamento"

## Metas Operacionais (25/09/2026)
- [x] Criar placar north star Sales/CS com Mês, Semana e Dia
- [x] Adicionar permissões independentes para os placares Sales e CS
- [x] Renomear os agregadores nos relatórios para New MRR e Churn MRR
- [x] Validar cálculos, acesso e visual em desktop/celular
- [x] Metas Operacionais como 3ª aba; renomear Acompanhamento Metas → Metas Estratégicas; meses fechados com status Atingido/Abaixo/Acima
- [x] Usar Stripe no Realizado do dia vigente e Metabase nos dias anteriores, igual às Metas Táticas

## Planejamento Comercial (01/10/2026)
- [x] Seção própria no menu (grupo Sales) com Plano de MRR, Quotas e Cobertura de pipeline
- [x] Validar números e fluxo de edição no preview com o usuário

## Conversões por Área (14/10/2026)
- [x] Corrigir filtros, datas, contribuição MRR e conciliação de gráficos/exports
- [x] Agrupar Time Financeiro e BPO como "Time Financeiro" nos gráficos por plano
- [x] Renomear plano "+Controle À Vista" para "+Controle" nos registros
- [x] Corrigir paginação, atualização após edição, líquido em lote e apresentação
- [x] Migrar modelos depreciados da Auditoria IA conforme aprovação
- [x] Validar testes, dados reais e fluxos no navegador

## Conversões por Área — gráficos, cards e ranking (15/10/2026)
- [x] Ordenar "Conversões por Plano (quantidade)" do maior para o menor, independente do gráfico de MRR
- [x] Alternar estilo coluna/pizza nos dois gráficos por plano
- [x] Incluir/retirar rótulos de quantidade e % na apresentação dos gráficos
- [x] Validar os novos estilos no navegador
- [x] Ranking de Vendedor abaixo da tabela de vendas por plano (nome, quantidade, MRR produzido)
- [x] "Sem Vendedor" assumir o nome da área como vendedor nos painéis
- [x] Listar vendas com área "desconhecida" para correção manual pelo usuário
- [x] Remover cards Contração MRR e Renovações; excluir downgrade/renovação de MRR e quantidades
- [x] Card Conversões = Novas Vendas + Recuperados + Upsell; card Nova Venda → "New MRR" (Novas + Recuperados)
- [x] Reorganizar os 4 cards restantes em uma linha
- [x] Corrigir rótulos (quantidade/%) que não aparecem no modo pizza
- [x] Filtro de Tipo: remover Downgrade e Renovação e incluir Recuperação








## Ranking de Vendedor (15/10/2026)
- [x] Toggle no card "Ranking de Vendedor" para ordenar por Quantidade ou MRR Produzido
- [x] Listar vendas com Vendedor "Sales" sem vendedor apropriado (assigned_seller_id null) para correção manual
- [x] Listar vendas com Vendedor "Sales" sem vendedor apropriado — 2-5 Eduarda Nunes, 6 Leticia Calor atribuídos; venda 1 (mercadoprecojusto2429) fica sem vendedor, exibindo "Sales"
- [x] Atribuir assigned_seller_id nas vendas conforme resposta do usuário
- [x] Corrigir página em branco: rótulos dos gráficos liam payload indefinido do recharts e derrubavam a página (agora usam índice da série)
- [x] Validar no navegador: toggles Quantidade/MRR/% nos dois gráficos (colunas e pizza), ranking por Quantidade (Eduarda 108 em 1º) e por MRR (Leticia 1º), sem erros de página

## Conversões por Área — toggle "Ambos" e confirmação de unicidade (15/10/2026)
- [x] Toggle "Ambos" nos gráficos por Plano (valor fora + % dentro, em colunas e pizza)
- [x] Confirmar que cada conversão conta apenas no mês de `converted_at` (sem duplicidade por evento ou assinatura)

## Conversões por Área — filtro de origem 4blue (15/10/2026)
- [x] Coluna origem_cliente em stripe_conversions + backfill por e-mail
- [x] Função stripe-4blue-sync (cron diário 3h45): insere vendas 4blue "novo pagante" do Metabase ausentes no Stripe (79 na 1ª execução) e preenche origem das conversões Stripe
- [x] Filtro "Origem" (Todas / Só 4blue / Sem 4blue) afetando cards, gráficos, ranking, tabela e exports
- [x] Validado: 92 (4blue) + 243 (sem 4blue) = 335 (todas); testes 22/22

## Conversões por Área — origem 4blue corrigida e toggles dos gráficos por área (15/10/2026)
- [x] Só as 79 vendas do sync (PROFIT, R$ 65) mantêm origem 4blue; as 24 conversões do Stripe marcadas por e-mail voltaram para yampa
- [x] stripe-4blue-sync não carimba mais origem_cliente em conversões do Stripe (Stripe é sempre yampa)
- [x] Vendas 4blue entram com área Parceria
- [x] "Distribuição por Área": rótulos só Quantidade ou %
- [x] "Acréscimo de MRR por Área": rótulos só MRR ou %
- [x] Validado no navegador: cada card oferece apenas as duas opções pedidas, sem erros de página

## Metas Táticas — Upsell low-touch conta como Upsell (15/10/2026)
- [x] useLowTouchData: separar upsells (conversion_type "upsell", delta_mrr > 0) das vendas; vendas continuam sendo só "new"
- [x] TacticalOverview: "Clientes Upsell" e "MRR Upsell" somam os upsells low-touch do dia vigente (Stripe); histórico segue Metabase D-1
- [x] Testes em src/test/lowTouchPartition.test.ts (5 testes) e validação no navegador: Upsell 1 · R$ 30, Vendas do dia segue 2

## Filtro de Origem nas Metas (30/10/2026)
- [x] Estratégicas: auditado (já usa origem real, cliente a cliente)
- [x] Táticas: dias fechados e vendas Stripe/low-touch pela origem real
- [x] Operacionais: filtro de Origem + relatório do mês filtrado
- [ ] Metas específicas da Yampa — aguardando o usuário cadastrar/definir

## Resultado Projetado — tabela de churn previsto (30/10/2026)
- [x] Ordem padrão: data decrescente (mais recente no topo), empate por maior MRR
- [x] Colunas reorganizáveis arrastando o cabeçalho; ordem salva no navegador
- [x] Filtro por coluna: texto (cliente), data DD/MM, selects de tipo/origem/situação, MRR com >, <, =
- [x] Botão "Colunas" para ocultar/mostrar + "Mostrar tudo e limpar filtros"
- [x] Rodapé da tabela: clientes visíveis, filtros ativos e MRR somado
- [x] Testes em src/test/churnCaseTable.test.ts (7) + ordem padrão no projectedResult.test.ts
- [x] Validado no navegador: 45 linhas em 31/10 → 30/10, filtro 31/10 = 32, arraste persiste após recarregar

## Cadastro de Metas — filtro de Origem (30/10/2026)
- [x] Seletor "Origem" na linha de filtros: Todas as origens / Geral (sem origem) / Yampa / 4blue
- [x] Filtro vale para os cards de escopo e para a lista de metas
- [x] Helper puro src/lib/goalOriginFilter.ts + 4 testes (src/test/goalOriginFilter.test.ts)
- [x] Validado no navegador: 159 no total, 3 em Yampa, 156 em Geral

## Metas Táticas — seleção em lote em "Recuperações × base oficial" (01/11/2026)
- [x] Coluna de checkbox em cada linha + "selecionar todos" no cabeçalho (estado indeterminado)
- [x] Barra de ação: contagem de selecionados, "Marcar como Retido" e "Limpar seleção"
- [x] Gravação única com `in("id", ...)`, toast com a quantidade e recarga do painel
- [x] Helpers puros testados: toggleRecoverySelection / setAllRecoverySelection / pruneRecoverySelection
- [x] Painel não desmonta durante o recarregamento, então o diálogo continua aberto após salvar
- [x] Validado no navegador: 56 linhas, selecionar 2 → "2 clientes selecionados", selecionar todos → 56, limpar volta ao aviso; marcar 1 remove a linha e mantém o diálogo aberto

## Migração ActiveCampaign → RD Station (retomada 18/11/2026)
- [x] Fase 1: RD Station CRM conectado e testado (7 funis lidos); RD Marketing pendente de credenciais
- [x] Fase 2: sincronizar funis/etapas/negociações/tarefas do RD CRM — aguardando escolha dos funis
- [ ] Fase 3: telas lendo AC (histórico) + RD
- [ ] Fase 4: Chatwoot → notas no RD CRM
- [ ] Fase 5: RD Marketing (leads e etiquetas)
- [ ] Fase 6: desligar rotinas e chave do AC

## Vindi (novo gateway desde 23/11)
- [x] Chave de API salva e validada (produção)
- [x] Rotina vindi-sync (webhook + a cada hora) gravando vendas pagas e cancelamentos
- [x] Importação retroativa desde 23/11 (17 vendas pagas)
- [x] Somar Vindi nas telas de metas e relatórios (mesma base de conversões)
- [ ] Cadastrar planos Vindi no Mapa de Preços (área/vendedor) — aguardando usuário
- [ ] Configurar URL do webhook na Vindi — aguardando usuário

## Metas Operacionais — Vindi do dia
- [x] Identificar Vindi no relatório e unificar regras de pagamentos confirmados
- [x] Recarregar placar automaticamente sem apagar o conteúdo
- [x] 17 testes passaram; painel autenticado abriu sem erros e mantém o Metabase como fonte dos dias fechados (09/12 sem vendas Vindi pagas, realizado do dia R$ 0)
