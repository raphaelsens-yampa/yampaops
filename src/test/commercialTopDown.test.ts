import { describe,expect,it } from 'vitest';
import { suggestedCampaignMrr,monthlyOriginSplit,originSplitForMonth,allocateMoney,buildAnnualPlan,capacityForMonth,headcountForMonth,monthlyHires,planningOrigin,roundMrr,normalizeAnnual,fourBlueQuantity,activePlanningSellers,validateAnnual,lockedRatesEndMrr,monthlyGrowthRates,type AnnualSettings,type PlanningConversion } from '@/lib/commercialTopDown';
const settings:AnnualSettings={enabled:true,startMrr:320000,churnMrr:18000,weights:Array(12).fill(1),shares:[30,30,20,10,10,0],sellerIds:['a','b'],capacity:10000,rampPct:100,extraHeadcount:0};
const ctx={couponIds:new Set(['promo']),manualByEmail:new Map<string,boolean>()};
const sale:PlanningConversion={customer_email:'cliente@teste.com',origem_cliente:'yampa',coupon_id:null,payment_status:'paid',conversion_type:'new',mrr:300,mrr_net:279};
describe('Planejamento Top-down 2027',()=>{
  it('fecha exatamente em R$462 mil em 31/12/2027 e cobre o churn mensal',()=>{
    const rows=buildAnnualPlan(2027,462000,settings);
    expect(rows).toHaveLength(12);expect(rows[11].yearMonth).toBe('2027-12');expect(rows[11].mrrEnd).toBe(462000);
    expect(rows.reduce((a,r)=>a+(r.newMrrTarget||0),0)).toBeCloseTo(142000+216000,2);
    for(let i=0;i<12;i++){expect(rows[i].mrrEnd).toBeCloseTo((rows[i].mrrStart||0)+(rows[i].newMrrTarget||0)-(rows[i].churnMrrTarget||0),2);if(i)expect(rows[i].mrrStart).toBe(rows[i-1].mrrEnd);}
  });
  it('peso zero cobre somente churn; peso dois recebe o dobro do crescimento',()=>{
    const rows=buildAnnualPlan(2027,462000,{...settings,weights:[0,2,1,...Array(9).fill(0)]});
    expect(rows[0].newMrrTarget).toBe(18000);expect(rows[1].netMrrTarget).toBeCloseTo((rows[2].netMrrTarget||0)*2,1);expect(rows[11].mrrEnd).toBe(462000);
  });
  it('split conserva centavos e não duplica upsell no New MRR',()=>{
    for(const r of buildAnnualPlan(2027,462000,settings)){const split=allocateMoney(r.newMrrTarget!,settings.shares);expect(split.reduce((a,b)=>a+b,0)).toBeCloseTo(r.newMrrTarget!,2);expect(r.upsellTarget).toBe(split[3]);}
    expect(allocateMoney(0.01,[1,1,1])).toEqual([0.01,0,0]);
  });
  it('rejeita soma diferente de 100%, pesos vazios, base acima da meta e equipe fracionada',()=>{
    expect(validateAnnual(462000,{...settings,shares:[10,10,10,10,10]})).not.toBeNull();
    expect(validateAnnual(462000,{...settings,weights:Array(12).fill(0)})).not.toBeNull();
    expect(validateAnnual(462000,{...settings,startMrr:500000})).not.toBeNull();
    expect(validateAnnual(462000,{...settings,extraHeadcount:1.5})).not.toBeNull();
  });
  it('capacidade considera produtividade e arredonda equipe necessária para cima',()=>{
    expect(capacityForMonth(25000,2,10000,80)).toEqual({available:16000,coverage:64,required:4,gap:2});
    expect(capacityForMonth(0,2,10000,100).required).toBe(0);
    expect(capacityForMonth(25000,2,null,100).required).toBeNull();
  });
});
describe('mix comercial Geral',()=>{
  it('inclui 4blue separadamente, exclui conta interna e pagamentos não confirmados',()=>{
    expect(planningOrigin({...sale,origem_cliente:'4blue',coupon_id:'promo'},ctx)).toEqual({index:5,value:279});
    expect(planningOrigin({...sale,customer_email:'lau.marcelly@gmail.com'},ctx)).toBeNull();
    expect(planningOrigin({...sale,payment_status:'pending'},ctx)).toBeNull();
  });
  it('campanha exige cupom configurado e decisão manual prevalece',()=>{
    expect(planningOrigin({...sale,coupon_id:'promo'},ctx)).toEqual({index:0,value:279});
    expect(planningOrigin({...sale,coupon_id:'desconto'},ctx)).toEqual({index:1,value:279});
    expect(planningOrigin({...sale,coupon_id:'promo'},{...ctx,manualByEmail:new Map([['cliente@teste.com',false]])})?.index).toBe(1);
    expect(planningOrigin(sale,{...ctx,manualByEmail:new Map([['cliente@teste.com',true]])})?.index).toBe(0);
  });
  it('recuperação e upsell ficam fora de novas vendas com campanha',()=>{
    expect(planningOrigin({...sale,coupon_id:'promo',is_reactivation:true},ctx)).toEqual({index:2,value:279});
    expect(planningOrigin({...sale,coupon_id:'promo',conversion_type:'upsell',delta_mrr:50},ctx)).toEqual({index:3,value:50});
  });
  it('BPO avulso é cross-sell, Time Financeiro completo não é',()=>{
    expect(planningOrigin({...sale,plan_name:'BPO avulso'},ctx)?.index).toBe(4);
    expect(planningOrigin({...sale,plan_name:'Time Financeiro'},ctx)?.index).toBe(1);
    expect(planningOrigin({...sale,conversion_type:'renewal'},ctx)).toBeNull();
  });
});

