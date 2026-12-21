import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllPaged } from '@/lib/supabasePaged';
import { planningOrigin, normalizeAnnual, roundMrr, validateAnnual, type AnnualSettings, type PlanningConversion } from '@/lib/commercialTopDown';
import { suggestedPlanMix, type PlanHistoryOperation } from '@/lib/planGoalDistribution';
import type { CampaignContext } from '@/lib/stripeConversions';

export function useCommercialAnnualPlan(year=2027) {
  const client=useQueryClient();
  const query=useQuery({queryKey:['commercial-annual',year],queryFn:async()=>{
    const {data,error}=await supabase.from('commercial_annual_plans').select('year,target_mrr,settings').eq('year',year).maybeSingle();
    if(error) throw error;
    return data ? {target:Number(data.target_mrr),settings:normalizeAnnual(data.settings as unknown as Partial<AnnualSettings>)} : null;
  }});
  const history=useQuery({queryKey:['commercial-annual-history',year-1],queryFn:async()=>{
    const [sales,coupons,links]=await Promise.all([
      fetchAllPaged<PlanningConversion & {assigned_seller_id:string|null;converted_at:string}>(()=>supabase.from('stripe_conversions').select('id,customer_email,coupon_id,origem_cliente,plan_name,product_name,payment_status,conversion_type,is_reactivation,mrr,mrr_net,delta_mrr,stripe_event_id,attribution_source,assigned_seller_id,converted_at').eq('payment_status','paid').gte('converted_at',`${year-1}-01-01T00:00:00-03:00`).lt('converted_at',`${year}-01-01T00:00:00-03:00`).order('converted_at').order('id') as never),
      fetchAllPaged<{coupon_id:string}>(()=>supabase.from('tactical_campaign_coupons').select('coupon_id').eq('is_campaign',true).order('coupon_id') as never),
      fetchAllPaged<{email_norm:string;is_campaign:boolean}>(()=>supabase.from('tactical_campaign_manual_links').select('email_norm,is_campaign').order('email_norm').order('id') as never),
    ]);
    for(const r of [sales,coupons,links]) if(r.error) throw new Error(r.error);
    const ctx:CampaignContext={couponIds:new Set(coupons.data.map(r=>r.coupon_id)),manualByEmail:new Map(links.data.map(r=>[r.email_norm.trim().toLowerCase(),r.is_campaign]))};
    const totals=[0,0,0,0,0,0];
    let fourBlueCount=0;
    const operations:PlanHistoryOperation[]=[];
    const bySeller:Record<string,Record<string,number>>={};
    for(const row of sales.data){
      const part=planningOrigin(row,ctx); if(!part) continue;
      totals[part.index]+=part.value;
      operations.push({index:part.index,value:part.value,plan:row.plan_name||row.product_name});
      if(part.index===5) fourBlueCount++;
      const month=new Date(row.converted_at).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'}).slice(0,7);
      if(row.assigned_seller_id){bySeller[month]??={};bySeller[month][row.assigned_seller_id]=(bySeller[month][row.assigned_seller_id]||0)+part.value;}
    }
    const sum=totals.reduce((a,b)=>a+b,0);
    const shares=totals.map(v=>sum>0?Math.round(v/sum*10000)/100:0);
    if(sum>0) shares[shares.indexOf(Math.max(...shares))]=Math.round((shares[shares.indexOf(Math.max(...shares))]+100-shares.reduce((a,b)=>a+b,0))*100)/100;
    return {totals,shares,bySeller,sum,fourBlueCount,fourBlueTicket:fourBlueCount?Math.round(totals[5]/fourBlueCount):null,plans:suggestedPlanMix(operations)};
  }});
  const save=useMutation({mutationFn:async({target,settings}:{target:number;settings:AnnualSettings})=>{
    target=roundMrr(target);settings={...settings,...normalizeAnnual(settings),scope:"general"};
    const issue=validateAnnual(target,settings);if(issue)throw new Error(issue);
    const {error}=await supabase.from('commercial_annual_plans').upsert({year,target_mrr:target,settings:JSON.parse(JSON.stringify(settings)),updated_at:new Date().toISOString()},{onConflict:'year'});
    if(error)throw error;
  },onSuccess:async()=>{await client.invalidateQueries({queryKey:['commercial-annual',year]});}});
  return {query,history,save};
}
