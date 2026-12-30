# Architecture decisions
- Operational origin targets use a scoped pure selector after scenario adjustment, resolving explicit Yampa before general fallback and linked tactical goal origins, so other goal screens keep their existing behavior.
- Monthly origin NET MRR is the difference between that origin's current as-of active-paying MRR and its immediately preceding month-end MRR; missing baselines remain unavailable, keeping NET aligned with total MRR growth without relying on incomplete classified flows.
- Growth scenario factors use only general goals and never modify explicit origin goals without an origin-specific baseline, preventing origin targets from diluting general projections.
- Operational daily actuals use confirmed Stripe and Vindi payments for today or days beyond the closed snapshot (and unavailable daily values), preserving valid closed zeros; internal and TV boards share this resolution.
- Shared service pricing is published through a permission-checked atomic database function; only confirmed saves update the local catalog, so non-admin authors cannot lose new services or leave the active version unset.
- Campaign cohort phone enrichment reads existing permission-filtered rows by email in one confidence order (phone stored by the live Stripe consult, then CRM, Chatwoot, sales contacts, then the Metabase pre-churn and churn bases), and the live Stripe consult stores the billing phone on the campaign contact; table and exports share enriched rows, without duplicating stored phone or campaign names.
- Recovery channel analysis owns its selected period fetch (including an equal-length previous period), independently of the tactical scoreboard range, so historical filters do not change current-day goals.
- Tactical period filters accumulate realized from dated records and sum daily goals over business days only; every read that can span the filter's window goes through `fetchAllPaged`, so wide historical ranges are neither truncated nor double-counted.
- 4blue sync reads every source page in snapshot/id order before email/start-date deduplication and existing-event checks, so historical sales are not truncated or repeated by daily runs.
- Conversões por Área uses shared pure filter/date/contribution helpers and one paginated period dataset for cards, charts, details and exports, so every slice reconciles without adding full upsell subscription MRR to growth.
- Audit AI model replacements preserve historical audit model identifiers; only current settings and selectable model references migrate, so past results remain traceable.
 
- Sidebar subsections are declarative labels on navigation items, rendered after permission filtering so empty ones stay hidden.

- Tactical Upsell is sourced from `tactical_customer_upsell_actual`, which compares each customer's total current and previous MRR so plan swaps cannot create artificial growth.- Pré-churn vem do card 221 do Metabase (`pre-churn-ingest` → `metas_pre_churn`, upsert por company+data_ref+tipo, cron diário); a base repete o cliente por dia, então a análise deduplica por cliente+tipo+data prevista de churn.
- Planejamento de Campanhas prevê a partir dos realizados do Histórico de Campanhas (investimento líquido, conversão, MRR, LTV/CAC): Esperado = média, Otimista/Pessimista = quartis 75/25.
- OnePage Diretoria reads only in-system data (Metas Estratégicas company aggregates/goals, daily snapshots, pre-churn, conversions); no static or externally generated data, so it never goes stale.
- Conversions count only when `stripe_conversions.payment_status = 'paid'` (set by stripe-webhook and the daily stripe-payment-reconcile job via `_shared/paymentStatus.ts`), so subscriptions created with failed/pending first payments never inflate any panel.
- Origin filters (Yampa/4blue) use each customer's own origin (`origin_monthly_realized`, `origin_daily_shares`, `stripeConversionOrigin`; unmarked Stripe = Yampa); never `metas_price_daily`.
- Resultado Projetado = foto oficial do Metabase do dia da consulta (`metas_snapshot_diario` total_mrr/ativos; origens rateadas pela última foto por cliente) + conversões pagas/recuperações desde a foto + média diária de vendas novas pagas dos últimos 5 dias úteis anteriores a hoje − pré-churn até amanhã (excluindo recuperados/retidos/pagos), via função pura testada; leituras com fetchAllPaged.
- Tabelas com controles de coluna mantêm ordenação, filtros e reordenação em helpers puros testados, e guardam ordem e colunas ocultas no navegador, para repetir iguais em qualquer tela.
- Tactical recovered MRR is reconciled per client against the active-paying snapshot before the recovery date; clients already in that base only preserve MRR and are excluded from the period MRR total, keeping it aligned with official MRR growth.
- Panels keep their previous content mounted while refetching (the loading gate only fires on the first empty read), so background refreshes after a save never unmount open dialogs or tables the user is working in.
- Potencial da Base (Planejamento Comercial) calcula toda projeção de upsell/cross-sell em `src/lib/baseExpansion.ts` (puro, testado) a partir da Carteira de CS ativa e da versão ativa da Precificação, para que preços e base nunca fiquem estáticos.
- Product usage (IE/Tier/PQL) comes only from the imported usage_empresas CSV template into `cs_product_usage`, replaced in full per import via `cs_product_usage_import`; screens join it by e-mail (highest IE per e-mail) through `src/lib/productUsage.ts`, keeping it separate from the Chatwoot-based relationship engagement.
- New MRR pacing (Metas Táticas) is computed by pure helpers in `src/lib/newMrrPacing.ts` from paid Stripe sales, non-retained recoveries and positive upsell deltas, projecting by business days so trend lines and cards share one calculation.
- CS Portfolio churn is derived per e-mail: inactive rows whose e-mail has no active subscription, dated by `cs_portfolio.churned_at` (trigger on is_active), so plan swaps never count as churn.
- In the open month, New MRR components (new sales, recovered, upsell) on Metas Operacionais and Estratégicas come from paid Stripe conversions via `src/lib/openMonthStripeRealized.ts`, because the Metabase monthly aggregate undercounts when daily snapshots have gaps; closed months stay on Metabase.
- Churn pacing (Metas Táticas) reads non-reverted rows of `metas_churn_daily` dated by `churn_at` (Stripe churn events are empty), reusing the `newMrrPacing` helpers with scenarios relabeled so lower churn is optimistic.
- Only Stripe BPO cross-sell (no "Time Financeiro") complement the Metabase active base via `stripe-bpo-mrr-sync` (`stripe-bpo-*` rows, rebased through `stripe_bpo_mrr_runs`); Vindi is never added because Metabase already includes it.
- Manual BPO refresh selects a current-month date with both official totals and a customer snapshot, and strategic Cross-sell uses its complete live stock (including zero adjustments) for the open month; refresh invalidates stock, snapshots and origin reads, without reopening closed months.