describe('Geral, arredondamento e headcount',()=>{
 it('acumula várias contratações em vários meses sem antecipar entradas',()=>{
  const s={...settings,hiresByMonth:[0,2,0,0,1,0,0,0,0,0,0,3]};
  expect(headcountForMonth(s,1)).toBe(2);
  expect(headcountForMonth(s,2)).toBe(4);
  expect(headcountForMonth(s,4)).toBe(4);
  expect(headcountForMonth(s,5)).toBe(5);
  expect(headcountForMonth(s,11)).toBe(5);
  expect(headcountForMonth(s,12)).toBe(8);
  expect(capacityForMonth(30000,headcountForMonth(s,5),10000,100).available).toBe(50000);
  const rows=buildAnnualPlan(2027,462000,s);
  expect(rows[1].netMrrTarget).toBeCloseTo(rows[0].netMrrTarget!*2,1);
  expect(rows[11].netMrrTarget).toBeCloseTo(rows[0].netMrrTarget!*4,1);
  expect(rows[11].mrrEnd).toBe(462000);
  expect(rows.reduce((a,r)=>a+r.newMrrTarget!,0)).toBeCloseTo(358000,2);
 });
 it('permite não contratar no ano e zera contratações legadas sem alterar a distribuição original',()=>{
  const s={...settings,extraHeadcount:5,extraHeadcountStartMonth:7,hiresByMonth:Array(12).fill(0)};
  expect(validateAnnual(462000,s)).toBeNull();
  expect(headcountForMonth(s,12)).toBe(2);
  expect(buildAnnualPlan(2027,462000,s)).toEqual(buildAnnualPlan(2027,462000,settings));
  expect(validateAnnual(462000,{...s,sellerIds:[]})).toBeNull();
 });
 it('preserva o calendário antigo e rejeita quantidades mensais inválidas',()=>{
  expect(monthlyHires({...settings,extraHeadcount:2,extraHeadcountStartMonth:7})).toEqual([0,0,0,0,0,0,2,0,0,0,0,0]);
  for(const value of [-1,1.5,NaN,Infinity]) expect(validateAnnual(462000,{...settings,hiresByMonth:[value,...Array(11).fill(0)]})).toContain('quantidades mensais');
  for(const value of [null,'inválido',[],Array(11).fill(0)]) expect(validateAnnual(462000,{...settings,hiresByMonth:value} as any)).toContain('quantidades mensais');
 });
 it('contratações só entram no mês informado e redistribuem metas sem mudar o total anual',()=>{
  const s={...settings,extraHeadcount:2,extraHeadcountStartMonth:7};
  expect(headcountForMonth(s,6)).toBe(2);expect(headcountForMonth(s,7)).toBe(4);expect(headcountForMonth(s,12)).toBe(4);
  expect(capacityForMonth(30000,headcountForMonth(s,6),10000,100).available).toBe(20000);
  expect(capacityForMonth(30000,headcountForMonth(s,7),10000,100).available).toBe(40000);
  const rows=buildAnnualPlan(2027,462000,s);
  expect(rows[6].netMrrTarget).toBeCloseTo(rows[0].netMrrTarget!*2,1);
  expect(rows[11].mrrEnd).toBe(462000);
  expect(rows.reduce((a,r)=>a+r.newMrrTarget!,0)).toBeCloseTo(358000,2);
  expect(rows.every(r=>r.churnMrrTarget===18000)).toBe(true);
 });
 it('janeiro preserva planos antigos e mês de dezembro não antecipa contratações',()=>{
  const legacy={...settings,extraHeadcount:2};
  expect(buildAnnualPlan(2027,462000,legacy)).toEqual(buildAnnualPlan(2027,462000,{...legacy,extraHeadcountStartMonth:1}));
  expect(buildAnnualPlan(2027,462000,{...settings,extraHeadcountStartMonth:12})).toEqual(buildAnnualPlan(2027,462000,settings));
  expect(headcountForMonth({...legacy,extraHeadcountStartMonth:12},11)).toBe(2);
  expect(headcountForMonth({...legacy,extraHeadcountStartMonth:12},12)).toBe(4);
 });
 it('valida o mês de entrada e não distribui crescimento em meses sem equipe',()=>{
  for(const month of [0,13,1.5,NaN]) expect(validateAnnual(462000,{...settings,extraHeadcountStartMonth:month})).toContain('mês de entrada');
  const s={...settings,sellerIds:[],extraHeadcount:1,extraHeadcountStartMonth:7};
  expect(buildAnnualPlan(2027,462000,s)[0].netMrrTarget).toBe(0);
  expect(validateAnnual(462000,{...s,weights:[1,...Array(11).fill(0)]})).toContain('equipe disponível');
 });
 it('arredonda MRR pela regra universal e adapta split anterior',()=>{
  expect(roundMrr(320000.5)).toBe(320001);expect(roundMrr(320000.49)).toBe(320000);
  expect(normalizeAnnual({startMrr:320000.55555,shares:[30,30,20,10,10]}).shares).toEqual([30,30,20,10,10,0]);
  expect(normalizeAnnual({startMrr:320000.55555}).startMrr).toBe(320001);
  expect(normalizeAnnual({})).toEqual({});
 });
 it('inclui 4blue no total sem duplicar e estima quantidade inteira',()=>{
  const split=allocateMoney(1000,[20,20,20,10,10,20]);expect(split[5]).toBe(200);expect(split.reduce((a,b)=>a+b,0)).toBe(1000);
  expect(fourBlueQuantity(162.5,65)).toBe(3);expect(fourBlueQuantity(100,null)).toBeNull();
 });
 it('não conta ex-colaborador, perfil sem atividade confirmada ou conta de canal',()=>{
  const profiles=[{user_id:'a',full_name:'Ativo',is_active:true},{user_id:'b',full_name:'Ex-colaborador',is_active:false},{user_id:'c',full_name:'Indefinido',is_active:null},{user_id:'d',full_name:'4blue',is_active:true}];
  expect(activePlanningSellers(profiles,new Set(['a','b','c','d'])).map(p=>p.user_id)).toEqual(['a']);
 });
});

