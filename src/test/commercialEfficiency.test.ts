import { describe, expect, it } from 'vitest';
import { commercialEffort, sellerEffort, workingDaysInMonth } from '@/lib/commercialEfficiency';
import { validateAnnual, type AnnualSettings } from '@/lib/commercialTopDown';

describe('Régua comercial Freetrial → WhatsApp → venda', () => {
  it('R$10 mil com ARPA R$200 exige 50 vendas e 417 Freetrials a 12%', () => {
    expect(commercialEffort(10000, 200, 12, '2027-01')).toEqual({ sales: 50, freetrials: 417, salesPerWeek: 12, freetrialsPerDay: 20, days: 21 });
  });
  it('melhor conversão reduz Freetrials sem mudar vendas ou quota', () => {
    expect(commercialEffort(10000, 200, 15, '2027-01')?.freetrials).toBe(334);
    expect(commercialEffort(10000, 200, 15, '2027-01')?.sales).toBe(50);
  });
  it('maior ARPA reduz vendas necessárias e arredonda para cobrir a meta', () => {
    expect(commercialEffort(10001, 250, 12, '2027-01')?.sales).toBe(41);
  });
  it('quota zero não exige vendas ou Freetrials', () => {
    expect(commercialEffort(0, 200, 12, '2027-01')).toMatchObject({ sales: 0, freetrials: 0, salesPerWeek: 0, freetrialsPerDay: 0 });
  });
  it('dias úteis usam o mês selecionado, sem depender do fuso local', () => {
    expect(workingDaysInMonth('2027-02')).toBe(20);
    expect(commercialEffort(10000, 200, 12, '2027-02')?.freetrialsPerDay).toBe(21);
  });
  it('não inventa esforço para referências inválidas', () => {
    for (const pct of [0, -1, 101, NaN]) expect(commercialEffort(10000, 200, pct, '2027-01')).toBeNull();
    expect(commercialEffort(10000, 0, 12, '2027-01')).toBeNull();
    expect(commercialEffort(10000, 200, 12, '2027-13')).toBeNull();
  });
  it('bloqueia salvar ARPA e conversão inválidos', () => {
    const s: AnnualSettings = { enabled: true, startMrr: 300000, churnMrr: 1000, weights: Array(12).fill(1), shares: [100,0,0,0,0,0], sellerIds: [], capacity: null, rampPct: 100 };
    expect(validateAnnual(462000, {...s, commercialArpa: 0})).not.toBeNull();
    expect(validateAnnual(462000, {...s, freetrialSalesPct: 101})).not.toBeNull();
    expect(validateAnnual(462000, {...s, commercialArpa: 200, freetrialSalesPct: 12})).toBeNull();
  });
  it('contratação reduz o esforço por vendedor: R$30 mil com 2 pessoas = 75 vendas; com 3 = 50', () => {
    expect(sellerEffort(30000, 2, 200, 12, '2027-01')).toMatchObject({ perSeller: 15000, sales: 75, freetrials: 625, freetrialsPerDay: 30 });
    expect(sellerEffort(30000, 3, 200, 12, '2027-01')).toMatchObject({ perSeller: 10000, sales: 50, freetrials: 417, freetrialsPerDay: 20 });
  });
  it('sem equipe disponível não há régua por vendedor', () => {
    expect(sellerEffort(30000, 0, 200, 12, '2027-01')).toBeNull();
  });
});