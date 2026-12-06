import type { LenderProduct, LoanPurpose } from './types.js';

/**
 * Invented lenders and numbers for offline development. They are not real banks, rates or offers.
 */
const base = [
  { lenderId: 'neem', lenderName: 'Neem Bank (demo)', r: [7.85, 8.35], fee: 0.35, cap: 10_000, legal: 7_500, foir: 0.55, age: 70, income: 30_000, bands: 2 },
  { lenderId: 'banyan', lenderName: 'Banyan Housing Finance (demo)', r: [8.1, 8.55, 9.4], fee: 0.5, cap: 15_000, legal: 5_000, foir: 0.6, age: 70, income: 25_000, bands: 3 },
  { lenderId: 'teak', lenderName: 'Teak Co-operative Bank (demo)', r: [7.75, 8.6], fee: 1.0, cap: 25_000, legal: 9_000, foir: 0.5, age: 65, income: 50_000, bands: 2 },
  { lenderId: 'peepal', lenderName: 'Peepal Finance (demo)', r: [8.4, 8.8, 9.75], fee: 0.25, cap: 5_000, legal: 4_000, foir: 0.65, age: 70, income: 20_000, bands: 3 },
];

export const DEMO_PRODUCTS: LenderProduct[] = base.flatMap((b) =>
  (['balance_transfer', 'new_purchase'] as LoanPurpose[]).map((purpose) => {
    const bump = purpose === 'new_purchase' ? 0.1 : 0;
    const round = (x: number) => Math.round(x * 100) / 100;
    return {
      id: `${b.lenderId}-${purpose}`,
      lenderId: b.lenderId,
      lenderName: b.lenderName,
      purpose,
      rates: {
        '750+': round(b.r[0]! + bump),
        '700-749': round(b.r[1]! + bump),
        ...(b.bands === 3 ? { 'below-700': round(b.r[2]! + bump) } : {}),
      },
      processingFeePct: b.fee,
      processingFeeCap: b.cap,
      legalAndValuation: b.legal,
      minLoan: 500_000,
      maxLoan: 50_000_000,
      maxTenureMonths: 360,
      maxIncomeShare: b.foir,
      maxAgeAtEnd: b.age,
      minMonthlyIncome: b.income,
      penalCharges: 'Sample: 2% a month on the overdue amount',
      sourceLabel: 'Sample data (invented lender)',
      capturedAt: '2026-12-05',
    };
  }),
);