describe('premissas incompletas não derrubam a tela',()=>{
 it('valida arrays ausentes, nulos e com tipo incorreto sem lançar erro',()=>{
  expect(validateAnnual(462000,null)).toBeTruthy();
  expect(validateAnnual(462000,{...settings,weights:undefined})).toContain('12 pesos');
  expect(validateAnnual(462000,{...settings,shares:undefined})).toContain('100%');
  expect(validateAnnual(462000,{...settings,weights:null})).toContain('12 pesos');
  expect(validateAnnual(462000,{...settings,shares:'inválido'} as any)).toContain('100%');
 });
 it('remove arrays inválidos antes de combinar com os padrões do formulário',()=>{
  expect(normalizeAnnual({weights:undefined,shares:null,sellerIds:'inválido'} as any)).toEqual({});
  expect(normalizeAnnual(null)).toEqual({});
  expect(()=>buildAnnualPlan(2027,462000,{...settings,weights:undefined})).toThrow('12 pesos');
 });
});
describe('campanha no mês',()=>{
  const base:AnnualSettings={enabled:true,startMrr:320000,churnMrr:18000,weights:Array(12).fill(1),shares:[30,30,20,10,10,0],sellerIds:['a'],capacity:null,rampPct:100};
  const total=(l:number[])=>Math.round(l.reduce((a,b)=>a+b,0)*100)/100;
  it('mês sem campanha zera campanha e redistribui a meta inteira pelas outras origens',()=>{
    const split=monthlyOriginSplit(10000,[30,30,20,10,10,0],false,null);
    expect(split[0]).toBe(0);expect(total(split)).toBe(10000);
    expect(split[1]).toBeCloseTo(10000*30/70,1);expect(split[2]).toBeCloseTo(10000*20/70,1);expect(split[5]).toBe(0);
  });
  it('mês com MRR de campanha informado usa o valor e divide o restante',()=>{
    const split=monthlyOriginSplit(10000,[30,30,20,10,10,0],true,4000);
    expect(split[0]).toBe(4000);expect(total(split)).toBe(10000);expect(split[1]).toBeCloseTo(6000*30/70,1);
    expect(monthlyOriginSplit(10000,[30,30,20,10,10,0],true,10000)).toEqual([10000,0,0,0,0,0]);
  });
  it('sem valor informado mantém o percentual do split; plano antigo fica igual',()=>{
    expect(monthlyOriginSplit(10000,[30,30,20,10,10,0])).toEqual([3000,3000,2000,1000,1000,0]);
    const old=buildAnnualPlan(2027,462000,base);
    const explicit=buildAnnualPlan(2027,462000,{...base,campaignByMonth:Array(12).fill(true),campaignMrrByMonth:Array(12).fill(null)});
    expect(explicit).toEqual(old);
  });
  it('não muda o New MRR do mês nem a meta anual, só o upsell redistribuído',()=>{
    const on=Array(12).fill(true);on[1]=false;
    const old=buildAnnualPlan(2027,462000,base);
    const rows=buildAnnualPlan(2027,462000,{...base,campaignByMonth:on});
    expect(rows.map(r=>r.newMrrTarget)).toEqual(old.map(r=>r.newMrrTarget));expect(rows[11].mrrEnd).toBe(462000);
    expect(rows[1].upsellTarget).toBeGreaterThan(old[1].upsellTarget!);expect(rows[0].upsellTarget).toBe(old[0].upsellTarget);
    expect(total(originSplitForMonth({...base,campaignByMonth:on},1,rows[1].newMrrTarget!))).toBe(rows[1].newMrrTarget);
  });
  it('bloqueia campanha acima do New MRR do mês, listas inválidas e redistribuição sem outra origem',()=>{
    const mrr=Array(12).fill(null);mrr[2]=999999;
    expect(validateAnnual(462000,{...base,campaignMrrByMonth:mrr})).toContain('março');
    expect(()=>monthlyOriginSplit(10000,[30,30,20,10,10,0],true,10001)).toThrow();
    expect(validateAnnual(462000,{...base,campaignByMonth:[true]})).not.toBeNull();
    expect(validateAnnual(462000,{...base,campaignMrrByMonth:Array(12).fill(-1)})).not.toBeNull();
    expect(validateAnnual(462000,{...base,shares:[100,0,0,0,0,0],campaignByMonth:Array(12).fill(false)})).toContain('janeiro');
    expect(validateAnnual(462000,{...base,campaignByMonth:Array(12).fill(false)})).toBeNull();
  });
  it('campo de campanha parte do valor calculado pelo split e o valor informado recalcula o split do mês',()=>{
    const suggested=suggestedCampaignMrr(2027,462000,base)!;
    const rows=buildAnnualPlan(2027,462000,base);
    expect(suggested[0]).toEqual({campaign:roundMrr(rows[0].newMrrTarget!*0.3),newMrr:rows[0].newMrrTarget});
    const mrr=Array(12).fill(null);mrr[0]=2000;
    const split=originSplitForMonth({...base,campaignMrrByMonth:mrr},0,rows[0].newMrrTarget!);
    expect(split[0]).toBe(2000);expect(total(split)).toBe(rows[0].newMrrTarget);
    expect(suggestedCampaignMrr(2027,462000,{...base,campaignMrrByMonth:Array(12).fill(99999999)})).not.toBeNull();
    expect(suggestedCampaignMrr(2027,100,base)).toBeNull();
    expect(validateAnnual(462000,{...base,campaignMrrByMonth:mrr.map((v,i)=>i===1?NaN:v)})).not.toBeNull();
  });
  it('mix de planos precisa de 12 meses somando 100% e tickets positivos',()=>{
    const mix=Array.from({length:12},()=>[20,40,10,10,20]);
    expect(validateAnnual(462000,{...base,planMixByMonth:mix,planTickets:[200,null,300,400,500]})).toBeNull();
    expect(validateAnnual(462000,{...base,planMixByMonth:mix.map((r,i)=>i===4?[20,40,10,10,10]:r)})).toContain('maio');
    expect(validateAnnual(462000,{...base,planMixByMonth:mix.slice(1)})).not.toBeNull();
    expect(validateAnnual(462000,{...base,planTickets:[0,null,null,null,null]})).not.toBeNull();
  });
});

