import type { CreditBand, HealthInput, SwitchingCosts } from '@hl/engine';
import { checkNumber, num, type NumberRule } from './parse';

export const COST_FIELDS: { key: keyof SwitchingCosts; label: string; hint: string }[] = [
  { key: 'processingFee', label: 'Processing fee (before GST)', hint: 'Charged by the new lender. GST is added for you.' },
  { key: 'legal', label: 'Legal charges', hint: 'Title check and paperwork.' },
  { key: 'valuation', label: 'Valuation charges', hint: 'Property valuation by the new lender.' },
  { key: 'stampDuty', label: 'Stamp duty', hint: 'On the new mortgage document; varies by state.' },
  { key: 'foreclosure', label: 'Foreclosure charge', hint: 'Charged by your current lender to close the loan.' },
];

export type FieldKey = Exclude<keyof HealthInput, 'costs' | 'creditBand'>;

interface Spec extends NumberRule {
  required: boolean;
}

const money: NumberRule = { max: 1_000_000_000 };
const rate: NumberRule = { min: 0.1, max: 30 };

export const FIELD_SPECS: Record<FieldKey, Spec> = {
  balance: { required: true, positive: true, ...money },
  currentRate: { required: true, ...rate },
  monthsLeft: { required: true, positive: true, integer: true, max: 480 },
  targetRate: { required: true, ...rate },
  propertyValue: { required: true, positive: true, ...money },
  netMonthlyIncome: { required: true, positive: true, ...money },
  otherEmis: { required: true, ...money },
  age: { required: true, min: 18, max: 90, integer: true },
  emisPaid: { required: true, integer: true, max: 480 },
  missedPayments12m: { required: true, integer: true, max: 12 },
  currentEmi: { required: false, ...money },
  repricingRate: { required: false, ...rate },
  repricingFee: { required: false, ...money },
  prepayLumpSum: { required: false, ...money },
  prepayMonthlyExtra: { required: false, ...money },
  discountRate: { required: false, ...rate },
};

export interface CostEntry {
  value: string;
  unknown: boolean;
}

export interface HealthForm {
  fields: Record<FieldKey, string>;
  creditBand: CreditBand | '';
  costs: Record<keyof SwitchingCosts, CostEntry>;
}

export function emptyForm(): HealthForm {
  return {
    fields: Object.fromEntries(Object.keys(FIELD_SPECS).map((k) => [k, ''])) as Record<FieldKey, string>,
    creditBand: '',
    costs: Object.fromEntries(
      COST_FIELDS.map((c) => [c.key, { value: '', unknown: false }]),
    ) as HealthForm['costs'],
  };
}

export function formFromInput(input: HealthInput): HealthForm {
  const form = emptyForm();
  for (const key of Object.keys(FIELD_SPECS) as FieldKey[]) {
    const v = input[key];
    if (typeof v === 'number' && Number.isFinite(v)) form.fields[key] = String(v);
  }
  form.creditBand = input.creditBand;
  for (const { key } of COST_FIELDS) {
    const v = input.costs[key];
    form.costs[key] = v === null ? { value: '', unknown: true } : { value: String(v), unknown: false };
  }
  return form;
}

export function parseForm(form: HealthForm): { input: HealthInput | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const input: Record<string, unknown> = {};

  for (const [key, spec] of Object.entries(FIELD_SPECS) as [FieldKey, Spec][]) {
    const text = form.fields[key];
    if (!spec.required && text.trim() === '') continue;
    const error = checkNumber(text, spec);
    if (error) errors[key] = error;
    else input[key] = num(text);
  }

  if (form.creditBand) input.creditBand = form.creditBand;
  else errors.creditBand = 'Choose your credit score band.';

  const costs = {} as SwitchingCosts;
  for (const { key } of COST_FIELDS) {
    const entry = form.costs[key];
    if (entry.unknown) {
      costs[key] = null;
    } else if (entry.value.trim() === '') {
      errors[`cost_${key}`] = 'Enter an amount (0 if there is none) or tick “I don’t know”.';
    } else {
      const error = checkNumber(entry.value, money);
      if (error) errors[`cost_${key}`] = error;
      else costs[key] = num(entry.value);
    }
  }
  input.costs = costs;
  if (typeof input.prepayLumpSum === 'number' && typeof input.balance === 'number' && input.prepayLumpSum > input.balance) {
    errors.prepayLumpSum = 'This cannot be more than the outstanding balance.';
  }

  return Object.keys(errors).length ? { input: null, errors } : { input: input as unknown as HealthInput, errors };
}
