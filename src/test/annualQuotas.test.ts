import { describe, expect, it } from 'vitest';
import { annualQuotaView, bulkQuotaEdits, enabledEfficiencySellers, hiringStages, plannedHires, quotaKey, quotaRedistributionIssues, suggestRedistribution } from '@/lib/annualQuotas';
import type { PlanRow } from '@/lib/commercialPlan';
import type { QuotaRow } from '@/hooks/useCommercialPlan';
import { normalizeAnnual } from '@/lib/commercialTopDown';
const hiresIn=(...list:number[])=>plannedHires({hiresByMonth:Array.from({length:12},(_,i)=>list.filter(m=>m===i+1).length)});
const sellers=[{id:'a',name:'Izadora'},{id:'b',name:'Kaique'},{id:'c',name:'Emanuelle'}];
const months=Array.from({length:12},(_,i)=>`2027-${String(i+1).padStart(2,'0')}`);
const rows=months.map(yearMonth=>({yearMonth,newMrrTarget:20000} as PlanRow));
describe('Quotas anuais',()=>{
 it('mostra os 12 meses e mantém quotas manuais de meses diferentes',()=>{
  const saved=[{year_month:'2027-01-01',seller_id:'a',quota_new_mrr:1000,is_manual:true},{year_month:'2027-12-01',seller_id:'a',quota_new_mrr:5000,is_manual:true}] as QuotaRow[];
  const view=annualQuotaView(rows,sellers,saved,{'2026-12':{a:10000,b:10000}},'2027-01',3,{});
  expect(view).toHaveLength(12);
  expect(view[0].cells[0].value).toBe(1000);
  expect(view[11].cells[0].value).toBe(5000);
 });
 it('aplica a um vendedor entre março e maio sem alterar outras células',()=>{
  const initial={[quotaKey('2027-01','b')]:'9000'};
  const edits=bulkQuotaEdits(initial,months,['a'],'2027-03','2027-05','10000.5');
  expect(Object.keys(edits)).toHaveLength(4);
  for(const m of ['2027-03','2027-04','2027-05']) expect(edits[quotaKey(m,'a')]).toBe('10001');
  expect(edits[quotaKey('2027-01','b')]).toBe('9000');
  expect(edits[quotaKey('2027-02','a')]).toBeUndefined();
 });
 it('permite edição de todos no ano inteiro inclusive zero',()=>{
  const edits=bulkQuotaEdits({},months,sellers.map(s=>s.id),'2027-01','2027-12','0');
  expect(Object.keys(edits)).toHaveLength(36);
  expect(Object.values(edits).every(v=>v==='0')).toBe(true);
 });
 it('edição individual atualiza só o mês escolhido e seu total',()=>{
  const view=annualQuotaView(rows,sellers,[],{},'2027-01',6,{[quotaKey('2027-02','b')]:'12000'});
  expect(view[1].total).toBe(12000);
  expect(view[0].total).toBe(0);
  expect(view[1].cells[1].edited).toBe(true);
 });
 it('bloqueia valores negativos, vazios e intervalo invertido',()=>{
  for(const v of ['','-1','abc']) expect(()=>bulkQuotaEdits({},months,['a'],'2027-01','2027-12',v)).toThrow();
  expect(()=>bulkQuotaEdits({},months,['a'],'2027-12','2027-01','1')).toThrow();
 });
 it('eficiência usa somente habilitados ainda ativos; nenhum habilitado gera lista vazia',()=>{
  expect(enabledEfficiencySellers(sellers,['a','b','inativo']).map(s=>s.id)).toEqual(['a','b']);
  expect(enabledEfficiencySellers(sellers,[])).toEqual([]);
 });
 it('quotas rateiam e editam somente os habilitados, sem incluir valores salvos dos demais',()=>{
  const enabled=enabledEfficiencySellers(sellers,['a']);
  const saved=[{year_month:'2027-01-01',seller_id:'b',quota_new_mrr:9000,is_manual:true}] as QuotaRow[];
  const view=annualQuotaView(rows,enabled,saved,{'2026-12':{a:10000,b:50000}},'2027-01',3,{});
  expect(view[0].cells.map(c=>c.sellerId)).toEqual(['a']);
  expect(view[0].total).toBe(20000);
  const edits=bulkQuotaEdits({},months,enabled.map(s=>s.id),'2027-01','2027-12','10000');
  expect(Object.keys(edits)).toHaveLength(12);
  expect(edits[quotaKey('2027-01','b')]).toBeUndefined();
  expect(annualQuotaView(rows,[],saved,{},'2027-01',3,{})[0].cells).toEqual([]);
 });
});
describe('Redistribuição das quotas a cada contratação',()=>{
 const two=sellers.slice(0,2);
 const manual=months.flatMap(m=>two.map(x=>({year_month:`${m}-01`,seller_id:x.id,quota_new_mrr:10000,is_manual:true}))) as QuotaRow[];
 it('sem contratação nada muda e nada fica pendente',()=>{
  expect(plannedHires({hiresByMonth:Array(12).fill(0)})).toEqual([]);
  const view=annualQuotaView(rows,two,manual,{},'2027-01',3,{});
  expect(view[0].cells).toHaveLength(2);
  expect(quotaRedistributionIssues(view,[])).toEqual([]);
 });
 it('entrada em julho cria coluna indisponível até junho e pendente de julho a dezembro',()=>{
  const hires=hiresIn(7);
  expect(hires).toEqual([{id:'hire:1',index:0,month:7,name:'Contratação 1 · entra em Jul'}]);
  const view=annualQuotaView(rows,two,manual,{},'2027-01',3,{},hires);
  expect(view[5].cells[2]).toMatchObject({available:false,value:null});
  expect(view[6].cells[2]).toMatchObject({available:true,value:null});
  const issues=quotaRedistributionIssues(view,hires);
  expect(issues.map(i=>i.month)).toEqual(months.slice(6));
  expect(issues[0]).toMatchObject({missing:true,diff:0,blocking:true});
 });
 it('duas entradas no mesmo mês e outra em outubro geram as etapas certas',()=>{
  const hires=hiresIn(7,7,10);
  expect(hires.map(h=>h.name)).toEqual(['Contratação 1 · entra em Jul','Contratação 2 · entra em Jul','Contratação 3 · entra em Out']);
  expect(hiringStages(hires)).toEqual([{from:1,to:6,extra:0},{from:7,to:9,extra:2},{from:10,to:12,extra:3}]);
  expect(hiringStages(hiresIn(1))).toEqual([{from:1,to:12,extra:1}]);
 });
 it('exceder ou faltar para o alvo só avisa; não bloqueia o salvamento',()=>{
  const hires=hiresIn(12);
  const over=annualQuotaView(rows,two,manual,{},'2027-01',3,{[quotaKey('2027-12','hire:1')]:'5000'},hires);
  expect(quotaRedistributionIssues(over,hires)).toEqual([{month:'2027-12',diff:5000,missing:false,blocking:false}]);
  const under=annualQuotaView(rows,two,manual,{},'2027-01',3,{[quotaKey('2027-12','hire:1')]:'5000',[quotaKey('2027-12','a')]:'4000',[quotaKey('2027-12','b')]:'7000'},hires);
  expect(quotaRedistributionIssues(under,hires)).toEqual([{month:'2027-12',diff:-4000,missing:false,blocking:false}]);
  const exact=annualQuotaView(rows,two,manual,{},'2027-01',3,{[quotaKey('2027-12','hire:1')]:'5000',[quotaKey('2027-12','a')]:'8000',[quotaKey('2027-12','b')]:'7000'},hires);
  expect(quotaRedistributionIssues(exact,hires)).toEqual([]);
 });
 it('quota salva da contratação entra na soma; zero informado vale como preenchido',()=>{
  const hires=hiresIn(12);
  const stored=[[...Array(11).fill(null),0]];
  const view=annualQuotaView(rows,two,manual,{},'2027-01',3,{},hires,stored);
  expect(view[11].cells[2].value).toBe(0);
  expect(quotaRedistributionIssues(view,hires)).toEqual([]);
 });
 it('sugestão conserva o alvo do mês, mantém a proporção dos atuais e dá a média ao novo',()=>{
  const hires=hiresIn(7);
  const saved=months.flatMap(m=>[{year_month:`${m}-01`,seller_id:'a',quota_new_mrr:15000,is_manual:true},{year_month:`${m}-01`,seller_id:'b',quota_new_mrr:5000,is_manual:true}]) as QuotaRow[];
  const view=annualQuotaView(rows,two,saved,{},'2027-01',3,{},hires);
  const edits=suggestRedistribution(view,hiringStages(hires)[1]);
  expect(Object.keys(edits)).toHaveLength(18);
  expect([edits[quotaKey('2027-07','a')],edits[quotaKey('2027-07','b')],edits[quotaKey('2027-07','hire:1')]]).toEqual(['10000','3333','6667']);
  expect(edits[quotaKey('2027-06','a')]).toBeUndefined();
  expect(quotaRedistributionIssues(annualQuotaView(rows,two,saved,{},'2027-01',3,edits,hires),hires)).toEqual([]);
 });
 it('edição em massa não preenche a contratação antes do mês de entrada',()=>{
  const hires=hiresIn(7);
  const edits=bulkQuotaEdits({},months,['hire:1'],'2027-01','2027-12','4000',(m)=>Number(m.slice(5))>=7);
  expect(Object.keys(edits)).toHaveLength(6);
  expect(edits[quotaKey('2027-06','hire:1')]).toBeUndefined();
  expect(hires).toHaveLength(1);
 });
 it('quotas de contratações removidas das Premissas são descartadas ao salvar',()=>{
  const row=Array(12).fill(5000);
  const kept=normalizeAnnual({hiresByMonth:[0,0,0,0,0,0,1,0,0,0,0,0],hireQuotas:[row,row]}).hireQuotas;
  expect(kept).toEqual([[null,null,null,null,null,null,5000,5000,5000,5000,5000,5000]]);
  expect(normalizeAnnual({hiresByMonth:Array(12).fill(0),hireQuotas:[row]}).hireQuotas).toEqual([]);
 });
});