describe('taxas de crescimento mensais', () => {
  const base: AnnualSettings = { enabled: true, startMrr: 318000, churnMrr: 18000, weights: [2,1,2,1,2,1,2,1,2,1,2,1], shares: [30,30,20,10,10,0], sellerIds: ['a'], capacity: null, rampPct: 100 };
  const end = (rows: ReturnType<typeof buildAnnualPlan>) => rows[11].mrrEnd;
  it('sem taxa travada mantém a distribuição atual', () => {
    expect(buildAnnualPlan(2027, 484000, { ...base, growthPctByMonth: Array(12).fill(null) })).toEqual(buildAnnualPlan(2027, 484000, base));
  });
  it('trava os meses informados e recalcula os demais na mesma proporção, fechando a meta', () => {
    const rows = buildAnnualPlan(2027, 484000, { ...base, growthPctByMonth: [1.5, 1.75, 2, ...Array(9).fill(null)] });
    expect(rows[0].growthPct).toBeCloseTo(1.5, 3);
    expect(rows[1].growthPct).toBeCloseTo(1.75, 3);
    expect(rows[2].growthPct).toBeCloseTo(2, 3);
    expect(rows[0].mrrEnd).toBe(322770);
    expect(end(rows)).toBe(484000);
    // Abr tem peso 1 e Mai peso 2: a proporção original entre os automáticos se mantém.
    expect(rows[4].netMrrTarget! / rows[3].netMrrTarget!).toBeCloseTo(2, 3);
  });
  it('mês travado no meio usa o MRR do mês anterior já recalculado', () => {
    const rows = buildAnnualPlan(2027, 484000, { ...base, growthPctByMonth: [null, null, null, null, null, 2, ...Array(6).fill(null)] });
    expect(rows[5].netMrrTarget).toBeCloseTo(rows[5].mrrStart! * 0.02, 1);
    expect(end(rows)).toBe(484000);
  });
  it('com os 12 meses travados exige que a meta bata com as taxas', () => {
    const all = { ...base, growthPctByMonth: Array(12).fill(2) };
    expect(validateAnnual(484000, all)).toContain('dezembro fecha em');
    const fit = Math.round(lockedRatesEndMrr(all));
    expect(validateAnnual(fit, all)).toBeNull();
    expect(end(buildAnnualPlan(2027, fit, all))).toBe(fit);
    expect(monthlyGrowthRates(fit, all)!.every(r => Math.abs(r - 2) < 0.01)).toBe(true);
  });
  it('recusa taxas travadas que passam da meta ou fora de 0–100%', () => {
    expect(validateAnnual(330000, { ...base, growthPctByMonth: [10, ...Array(11).fill(null)] })).toContain('acima da meta');
    expect(validateAnnual(484000, { ...base, growthPctByMonth: [-1, ...Array(11).fill(null)] })).toContain('entre 0% e 100%');
  });
});
