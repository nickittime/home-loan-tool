'use client';

import { useRef, type FormEvent } from 'react';
import { CREDIT_BANDS } from '@/lib/format';
import { COST_FIELDS, FIELD_SPECS, type CostEntry, type FieldKey, type HealthForm } from '@/lib/healthForm';
import type { SurveyAnswers } from '@/lib/types';
import { focusFirstError } from '@/lib/hooks';
import { Button } from '../ui';
import { NumberField, RupeeField, SelectField } from '../ui/Field';
import { SurveyQuestions } from './SurveyQuestions';

interface Props {
  form: HealthForm;
  errors: Record<string, string>;
  survey: SurveyAnswers;
  onChange: (form: HealthForm) => void;
  onSurvey: (survey: SurveyAnswers) => void;
  /** Returns false when validation failed. */
  onSubmit: () => boolean;
  onClear: () => void;
}

export function HealthFormView({ form, errors, survey, onChange, onSurvey, onSubmit, onClear }: Props) {
  const ref = useRef<HTMLFormElement>(null);

  const common = (key: FieldKey) => ({
    value: form.fields[key],
    onChange: (v: string) => onChange({ ...form, fields: { ...form.fields, [key]: v } }),
    error: errors[key],
    optional: !FIELD_SPECS[key].required,
  });
  const setCost = (key: keyof HealthForm['costs'], entry: CostEntry) =>
    onChange({ ...form, costs: { ...form.costs, [key]: entry } });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!onSubmit()) focusFirstError(ref.current);
  }

  const errorCount = Object.keys(errors).length;

  return (
    <form ref={ref} onSubmit={submit} noValidate>
      <fieldset className="card">
        <legend>Your current loan</legend>
        <div className="grid-2">
          <RupeeField label="Outstanding balance" {...common('balance')} />
          <NumberField label="Current interest rate" suffix="% a year" decimal {...common('currentRate')} />
          <NumberField label="Months left" suffix="months" {...common('monthsLeft')} />
          <RupeeField label="Current EMI" hint="Lets us check whether your tenure has stretched." {...common('currentEmi')} />
          <NumberField label="EMIs already paid" suffix="EMIs" {...common('emisPaid')} />
          <NumberField label="Missed payments in the last 12 months" hint="Enter 0 if none." {...common('missedPayments12m')} />
        </div>
      </fieldset>

      <fieldset className="card">
        <legend>About you and the property</legend>
        <div className="grid-2">
          <RupeeField label="Property value today" hint="Your best estimate of market value." {...common('propertyValue')} />
          <RupeeField label="Net monthly income" hint="Take-home pay." {...common('netMonthlyIncome')} />
          <RupeeField label="Other EMIs each month" hint="Car, personal and other loans. 0 if none." {...common('otherEmis')} />
          <NumberField label="Your age" suffix="years" {...common('age')} />
          <SelectField label="Credit score" placeholder="Choose a band" options={CREDIT_BANDS} value={form.creditBand}
            onChange={(v) => onChange({ ...form, creditBand: v as HealthForm['creditBand'] })} error={errors.creditBand} />
        </div>
      </fieldset>

      <fieldset className="card">
        <legend>The rate you are comparing with</legend>
        <NumberField label="Rate at another lender" hint="A rate you have seen elsewhere." suffix="% a year" decimal
          {...common('targetRate')} />
      </fieldset>

      <fieldset className="card">
        <legend>Cost of switching</legend>
        <p className="hint">
          If you do not know a cost, tick “I don’t know”. It is then left out of the totals and listed, never counted as zero.
        </p>
        <div className="grid-2">
          {COST_FIELDS.map(({ key, label, hint }) => {
            const entry = form.costs[key];
            return (
              <div key={key} className="cost">
                <RupeeField label={label} hint={hint} disabled={entry.unknown} value={entry.value}
                  onChange={(v) => setCost(key, { ...entry, value: v })} error={errors[`cost_${key}`]} />
                <label className="checkbox">
                  <input type="checkbox" checked={entry.unknown}
                    onChange={(e) => setCost(key, { value: '', unknown: e.target.checked })} />
                  <span>I don’t know<span className="sr-only"> the {label.toLowerCase()}</span></span>
                </label>
              </div>
            );
          })}
        </div>
      </fieldset>

      <details className="card">
        <summary>Repricing, prepayment and other options (optional)</summary>
        <div className="grid-2">
          <NumberField label="Rate your lender offers to reprice to" suffix="% a year" decimal {...common('repricingRate')} />
          <RupeeField label="Repricing (conversion) fee" {...common('repricingFee')} />
          <RupeeField label="One-time prepayment you could make" {...common('prepayLumpSum')} />
          <RupeeField label="Extra amount you could pay monthly" {...common('prepayMonthlyExtra')} />
          <NumberField label="Discount rate" suffix="% a year" decimal
            hint="Used to value future savings in today’s money. Defaults to your current rate." {...common('discountRate')} />
        </div>
      </details>

      <SurveyQuestions value={survey} onChange={onSurvey} />

      {errorCount > 0 && (
        <p className="error-text" role="alert">
          Please fix {errorCount} {errorCount === 1 ? 'field' : 'fields'} marked above.
        </p>
      )}
      <div className="actions">
        <Button type="submit" variant="primary">See my estimate</Button>
        <Button variant="link" onClick={onClear}>Clear form</Button>
      </div>
    </form>
  );
}
