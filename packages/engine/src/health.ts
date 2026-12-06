import { amortise, emi, presentValue } from './loan.js';
import { DEFAULT_RULES, ENGINE_VERSION, ltvCap } from './rules.js';
import type {
  EligibilityCheck, HealthInput, HealthResult, PrepayScenario, Rules, SavingScenario,
  CheckStatus, SwitchingCosts, TenureCreep,
} from './types.js';

const REQUIRED = [
  'balance', 'currentRate', 'monthsLeft', 'targetRate', 'propertyValue', 'netMonthlyIncome',
  'otherEmis', 'age', 'creditBand', 'emisPaid', 'missedPayments12m',
] as const;
const MUST_BE_POSITIVE = new Set<string>([
  'balance', 'currentRate', 'monthsLeft', 'targetRate', 'propertyValue', 'netMonthlyIncome', 'age',
]);

const COST_LABELS: Record<keyof SwitchingCosts, string> = {
  processingFee: 'Processing fee',
  legal: 'Legal charges',
  valuation: 'Valuation charges',
  stampDuty: 'Stamp duty',
  foreclosure: 'Foreclosure charge',
};

export function switchingCost(costs: SwitchingCosts, rules: Rules = DEFAULT_RULES) {
  let total = 0;
  const excluded: string[] = [];
  for (const key of Object.keys(COST_LABELS) as (keyof SwitchingCosts)[]) {
    const value = costs[key];
    if (value === null || value === undefined || Number.isNaN(value)) {
      excluded.push(COST_LABELS[key]);
      continue;
    }
    total += key === 'processingFee' ? value * (1 + rules.gstPct / 100) : value;
  }
  return { total, excluded };
}

export function savingScenario(
  balance: number, currentRate: number, newRate: number, months: number, cost: number, discountRate: number,
): SavingScenario {
  const oldEmi = emi(balance, currentRate, months);
  const newEmi = emi(balance, newRate, months);
  const monthlySaving = oldEmi - newEmi;
  const netSaving = monthlySaving * months - cost;
  let breakEvenMonth: number | null = null;
  if (monthlySaving > 0) {
    const m = Math.max(0, Math.ceil(cost / monthlySaving - 1e-9));
    breakEvenMonth = m <= months ? m : null;
  }
  // Shorter-tenure mode: keep paying the old EMI at the new rate.
  const stay = amortise(balance, currentRate, oldEmi);
  const shorter = newRate < currentRate ? amortise(balance, newRate, oldEmi) : null;
  return {
    rate: newRate,
    oldEmi,
    newEmi,
    monthlySaving,
    cost,
    netSaving,
    discountedSaving: presentValue(monthlySaving, discountRate, months) - cost,
    breakEvenMonth,
    shorterTenure: stay && shorter
      ? { months: shorter.months, monthsSaved: stay.months - shorter.months, netSaving: stay.totalPaid - shorter.totalPaid - cost }
      : null,
  };
}

export function prepayScenario(
  balance: number, rate: number, months: number, lumpSum = 0, monthlyExtra = 0,
): PrepayScenario | null {
  if (lumpSum <= 0 && monthlyExtra <= 0) return null;
  const paidNow = Math.min(lumpSum, balance);
  const instalment = emi(balance, rate, months);
  const base = amortise(balance, rate, instalment);
  const after = amortise(balance - paidNow, rate, instalment, monthlyExtra);
  if (!base || !after) return null;
  return {
    monthsSaved: base.months - after.months,
    interestSaved: base.totalInterest - after.totalInterest,
    newMonths: after.months,
  };
}

export function tenureCreep(balance: number, rate: number, monthsLeft: number, currentEmi?: number): TenureCreep | null {
  if (!currentEmi || currentEmi <= 0) return null;
  const walk = amortise(balance, rate, currentEmi);
  if (!walk) return { derivedMonths: null, warning: true };
  return { derivedMonths: walk.months, warning: Math.abs(walk.months - monthsLeft) > 3 };
}

export function eligibilityChecks(input: HealthInput, rules: Rules = DEFAULT_RULES): EligibilityCheck[] {
  const newEmi = emi(input.balance, input.targetRate, input.monthsLeft);
  const share = (newEmi + input.otherEmis) / input.netMonthlyIncome;
  const ltv = input.balance / input.propertyValue;
  const cap = ltvCap(input.balance, rules);
  const ageAtEnd = input.age + input.monthsLeft / 12;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const band = (v: number, pass: number, border: number): CheckStatus =>
    v <= pass ? 'pass' : v <= border ? 'borderline' : 'fail';
  return [
    { id: 'emis_paid', label: 'EMIs already paid', status: input.emisPaid >= rules.minEmisPaid ? 'pass' : 'fail',
      detail: `${input.emisPaid} paid; at least ${rules.minEmisPaid} assumed` },
    { id: 'missed_payments', label: 'Missed payments in 12 months',
      status: input.missedPayments12m === 0 ? 'pass' : input.missedPayments12m === 1 ? 'borderline' : 'fail',
      detail: `${input.missedPayments12m} missed` },
    { id: 'loan_to_value', label: 'Loan to property value', status: ltv <= cap ? 'pass' : 'fail',
      detail: `${pct(ltv)} against a cap of ${pct(cap)}` },
    { id: 'income_share', label: 'All EMIs as share of income', status: band(share, rules.foirPass, rules.foirBorderline),
      detail: `${pct(share)} of net monthly income` },
    { id: 'age_at_end', label: 'Age when loan ends', status: band(ageAtEnd, rules.agePass, rules.ageBorderline),
      detail: `${Math.round(ageAtEnd)} years` },
    { id: 'credit_score', label: 'Credit score',
      status: input.creditBand === '750+' ? 'pass' : input.creditBand === '700-749' ? 'borderline' : 'fail',
      detail: input.creditBand },
  ];
}

