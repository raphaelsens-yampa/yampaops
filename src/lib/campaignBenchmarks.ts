/**
 * Médias históricas das campanhas registradas no Histórico de Campanhas,
 * usadas como alvo no Planejamento Comercial (Origem vs Conversão).
 * Média simples entre campanhas, como o cenário Esperado do Planejamento de Campanhas.
 */
export interface CampaignHistoryPoint {
  name: string;
  leads: number | null;
  sales: number | null;
  /** Investimento bruto da campanha. */
  investment: number | null;
  /** CPL realizado registrado; sem ele, usa investimento ÷ leads. */
  cpl: number | null;
}

export interface CampaignBenchmarks {
  /** Campanhas registradas no histórico. */
  campaigns: number;
  /** Média de vendas ÷ leads, em %. */
  leadConversionPct: number | null;
  conversionCampaigns: number;
  /** Média do CPL realizado, em R$. */
  cpl: number | null;
  cplCampaigns: number;
}

/** ARPA das vendas de campanha informado para o planejamento. */
export const CAMPAIGN_ARPA = 200;

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const positive = (v: number | null | undefined): v is number => v != null && Number.isFinite(v) && v > 0;

export function campaignBenchmarks(points: CampaignHistoryPoint[]): CampaignBenchmarks {
  const conversions = points.filter((p) => positive(p.leads) && positive(p.sales)).map((p) => (p.sales! / p.leads!) * 100);
  const cpls = points
    .map((p) => (positive(p.cpl) ? p.cpl : positive(p.investment) && positive(p.leads) ? p.investment / p.leads : null))
    .filter(positive);
  return {
    campaigns: points.length,
    leadConversionPct: mean(conversions),
    conversionCampaigns: conversions.length,
    cpl: mean(cpls),
    cplCampaigns: cpls.length,
  };
}

/** Conversão e CPL informados nas Premissas valem sobre as médias do histórico. */
export function withCampaignPremises(benchmarks: CampaignBenchmarks | null | undefined, conversionPct: number | null | undefined, cpl: number | null | undefined): CampaignBenchmarks | null {
  if (!positive(conversionPct) && !positive(cpl)) return benchmarks ?? null;
  const base = benchmarks ?? { campaigns: 0, leadConversionPct: null, conversionCampaigns: 0, cpl: null, cplCampaigns: 0 };
  return { ...base, leadConversionPct: positive(conversionPct) ? conversionPct : base.leadConversionPct, cpl: positive(cpl) ? cpl : base.cpl };
}

export interface CampaignEffort {
  sales: number;
  leads: number | null;
  investment: number | null;
}

/** Vendas e leads arredondados para cima; investimento = leads alvo × CPL médio. */
export function campaignEffort(mrr: number, benchmarks: CampaignBenchmarks | null | undefined, arpa = CAMPAIGN_ARPA): CampaignEffort {
  const sales = mrr > 0 && arpa > 0 ? Math.ceil(mrr / arpa - 1e-9) : 0;
  const conversion = benchmarks?.leadConversionPct;
  const leads = positive(conversion) ? Math.max(0, Math.ceil(sales / (conversion / 100) - 1e-9)) : null;
  const investment = leads != null && positive(benchmarks?.cpl) ? Math.floor(leads * benchmarks!.cpl! + 0.5) : null;
  return { sales, leads, investment };
}
