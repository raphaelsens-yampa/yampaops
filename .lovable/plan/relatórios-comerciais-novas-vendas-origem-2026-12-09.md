# Relatórios Comerciais — Novas Vendas × Origem

## Entrega
- Nova subseção **Sales → Relatórios Comerciais**, com a primeira opção **Novas Vendas × Origem** e acesso controlado pelo registro de permissões.
- Seletor de ano iniciado em **2026**, cards anuais e tabela mês a mês para **Novo**, **Recuperado Yampa** e **Recuperado 4blue**, com quantidade de vendas e MRR contratado.
- **Novo** usa o “novo pagante” oficial do Metabase. Recuperados usam a origem anterior ao cancelamento, buscada primeiro no histórico oficial de churn e depois na última foto ativa; quando não houver histórico, a tela indicará o fallback utilizado.
- Cohort por safra mensal e origem com clientes, MRR inicial, LT médio, LTV médio e receita acumulada. O acompanhamento usa as últimas fotos de cada mês no Metabase e cancelamentos posteriores à entrada.

## Verificação
- Testes das classificações, da prioridade da origem histórica, dos totais mensais e dos cálculos de LT/LTV.
- Conferir as contagens de 2026 com a base oficial e validar no navegador os cards, a visão mensal e o cohort.

## Detalhes técnicos
- Duas consultas SQL permissionadas para Admin/Tático: uma retorna as vendas e sua origem histórica; outra retorna o MRR mensal observado dos clientes do cohort, evitando carregar toda a base diária no navegador.
- Nova página React e helpers puros, sem alterar vendas, metas ou regras dos painéis existentes.