import type { Rules } from './types.js';

export const ENGINE_VERSION = '0.1.0';

/** Starting guesses from the PRD. Admins publish new versions; none of these is a lender's policy. */
export const DEFAULT_RULES: Rules = {
  version: '2026-12-05',
  gstPct: 18,
  maxBreakEvenMonths: 60,
  marginalBreakEvenMonths: 24,
  marginalNetSaving: 50_000,
  repriceShareOfSwitch: 0.8,
  repriceMinSaving: 50_000,
  minEmisPaid: 12,
  foirPass: 0.5,
  foirBorderline: 0.65,
  agePass: 60,
  ageBorderline: 70,
  // RBI loan-to-value caps for commercial banks.
  ltvSlabs: [
    { upTo: 3_000_000, cap: 0.9 },
    { upTo: 7_500_000, cap: 0.8 },
    { upTo: null, cap: 0.75 },
  ],
};

export function ltvCap(loan: number, rules: Rules): number {
  const slab = rules.ltvSlabs.find((s) => s.upTo === null || loan <= s.upTo);
  return slab ? slab.cap : rules.ltvSlabs[rules.ltvSlabs.length - 1]!.cap;
}

/** Largest loan the LTV slabs allow for a property value. */
export function maxLoanByLtv(propertyValue: number, rules: Rules): number {
  let best = 0;
  let floor = 0;
  for (const slab of rules.ltvSlabs) {
    const ceiling = slab.upTo ?? Number.POSITIVE_INFINITY;
    const amount = Math.min(propertyValue * slab.cap, ceiling);
    if (amount > floor) best = Math.max(best, amount);
    floor = ceiling;
  }
  return Math.floor(best);
}