- CS tasks live in `cs_tasks` keyed by normalized client e-mail; bucket/filter logic is pure in `src/lib/csTasks.ts` (São Paulo days) so tab, counters and client view agree.
- Access control lives in `src/lib/accessRegistry.ts`: every route, menu item, tab or sensitive action must use an area registered there (with optional `minRole`/`parent`) and be checked via `canView/canCreate/canEdit` (level permission AND role minimum); new features default to Admin-only until levels are configured, and `accessRegistry.test.ts` fails on unregistered areas or new literal role comparisons, so menu, routes and level editor never diverge.
- RD Station CRM deals sync (`rd-crm-sync`, hourly, one invocation per pipeline) into the existing `ac_funnel_*` tables tagged `crm_source='rd'`, so screens read ActiveCampaign history plus RD without separate code paths.
- Campaign pacing trend = declared `campaign_projections` spread over remaining campaign business days (Geral adds the auto non-campaign trend), so plans drive trend and cards.
- Weekly report exports share `weeklyExport.ts` sections.
- New/recovered sales follow the Metabase novos pagantes/recuperados list per e-mail+month (other charges = renewal; missing = synthetic `metabase:`/`4blue:` rows): Metabase is the primary source.
- Vindi sales: `vindi-sync` writes paid bills/cancellations into `stripe_conversions`/`stripe_churn_events` (`vindi_*` ids), so panels consolidate both gateways.

- Operational scoreboard and report share `operationalPaidOperation` for paid-only growth; event IDs identify Vindi even when attribution comes from the price map, avoiding gateway mislabeling.
- Commercial reports read `commercial_origin_plan_sales` and `commercial_origin_cohort_mrr`; the legacy sales RPC wraps the enriched one so origin classification and recovery eligibility stay centralized. Pure helpers in `commercialOriginReport.ts` reconcile sales, cohort and entry-plan distribution; plan retention uses the same uninterrupted cohort criterion.
- Plan charts use `planFamilies.ts` for explicit aliases, billing suffixes and semantic colors; unmapped names stay separately identified instead of being guessed.
- Commercial cohort ARPA = observed revenue ÷ observed customer-months in the shared cohort helper, weighting lifetimes consistently with LT/LTV.

- Annual commercial planning keeps assumptions apart from official goals; pure tested top-down, origin and capacity helpers conserve MRR and never overwrite official targets.
- Commercial planning assumptions come from one pure catalog (`commercialAssumptions.ts`) and one page-level draft saved in the annual plan settings; Metas only compares plan × official goal read-only, never writing official goals.
- Planning monthly origin splits use `originSplitForMonth`; plan/seller goals derive from it (`planGoalDistribution.ts`), conserving New MRR.
- Planned-hire quotas live in annual plan settings (`hireQuotas`), not `commercial_plan_quotas`; `annualQuotas.ts` owns hire columns, stages and the save lock.
- Plan net gains: `annualNetGains`; `growthPctByMonth` locks rates, the rest follows `weights`.
