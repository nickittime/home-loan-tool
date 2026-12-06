import type { CreditBand, LoanPurpose, OfferRequest } from '@hl/engine';
import { checkNumber, num, type NumberRule } from './parse';

export type OfferFieldKey = 'amount' | 'tenureMonths' | 'propertyValue' | 'netMonthlyIncome' | 'otherEmis' | 'age';

export interface OfferForm {
  purpose: LoanPurpose;
  fields: Record<OfferFieldKey, string>;
  creditBand: CreditBand | '';
}

const money: NumberRule = { max: 1_000_000_000 };

const SPECS: Record<OfferFieldKey, NumberRule> = {
  amount: { positive: true, ...money },
  tenureMonths: { min: 12, max: 360, integer: true },
  propertyValue: { positive: true, ...money },
  netMonthlyIncome: { positive: true, ...money },
  otherEmis: money,
  age: { min: 18, max: 90, integer: true },
};

export function emptyOfferForm(purpose: LoanPurpose): OfferForm {
  return {
    purpose,
    fields: { amount: '', tenureMonths: '', propertyValue: '', netMonthlyIncome: '', otherEmis: '', age: '' },
    creditBand: '',
  };
}

export function offerFormFrom(request: OfferRequest): OfferForm {
  const form = emptyOfferForm(request.purpose);
  for (const key of Object.keys(SPECS) as OfferFieldKey[]) {
    if (Number.isFinite(request[key])) form.fields[key] = String(Math.round(request[key]));
  }
  form.creditBand = request.creditBand;
  return form;
}

export function parseOfferForm(form: OfferForm): { request: OfferRequest | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const values = {} as Record<OfferFieldKey, number>;
  for (const [key, spec] of Object.entries(SPECS) as [OfferFieldKey, NumberRule][]) {
    const error = checkNumber(form.fields[key], spec);
    if (error) errors[key] = error;
    else values[key] = num(form.fields[key]);
  }
  if (!form.creditBand) errors.creditBand = 'Choose your credit score band.';
  if (Object.keys(errors).length || !form.creditBand) return { request: null, errors };
  return { request: { purpose: form.purpose, creditBand: form.creditBand, ...values }, errors };
}
