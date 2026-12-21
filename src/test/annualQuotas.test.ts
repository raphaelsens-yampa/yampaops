import { describe, expect, it } from 'vitest';
import { annualQuotaView, bulkQuotaEdits, enabledEfficiencySellers, quotaKey } from '@/lib/annualQuotas';
import type { PlanRow } from '@/lib/commercialPlan';
import type { QuotaRow } from '@/hooks/useCommercialPlan';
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
