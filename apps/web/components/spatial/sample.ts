import { emi, savingScenario } from '@hl/engine';

/** The made-up loan the home page illustrates. Not a customer and not an offer. */
export const SAMPLE = { principal: 4_000_000, rate: 9, months: 180, lowerRate: 7.75, switchingCost: 30_000 };

const totalPaid = emi(SAMPLE.principal, SAMPLE.rate, SAMPLE.months) * SAMPLE.months;
const { netSaving } = savingScenario(
  SAMPLE.principal, SAMPLE.rate, SAMPLE.lowerRate, SAMPLE.months, SAMPLE.switchingCost, SAMPLE.rate,
);

/** Out of every 100 rupees repaid on the sample loan. */
export const PRINCIPAL_SHARE = Math.round((SAMPLE.principal / totalPaid) * 100);
export const INTEREST_SHARE = 100 - PRINCIPAL_SHARE;
/** How many of those 100 the lower rate would keep, after switching costs. */
export const SAVED_SHARE = Math.round((netSaving / totalPaid) * 100);
export const SAMPLE_TOTAL = Math.round(totalPaid);
