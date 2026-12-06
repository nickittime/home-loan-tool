export type CreditBand = '750+' | '700-749' | 'below-700';
export type CheckStatus = 'pass' | 'borderline' | 'fail';
export type LoanPurpose = 'balance_transfer' | 'new_purchase';

export type ResultState =
  | 'need_more_info'
  | 'ask_lender_first'
  | 'switch_unlikely'
  | 'stay'
  | 'marginal'
  | 'switch_worth_exploring';

/** Rupee amounts. `null` means "unknown": excluded from totals and listed, never treated as zero. */
export interface SwitchingCosts {
  processingFee: number | null; // before GST
  legal: number | null;
  valuation: number | null;
  stampDuty: number | null;
  foreclosure: number | null;
}

export interface HealthInput {
  balance: number;
  currentRate: number; // annual %
  monthsLeft: number;
  targetRate: number; // annual %
  propertyValue: number;
  netMonthlyIncome: number;
  otherEmis: number;
  age: number;
  creditBand: CreditBand;
  emisPaid: number;
  missedPayments12m: number;
  costs: SwitchingCosts;
  currentEmi?: number;
  repricingRate?: number;
  repricingFee?: number;
  prepayLumpSum?: number;
  prepayMonthlyExtra?: number;
  discountRate?: number;
}

export interface Rules {
  version: string;
  gstPct: number;
  maxBreakEvenMonths: number;
  marginalBreakEvenMonths: number;
  marginalNetSaving: number;
  repriceShareOfSwitch: number;
  repriceMinSaving: number;
  minEmisPaid: number;
  foirPass: number;
  foirBorderline: number;
  agePass: number;
  ageBorderline: number;
  ltvSlabs: { upTo: number | null; cap: number }[];
}

export interface EligibilityCheck {
  id: 'emis_paid' | 'missed_payments' | 'loan_to_value' | 'income_share' | 'age_at_end' | 'credit_score';
  label: string;
  status: CheckStatus;
  detail: string;
}

export interface SavingScenario {
  rate: number;
  oldEmi: number;
  newEmi: number;
  monthlySaving: number;
  cost: number;
  netSaving: number;
  discountedSaving: number;
  breakEvenMonth: number | null;
  shorterTenure: { months: number; monthsSaved: number; netSaving: number } | null;
}

export interface PrepayScenario {
  monthsSaved: number;
  interestSaved: number;
  newMonths: number;
}

export interface TenureCreep {
  derivedMonths: number | null; // null when the EMI does not cover the interest
  warning: boolean;
}

export interface HealthResult {
  state: ResultState;
  reasons: string[];
  missing: string[];
  currentEmi: number;
  totalInterestIfStay: number;
  switching: SavingScenario | null;
  repricing: SavingScenario | null;
  prepay: PrepayScenario | null;
  excludedCosts: string[];
  eligibility: EligibilityCheck[];
  rateShift: { shift: number; netSaving: number }[];
  tenureCreep: TenureCreep | null;
  savingsBand: 'none' | 'under_50k' | '50k_to_1l' | '1l_plus' | null;
  breakEvenBand: 'up_to_24' | '25_to_60' | 'over_60_or_never' | null;
  engineVersion: string;
  rulesVersion: string;
}

export interface LenderProduct {
  id: string;
  lenderId: string;
  lenderName: string;
  purpose: LoanPurpose;
  rates: Partial<Record<CreditBand, number>>; // no entry = lender does not serve the band
  processingFeePct: number;
  processingFeeCap: number;
  legalAndValuation: number;
  minLoan: number;
  maxLoan: number;
  maxTenureMonths: number;
  maxIncomeShare: number;
  maxAgeAtEnd: number;
  minMonthlyIncome: number;
  penalCharges: string;
  sourceLabel: string;
  capturedAt: string; // ISO date
}

export interface OfferRequest {
  purpose: LoanPurpose;
  amount: number;
  tenureMonths: number;
  propertyValue: number;
  netMonthlyIncome: number;
  otherEmis: number;
  age: number;
  creditBand: CreditBand;
}

/** An estimate computed by the platform. It is never a lender's pre-approval. */
export interface IndicativeOffer {
  productId: string;
  lenderId: string;
  lenderName: string;
  amount: number;
  tenureMonths: number;
  rate: number;
  apr: number;
  emi: number;
  fees: number;
  totalPayable: number;
  penalCharges: string;
  sourceLabel: string;
  capturedAt: string;
}

export interface OfferMatch {
  offers: IndicativeOffer[]; // sorted by APR, ties by lender name
  unmatched: { lenderName: string; reasons: string[] }[];
  rankedBy: 'apr';
  maxAffordableLoan: number;
}