export function assessLoan(input: Partial<HealthInput>, rules: Rules = DEFAULT_RULES): HealthResult {
  const missing = REQUIRED.filter((key) => {
    const v = input[key];
    if (v === undefined || v === null) return true;
    if (typeof v === 'number') return !Number.isFinite(v) || v < 0 || (MUST_BE_POSITIVE.has(key) && v === 0);
    return false;
  }) as string[];
  if (!input.costs) missing.push('costs');

  const empty: HealthResult = {
    state: 'need_more_info', reasons: ['missing_inputs'], missing, currentEmi: 0, totalInterestIfStay: 0,
    switching: null, repricing: null, prepay: null, excludedCosts: [], eligibility: [], rateShift: [],
    tenureCreep: null, savingsBand: null, breakEvenBand: null,
    engineVersion: ENGINE_VERSION, rulesVersion: rules.version,
  };
  if (missing.length) return empty;
  const i = input as HealthInput;

  const { total: cost, excluded } = switchingCost(i.costs, rules);
  const discount = i.discountRate ?? i.currentRate;
  const switching = savingScenario(i.balance, i.currentRate, i.targetRate, i.monthsLeft, cost, discount);
  const repricing = i.repricingRate && i.repricingRate > 0
    ? savingScenario(i.balance, i.currentRate, i.repricingRate, i.monthsLeft, i.repricingFee ?? 0, discount)
    : null;
  const eligibility = eligibilityChecks(i, rules);
  const hasFail = eligibility.some((c) => c.status === 'fail');
  const breakEven = switching.breakEvenMonth;
  const viable = !hasFail && switching.netSaving > 0 && breakEven !== null && breakEven <= rules.maxBreakEvenMonths;
  const repriceSaving = repricing?.netSaving ?? 0;

  let state: HealthResult['state'];
  const reasons: string[] = [];
  if (repricing && repriceSaving > 0 && viable && repriceSaving >= rules.repriceShareOfSwitch * switching.netSaving) {
    state = 'ask_lender_first';
    reasons.push('repricing_saves_most_of_switching');
  } else if (repricing && !viable && repriceSaving >= rules.repriceMinSaving) {
    state = 'ask_lender_first';
    reasons.push('repricing_saves_and_switch_not_viable');
  } else if (hasFail) {
    state = 'switch_unlikely';
    reasons.push(...eligibility.filter((c) => c.status === 'fail').map((c) => `fail_${c.id}`));
  } else if (switching.netSaving <= 0 || breakEven === null || breakEven > rules.maxBreakEvenMonths) {
    state = 'stay';
    reasons.push(switching.netSaving <= 0 ? 'no_net_saving' : 'break_even_too_long');
    if (repriceSaving > 0) reasons.push('repricing_still_saves');
  } else if (breakEven > rules.marginalBreakEvenMonths || switching.netSaving < rules.marginalNetSaving) {
    state = 'marginal';
    reasons.push(breakEven > rules.marginalBreakEvenMonths ? 'slow_break_even' : 'small_saving');
  } else {
    state = 'switch_worth_exploring';
    reasons.push(...eligibility.filter((c) => c.status === 'borderline').map((c) => `borderline_${c.id}`));
  }

  // A saving that leaves out unknown costs is not enough to call a switch worthwhile.
  if (excluded.length && state === 'switch_worth_exploring') {
    state = 'marginal';
    reasons.unshift('costs_unknown');
  }

  const currentEmi = switching.oldEmi;
  const rateShift = [-1, 1].map((shift) => ({
    shift,
    netSaving: savingScenario(i.balance, i.currentRate, Math.max(0, i.targetRate + shift), i.monthsLeft, cost, discount).netSaving,
  }));

  return {
    state,
    reasons,
    missing: [],
    currentEmi,
    totalInterestIfStay: currentEmi * i.monthsLeft - i.balance,
    switching,
    repricing,
    prepay: prepayScenario(i.balance, i.currentRate, i.monthsLeft, i.prepayLumpSum, i.prepayMonthlyExtra),
    excludedCosts: excluded,
    eligibility,
    rateShift,
    tenureCreep: tenureCreep(i.balance, i.currentRate, i.monthsLeft, i.currentEmi),
    savingsBand: switching.netSaving <= 0 ? 'none' : switching.netSaving < 50_000 ? 'under_50k'
      : switching.netSaving < 100_000 ? '50k_to_1l' : '1l_plus',
    breakEvenBand: excluded.length ? null : breakEven === null || breakEven > 60 ? 'over_60_or_never' : breakEven <= 24 ? 'up_to_24' : '25_to_60',
    engineVersion: ENGINE_VERSION,
    rulesVersion: rules.version,
  };
}
