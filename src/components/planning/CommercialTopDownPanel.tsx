import { useState } from 'react';
import { Target, Users, GitBranch } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { HiringCalendar } from './HiringCalendar';
import { CampaignCalendar } from './CampaignCalendar';
import { suggestedCampaignMrr, originSplitForMonth, buildAnnualPlan, capacityForMonth, headcountForMonth, monthlyHires, ORIGIN_LABELS, fourBlueQuantity, roundMrr, normalizeAnnual, validateAnnual, type AnnualSettings } from '@/lib/commercialTopDown';
import { addMonths, type PlanRow } from '@/lib/commercialPlan';
import { sellerEffort } from '@/lib/commercialEfficiency';
import { areaGoal } from '@/lib/planGoalDistribution';
import type { SellerLite } from '@/hooks/useCommercialPlan';
import type { useCommercialAnnualPlan } from '@/hooks/useCommercialAnnualPlan';

const money=(v:number|null|undefined)=>v==null?'—':`R$ ${roundMrr(v).toLocaleString('pt-BR',{maximumFractionDigits:0})}`;
const pct=(v:number|null|undefined)=>v==null?'—':`${v.toLocaleString('pt-BR',{maximumFractionDigits:1})}%`;
const MONTHS=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
interface Props {annual:ReturnType<typeof useCommercialAnnualPlan>;rows:PlanRow[];seed:number|null;avgChurn:number|null;sellers:SellerLite[];canEdit:boolean;}
export function CommercialTopDownPanel({annual,rows,seed,avgChurn,sellers,canEdit}:Props){
  const [open,setOpen]=useState(false);
  const [target,setTarget]=useState(462000);
  const [rawForm,setForm]=useState<AnnualSettings|null>(null);
  const form = rawForm ? {...rawForm, weights:Array.isArray(rawForm.weights)?rawForm.weights:Array(12).fill(0),shares:Array.isArray(rawForm.shares)?rawForm.shares:Array(6).fill(0),sellerIds:Array.isArray(rawForm.sellerIds)?rawForm.sellerIds:[]} : null;
  const data=annual.query.data;
  const saved=data?.settings ? normalizeAnnual(data.settings) as AnnualSettings : undefined;
  const active=!!saved?.enabled && saved.scope === "general" && !validateAnnual(data?.target, saved);
  const annualRows=active?rows.filter(r=>r.yearMonth.startsWith('2027-')):[];
  const [preview,setPreview]=useState(false);
  const selected = open?form?.sellerIds:saved?.sellerIds;
  const selectedIds=(Array.isArray(selected)?selected:[]).filter(id=>sellers.some(s=>s.id===id));
  const closedMonth=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'}).slice(0,7);
  const historicalMonths=[-3,-2,-1].map(n=>addMonths(closedMonth,n));
  const historicalPerSeller=selectedIds.length&&annual.history.data?historicalMonths.reduce((sum,m)=>sum+selectedIds.reduce((a,id)=>a+(annual.history.data?.bySeller[m]?.[id]||0),0),0)/historicalMonths.length/selectedIds.length:null;
  function start(){
    const hist=annual.history.data;
    setTarget(data?.target||462000);
    setForm({enabled:true,weights:Array(12).fill(1),shares:hist?.sum?hist.shares:[100,0,0,0,0,0],capacity:null,rampPct:100,extraHeadcount:0,...saved,hiresByMonth:monthlyHires(saved||{}),sellerIds:(saved?.sellerIds||sellers.map(s=>s.id)).filter(id=>sellers.some(s=>s.id===id)),scope:"general",startMrr:roundMrr(saved?.scope==="general"?saved.startMrr:seed||0),churnMrr:avgChurn==null?NaN:roundMrr(saved?.scope==="general"?saved.churnMrr:avgChurn),fourBlueTicket:saved?.fourBlueTicket??hist?.fourBlueTicket??null});
    setPreview(false);setOpen(true);
  }
  function patch(p:Partial<AnnualSettings>){setForm(f=>f?{...f,...p}:f);setPreview(false);}
  const issue=rawForm?validateAnnual(target,rawForm):null;
  const previewRows=form&&!issue?buildAnnualPlan(2027,target,form):[];
  async function apply(){if(!form||issue||!canEdit)return;try{await annual.save.mutateAsync({target,settings:{...form,enabled:true}});toast.success('Plano Top-down de 2027 salvo e aplicado.');setOpen(false);}catch(e){toast.error(e instanceof Error?e.message:'Não foi possível salvar o plano.');}}
  const newTotal=annualRows.reduce((a,r)=>a+(r.newMrrTarget||0),0);
  return <Card className="border-primary/30">
    <CardContent className="pt-6 space-y-5">
      <div className="flex flex-wrap justify-between gap-3">
        <div><h2 className="font-heading font-semibold text-lg flex items-center gap-2"><Target className="h-5 w-5 text-primary"/>Meta Comercial 2027</h2><p className="text-sm text-muted-foreground">Geral · {money(data?.target||462000)} de MRR em 31/12/2027</p></div>
        <div className="flex gap-2 items-start"><Badge variant="outline">{active?'Top-down aplicado':'Meta definida · premissas pendentes'}</Badge>{canEdit&&<Button onClick={start} disabled={annual.query.isLoading||annual.query.isError}>Top-down</Button>}</div>
      </div>
      <p className="text-sm text-muted-foreground rounded-lg border p-3">Meta Geral: o MRR considera todos os canais, incluindo Yampa, Origem Parcerias (4blue e outros), Campanhas e demais operações. O valor de 31/12/2027 é o total consolidado, não apenas Sales.</p>
      {annual.query.isError&&<p role="alert" className="text-destructive">Não foi possível carregar o plano anual. <Button variant="link" onClick={()=>annual.query.refetch()}>Tentar novamente</Button></p>}
      {active&&saved?<>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[['Base inicial informada',money(saved.startMrr)],['Crescimento líquido',money((data?.target||0)-saved.startMrr)],['New MRR no ano',money(newTotal)],['Churn MRR no ano',money(saved.churnMrr*12)]].map(([title,value])=><div key={title} className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{title}</p><p className="text-lg font-semibold tabular-nums">{value}</p></div>)}
        </div>
        <p className="text-xs text-muted-foreground">Plano = base inicial + New MRR + Upsell − Churn MRR − Downsell. As premissas ficam salvas; não alteram as metas oficiais. Para editar a curva, use Top-down; o plano mensal anterior permanece preservado.</p>
        <Tabs defaultValue="origens"><TabsList className="flex-wrap h-auto"><TabsTrigger value="origens"><GitBranch className="h-4 w-4 mr-2"/>Split por origem</TabsTrigger><TabsTrigger value="capacidade"><Users className="h-4 w-4 mr-2"/>Headcount x Capacidade</TabsTrigger></TabsList>
          <TabsContent value="origens" className="space-y-3">
            <p className="text-sm text-muted-foreground">Participação no New MRR: {ORIGIN_LABELS.map((l,i)=>`${l} ${pct(saved.shares[i])}`).join(' · ')}. Recuperações, upsell e cross-sell ficam fora das novas vendas com/sem campanha. Meses sem campanha ou com MRR de campanha informado têm o restante redistribuído pelas outras origens.</p>
            <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Mês</TableHead>{ORIGIN_LABELS.map(l=><TableHead key={l} className="text-right">{l}</TableHead>)}<TableHead className="text-right">Qtd. Parcerias (4blue e outros)</TableHead><TableHead className="text-right">Total New MRR</TableHead></TableRow></TableHeader><TableBody>{annualRows.map(r=><TableRow key={r.yearMonth}><TableCell>{MONTHS[Number(r.yearMonth.slice(5))-1]}/27{saved.campaignByMonth?.[Number(r.yearMonth.slice(5))-1]===false&&<span className="block text-[10px] text-muted-foreground">sem campanha</span>}</TableCell>{originSplitForMonth(saved,Number(r.yearMonth.slice(5))-1,r.newMrrTarget||0).map((v,i)=><TableCell key={i} className="text-right tabular-nums">{money(v)}</TableCell>)}<TableCell className="text-right">{fourBlueQuantity(originSplitForMonth(saved,Number(r.yearMonth.slice(5))-1,r.newMrrTarget||0)[5],saved.fourBlueTicket)??"—"}</TableCell><TableCell className="text-right font-semibold">{money(r.newMrrTarget)}</TableCell></TableRow>)}<TableRow className="font-semibold"><TableCell>Total anual</TableCell>{ORIGIN_LABELS.map((_,i)=><TableCell key={i} className="text-right">{money(annualRows.reduce((a,r)=>a+originSplitForMonth(saved,Number(r.yearMonth.slice(5))-1,r.newMrrTarget||0)[i],0))}</TableCell>)}<TableCell className="text-right">{saved.fourBlueTicket?annualRows.reduce((a,r)=>a+(fourBlueQuantity(originSplitForMonth(saved,Number(r.yearMonth.slice(5))-1,r.newMrrTarget||0)[5],saved.fourBlueTicket)||0),0):"—"}</TableCell><TableCell className="text-right">{money(newTotal)}</TableCell></TableRow></TableBody></Table></div>
            <p className="text-xs text-muted-foreground">Qtd. Parcerias (4blue e outros) estimada = MRR da Origem Parcerias (4blue e outros) ÷ ticket de {money(saved.fourBlueTicket)}, com arredondamento universal; o total anual soma as quantidades mensais. Não soma MRR novamente.</p>
          </TabsContent>
          <TabsContent value="capacidade" className="space-y-3">
            <p className="text-sm">Equipe selecionada: <strong>{selectedIds.length}</strong> vendedores ativos + <strong>{monthlyHires(saved).reduce((a,b)=>a+b,0)}</strong> contratações previstas no calendário mensal. Capacidade por pessoa: <strong>{money(saved.capacity)}/mês</strong> · produtividade: {pct(saved.rampPct)}.</p>
            {saved.capacity==null&&<p className="text-sm text-muted-foreground">Informe a capacidade por vendedor no Top-down para calcular cobertura, equipe necessária e contratações.</p>}
            <div className="overflow-x-auto"><Table><TableHeader><TableRow>{['Mês','Equipe disponível','New MRR alvo','Capacidade da equipe','Cobertura','Equipe necessária','Contratações adicionais'].map(l=><TableHead key={l} className="text-right first:text-left">{l}</TableHead>)}</TableRow></TableHeader><TableBody>{annualRows.map(r=>{const headcount=headcountForMonth(saved,Number(r.yearMonth.slice(5)),selectedIds.length);const c=capacityForMonth(r.newMrrTarget||0,headcount,saved.capacity,saved.rampPct);return <TableRow key={r.yearMonth}><TableCell>{MONTHS[Number(r.yearMonth.slice(5))-1]}/27</TableCell><TableCell className="text-right">{headcount}</TableCell><TableCell className="text-right">{money(r.newMrrTarget)}</TableCell><TableCell className="text-right">{money(c.available)}</TableCell><TableCell className="text-right"><Badge variant={c.coverage!=null&&c.coverage<100?'destructive':'outline'}>{pct(c.coverage)}</Badge></TableCell><TableCell className="text-right">{c.required??'—'}</TableCell><TableCell className="text-right">{c.gap??'—'}</TableCell></TableRow>})}</TableBody></Table></div>
            <p className="text-xs text-muted-foreground">Simulação de capacidade em New MRR, não volume de leads. Cada contratação conta a partir de seu mês de entrada e acumula nos meses seguintes; o crescimento líquido é distribuído por sazonalidade × equipe disponível, mantendo a meta anual e o churn mensal. Produtividade ajusta rampa/ociosidade.</p>
            <section aria-label="Régua por vendedor" className="rounded-lg border p-4 space-y-3">
              <div><h3 className="font-heading font-semibold">O que cada vendedor precisa entregar</h3><p className="text-sm text-muted-foreground">Meta da área do mês ÷ equipe disponível, convertida em vendas (ARPA de {money(saved.commercialArpa??200)}) e em Freetrials a abordar ({pct(saved.freetrialSalesPct??12)} viram venda). Quando uma contratação entra, o esforço de cada pessoa diminui.</p></div>
              <div className="overflow-x-auto"><Table aria-label="Régua mensal por vendedor"><TableHeader><TableRow>{['Mês','Equipe disponível','Meta da área','Meta por vendedor','Vendas / vendedor','Vendas / semana','Freetrials / dia útil'].map(l=><TableHead key={l} className="text-right first:text-left">{l}</TableHead>)}</TableRow></TableHeader><TableBody>{annualRows.map(r=>{const m=Number(r.yearMonth.slice(5));const headcount=headcountForMonth(saved,m,selectedIds.length);const area=areaGoal(originSplitForMonth(saved,m-1,r.newMrrTarget||0));const e=sellerEffort(area,headcount,saved.commercialArpa??200,saved.freetrialSalesPct??12,r.yearMonth);return <TableRow key={r.yearMonth}><TableCell>{MONTHS[m-1]}/27</TableCell><TableCell className="text-right">{headcount}</TableCell><TableCell className="text-right tabular-nums">{money(area)}</TableCell><TableCell className="text-right tabular-nums">{money(e?.perSeller)}</TableCell>{[e?.sales,e?.salesPerWeek,e?.freetrialsPerDay].map((n,i)=><TableCell key={i} className="text-right tabular-nums">{n??'—'}</TableCell>)}</TableRow>})}</TableBody></Table></div>
              <p className="text-xs text-muted-foreground">Meta da área = New MRR do mês sem a Origem Parcerias (4blue e outros). Volumes arredondados para cima; dias úteis de segunda a sexta. ARPA e conversão são ajustados em Premissas.</p>
            </section>
          </TabsContent>
        </Tabs>
      </>:<p className="text-sm text-muted-foreground">Use Top-down para transformar a meta final em uma curva mensal, distribuir o New MRR e dimensionar a equipe.</p>}
    </CardContent>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-4xl"><DialogHeader><DialogTitle>Planejamento Top-down · 2027</DialogTitle><DialogDescription>Defina as premissas do MRR Geral, contando todos os canais (4blue, Campanhas etc.). A meta anual permanece separada das metas oficiais.</DialogDescription></DialogHeader>
      {form&&<div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <NumberField label="MRR final em 31/12/2027 (R$)" value={target} onChange={setTarget}/>
          <NumberField label="MRR inicial em 01/01/2027 (R$)" value={form.startMrr} onChange={v=>patch({startMrr:v})}/>
          <NumberField label="Churn MRR mensal previsto (R$)" value={form.churnMrr} onChange={v=>patch({churnMrr:v})}/>
          <NumberField label="Downsell MRR mensal previsto (R$)" value={form.downsellMrr ?? 0} onChange={v=>patch({downsellMrr:Number.isNaN(v)?0:v})}/>
        </div>
        <p className="text-xs text-muted-foreground">Base Geral sugerida: projeção de dezembro do plano atual ({money(seed)}), ainda não é fechamento oficial de 2026. Churn sugerido: média dos últimos 3 meses fechados. Revise antes de aplicar.</p>
        <div><h3 className="font-semibold mb-2">Sazonalidade do crescimento líquido</h3><p className="text-xs text-muted-foreground mb-2">Pesos relativos combinados com a equipe disponível em cada mês. Com a mesma equipe, peso 2 recebe o dobro; peso 0 cobre só o churn. A meta anual permanece igual.</p><div className="grid grid-cols-4 sm:grid-cols-6 gap-2">{MONTHS.map((m,i)=><NumberField key={m} label={`Peso ${m}`} value={form.weights[i]} onChange={v=>patch({weights:form.weights.map((w,j)=>i===j?v:w)})}/>)}</div></div>
        <div className="space-y-2"><h3 className="font-semibold">Campanha no mês</h3><CampaignCalendar wide suggested={suggestedCampaignMrr(2027,target,form)} on={form.campaignByMonth} mrr={form.campaignMrrByMonth} onChange={patch}/></div>
        <div><h3 className="font-semibold mb-2">Split por origem (% do New MRR)</h3><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{ORIGIN_LABELS.map((l,i)=><NumberField key={l} label={l} value={form.shares[i]} onChange={v=>patch({shares:form.shares.map((w,j)=>i===j?v:w)})}/>)}</div><p className="text-xs mt-2">Soma: {pct(form.shares.reduce((a,b)=>a+b,0))} · deve totalizar 100%.</p>
          <Button className="mt-2" size="sm" variant="outline" disabled={!annual.history.data?.sum} onClick={()=>patch({shares:annual.history.data!.shares})}>Usar mix histórico de 2026</Button>
          <p className="text-xs text-muted-foreground mt-2">Referência: operações pagas registradas de 2026, incluindo 4blue, sem conta interna; cupons de campanha e decisões manuais. É mix de MRR, não contagem de CNPJ novo. {annual.history.isLoading?'Carregando histórico...':annual.history.isError?'Histórico indisponível; informe as premissas manualmente.':`MRR de operações analisadas: ${money(annual.history.data?.sum)}.`}</p>
        </div>
        <NumberField label="Ticket médio Origem Parcerias (4blue e outros) (R$)" value={form.fourBlueTicket??null} onChange={v=>patch({fourBlueTicket:Number.isNaN(v)?null:v})}/><p className="text-xs text-muted-foreground">Ticket sugerido pelo histórico de operações 4blue. A quantidade mensal é estimada pelo MRR dividido pelo ticket; deixe vazio para não estimar.</p>
        <div><h3 className="font-semibold mb-2">Headcount x Capacidade</h3><p className="text-xs text-muted-foreground mb-2">Somente usuários com cadastro ativo na plataforma aparecem aqui. Ex-colaboradores e a conta de canal 4blue não entram no headcount.</p><div className="flex flex-wrap gap-3 mb-3">{sellers.map(s=><label key={s.id} className="flex items-center gap-2 text-sm"><Checkbox checked={form.sellerIds.includes(s.id)} onCheckedChange={v=>patch({sellerIds:v?[...form.sellerIds,s.id]:form.sellerIds.filter(id=>id!==s.id)})}/>{s.name}</label>)}</div>
          <div className="grid sm:grid-cols-2 gap-3"><NumberField label="New MRR por vendedor/mês (R$)" value={form.capacity} onChange={v=>patch({capacity:Number.isNaN(v)?null:v})}/><NumberField label="Produtividade / rampa (%)" value={form.rampPct} onChange={v=>patch({rampPct:v})}/></div>
          <div className="mt-3 space-y-2"><h4 className="text-sm font-medium">Calendário de contratações</h4><HiringCalendar value={monthlyHires(form)} onChange={v=>patch({hiresByMonth:v})}/></div>
          <p className="text-xs text-muted-foreground mt-2">Referência dos selecionados nos últimos 3 meses fechados (inclui meses sem operações): {money(historicalPerSeller)} por vendedor/mês. Sem operações, o histórico não comprova capacidade.</p><Button variant="outline" size="sm" className="mt-2" disabled={!historicalPerSeller} onClick={()=>patch({capacity:roundMrr(historicalPerSeller!)})}>Usar produtividade histórica</Button>
        </div>
        {issue&&<p role="alert" className="text-sm text-destructive">{issue}</p>}
        {preview&&previewRows.length>0&&<div className="bg-muted rounded-lg p-3 text-sm" role="status">Prévia: dezembro fecha em {money(previewRows[11].mrrEnd)} · New MRR anual {money(previewRows.reduce((a,r)=>a+(r.newMrrTarget||0),0))} · crescimento líquido {money(target-form.startMrr)}.</div>}
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={()=>setOpen(false)}>Cancelar</Button><Button variant="outline" disabled={!!issue} onClick={()=>setPreview(true)}>Calcular prévia</Button><Button disabled={!!issue||annual.save.isPending} onClick={apply}>{annual.save.isPending?'Salvando...':'Salvar e aplicar Top-down'}</Button></div>
      </div>}
    </DialogContent></Dialog>
  </Card>;
}
function NumberField({label,value,onChange}:{label:string;value:number|null;onChange:(v:number)=>void}){const id=`td-${label}`;return <div className="space-y-1"><Label htmlFor={id} className="text-xs">{label}</Label><Input id={id} type="number" min="0" step="any" value={value==null||Number.isNaN(value)?'':value} onChange={e=>onChange(e.target.value===''?NaN:label.includes('(R$)')?roundMrr(Number(e.target.value)):Number(e.target.value))}/></div>;}
