import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES, DEMO_PRODUCTS, assessLoan, emi, matchOffers, maxLoanByLtv, prepayScenario,
  switchingCost, type HealthInput, type OfferRequest,
} from '../src/index.js';

const costs = (total: number) => ({ processingFee: 0, legal: total, valuation: 0, stampDuty: 0, foreclosure: 0 });
const base: HealthInput = {
  balance: 4_000_000, currentRate: 9, monthsLeft: 180, targetRate: 7.75, propertyValue: 6_500_000,
  netMonthlyIncome: 150_000, otherEmis: 0, age: 38, creditBand: '750+', emisPaid: 36, missedPayments12m: 0,
  costs: costs(30_000),
};

describe('PRD worked examples', () => {
  it('switch worth exploring', () => {
    const r = assessLoan(base);
    expect(r.state).toBe('switch_worth_exploring');
    expect(Math.round(r.switching!.monthlySaving)).toBe(2920);
    expect(r.switching!.breakEvenMonth).toBe(11);
    expect(Math.round(r.switching!.netSaving / 1000)).toBe(496);
  });
  it('marginal', () => {
    const r = assessLoan({ ...base, targetRate: 8.75 });
    expect(r.state).toBe('marginal');
    expect(r.switching!.breakEvenMonth).toBe(51);
    expect(Math.round(r.switching!.netSaving)).toBe(76_689);
  });
  it('stay when break-even never arrives', () => {
    const r = assessLoan({ ...base, balance: 1_000_000, monthsLeft: 36, currentRate: 8.5, targetRate: 8, costs: costs(20_000) });
    expect(r.state).toBe('stay');
    expect(r.switching!.breakEvenMonth).toBeNull();
    expect(Math.round(r.switching!.netSaving)).toBe(-11_678);
  });
  it('ask lender first when repricing saves most of it', () => {
    const r = assessLoan({ ...base, repricingRate: 8, repricingFee: 5_000 });
    expect(r.state).toBe('ask_lender_first');
    expect(Math.round(r.repricing!.netSaving / 1000)).toBe(417);
  });
});

describe('other states and edges', () => {
  it('needs more information', () => {
    expect(assessLoan({ balance: 100 }).state).toBe('need_more_info');
    expect(assessLoan({ ...base, netMonthlyIncome: 0 }).missing).toContain('netMonthlyIncome');
  });
  it('switch unlikely on a failed check', () => {
    expect(assessLoan({ ...base, creditBand: 'below-700' }).state).toBe('switch_unlikely');
  });
  it('unknown costs are listed, not counted as zero silently', () => {
    const c = switchingCost({ processingFee: 10_000, legal: null, valuation: 0, stampDuty: null, foreclosure: 0 });
    expect(c.total).toBe(11_800);
    expect(c.excluded).toEqual(['Legal charges', 'Stamp duty']);
  });
  it('does not call a switch worthwhile while a cost is unknown', () => {
    const r = assessLoan({ ...base, costs: { processingFee: null, legal: null, valuation: null, stampDuty: null, foreclosure: null } });
    expect(r.state).toBe('marginal');
    expect(r.reasons[0]).toBe('costs_unknown');
    expect(r.breakEvenBand).toBeNull();
  });
  it('notes a small repricing saving when the answer is stay', () => {
    const r = assessLoan({ ...base, balance: 1_000_000, currentRate: 9.5, monthsLeft: 120, targetRate: 9.4, repricingRate: 9, costs: costs(20_000) });
    expect(r.state).toBe('stay');
    expect(r.reasons).toContain('repricing_still_saves');
  });
  it('warns on tenure creep and on an EMI below interest', () => {
    expect(assessLoan({ ...base, currentEmi: 38_000 }).tenureCreep!.warning).toBe(true);
    expect(assessLoan({ ...base, currentEmi: 10_000 }).tenureCreep).toEqual({ derivedMonths: null, warning: true });
    expect(assessLoan({ ...base, currentEmi: Math.round(emi(4_000_000, 9, 180)) }).tenureCreep!.warning).toBe(false);
  });
  it('prepayment saves interest and months', () => {
    const p = prepayScenario(4_000_000, 9, 180, 200_000)!;
    expect(p.monthsSaved).toBeGreaterThan(0);
    expect(p.interestSaved).toBeGreaterThan(200_000);
  });
  it('LTV slabs', () => {
    expect(maxLoanByLtv(3_000_000, DEFAULT_RULES)).toBe(2_700_000);
    expect(maxLoanByLtv(5_000_000, DEFAULT_RULES)).toBe(4_000_000);
    expect(maxLoanByLtv(20_000_000, DEFAULT_RULES)).toBe(15_000_000);
  });
});

describe('offer matching', () => {
  const req: OfferRequest = {
    purpose: 'balance_transfer', amount: 4_000_000, tenureMonths: 180, propertyValue: 6_500_000,
    netMonthlyIncome: 150_000, otherEmis: 0, age: 38, creditBand: '750+',
  };
  it('ranks by APR and accounts for every lender', () => {
    const m = matchOffers(req, DEMO_PRODUCTS);
    expect(m.offers.length + m.unmatched.length).toBe(4);
    const aprs = m.offers.map((o) => o.apr);
    expect(aprs).toEqual([...aprs].sort((a, b) => a - b));
    expect(m.offers.every((o) => o.apr >= o.rate)).toBe(true);
  });
  it('names unmatched lenders with reasons', () => {
    const m = matchOffers({ ...req, creditBand: 'below-700' }, DEMO_PRODUCTS);
    expect(m.unmatched.map((u) => u.lenderName)).toContain('Neem Bank (demo)');
    expect(m.unmatched[0]!.reasons.length).toBeGreaterThan(0);
  });
  it('returns nothing affordable for a tiny income', () => {
    const m = matchOffers({ ...req, netMonthlyIncome: 15_000 }, DEMO_PRODUCTS);
    expect(m.offers).toHaveLength(0);
    expect(m.maxAffordableLoan).toBe(0);
  });
});
