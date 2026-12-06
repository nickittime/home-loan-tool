import { apr, emi, principalFor } from './loan.js';
import { DEFAULT_RULES, ltvCap, maxLoanByLtv } from './rules.js';
import type { IndicativeOffer, LenderProduct, OfferMatch, OfferRequest, Rules } from './types.js';

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/**
 * Instant indicative eligibility across every lender product for the purpose.
 * Ranking uses APR only (ties alphabetical). No commission or partner field is an input.
 */
export function matchOffers(req: OfferRequest, products: LenderProduct[], rules: Rules = DEFAULT_RULES): OfferMatch {
  const offers: IndicativeOffer[] = [];
  const unmatched: OfferMatch['unmatched'] = [];
  let maxAffordableLoan = 0;

  for (const p of products.filter((x) => x.purpose === req.purpose)) {
    const reasons: string[] = [];
    const rate = p.rates[req.creditBand];
    if (rate === undefined) reasons.push(`Credit score band ${req.creditBand} is not served`);
    if (req.netMonthlyIncome < p.minMonthlyIncome) reasons.push(`Needs net income of at least ${rupees(p.minMonthlyIncome)} a month`);
    if (req.amount < p.minLoan) reasons.push(`Smallest loan is ${rupees(p.minLoan)}`);
    if (req.amount > p.maxLoan) reasons.push(`Largest loan is ${rupees(p.maxLoan)}`);
    if (req.tenureMonths > p.maxTenureMonths) reasons.push(`Longest tenure is ${p.maxTenureMonths} months`);
    if (req.age + req.tenureMonths / 12 > p.maxAgeAtEnd) reasons.push(`Loan must end by age ${p.maxAgeAtEnd}`);
    if (req.amount > req.propertyValue * ltvCap(req.amount, rules)) reasons.push('Loan is above the loan-to-value cap for this property');

    if (rate !== undefined) {
      const tenure = Math.min(req.tenureMonths, p.maxTenureMonths);
      const room = req.netMonthlyIncome * p.maxIncomeShare - req.otherEmis;
      const affordable = Math.floor(Math.min(principalFor(room, rate, tenure), maxLoanByLtv(req.propertyValue, rules), p.maxLoan));
      if (req.netMonthlyIncome >= p.minMonthlyIncome && req.age + tenure / 12 <= p.maxAgeAtEnd) {
        maxAffordableLoan = Math.max(maxAffordableLoan, affordable);
      }
      const instalment = emi(req.amount, rate, req.tenureMonths);
      if (instalment + req.otherEmis > req.netMonthlyIncome * p.maxIncomeShare) {
        reasons.push(`All EMIs would exceed ${Math.round(p.maxIncomeShare * 100)}% of income`);
      }
      if (!reasons.length) {
        const fee = Math.min((req.amount * p.processingFeePct) / 100, p.processingFeeCap);
        const fees = fee * (1 + rules.gstPct / 100) + p.legalAndValuation;
        offers.push({
          productId: p.id, lenderId: p.lenderId, lenderName: p.lenderName, amount: req.amount,
          tenureMonths: req.tenureMonths, rate, apr: apr(req.amount, fees, instalment, req.tenureMonths),
          emi: instalment, fees, totalPayable: instalment * req.tenureMonths + fees,
          penalCharges: p.penalCharges, sourceLabel: p.sourceLabel, capturedAt: p.capturedAt,
        });
      }
    }
    if (reasons.length) unmatched.push({ lenderName: p.lenderName, reasons });
  }

  offers.sort((a, b) => a.apr - b.apr || a.lenderName.localeCompare(b.lenderName));
  unmatched.sort((a, b) => a.lenderName.localeCompare(b.lenderName));
  return { offers, unmatched, rankedBy: 'apr', maxAffordableLoan };
}
