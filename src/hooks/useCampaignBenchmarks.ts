import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabasePaged";
import { campaignBenchmarks, type CampaignHistoryPoint } from "@/lib/campaignBenchmarks";

const SLUGS = ["leads_total", "conversao", "investimento", "cpl"];

/** Leitura compartilhada entre a tela e a exportação do planejamento (mesmo cache). */
export const campaignBenchmarksQuery = {
  queryKey: ["campaign-history-benchmarks"],
  queryFn: async () => {
    const [{ data: camps, error: e1 }, { data: metrics, error: e2 }] = await Promise.all([
      supabase.from("campaign_history").select("id,name").limit(1000),
      supabase.from("campaign_history_metrics").select("id,slug").in("slug", SLUGS),
    ]);
    if (e1 || e2) throw new Error((e1 || e2)!.message);
    const slugById = new Map((metrics || []).map((m) => [m.id, m.slug]));
    const values = await fetchAllPaged<any>(() => supabase
      .from("campaign_history_values").select("campaign_id,metric_id,actual_value")
      .in("metric_id", [...slugById.keys()]).order("id") as any);
    if (values.error) throw new Error(values.error);
    const byCampaign = new Map<string, Record<string, number>>();
    for (const v of values.data || []) {
      const slug = slugById.get(v.metric_id);
      if (!slug || v.actual_value == null) continue;
      const o = byCampaign.get(v.campaign_id) || {};
      o[slug] = Number(v.actual_value);
      byCampaign.set(v.campaign_id, o);
    }
    const points = (camps || []).map((c): CampaignHistoryPoint => {
      const v = byCampaign.get(c.id) || {};
      return { name: c.name, leads: v.leads_total ?? null, sales: v.conversao ?? null, investment: v.investimento ?? null, cpl: v.cpl ?? null };
    });
    return campaignBenchmarks(points);
  },
};

export const useCampaignBenchmarks = () => useQuery(campaignBenchmarksQuery);
