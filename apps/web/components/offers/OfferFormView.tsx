'use client';

import type { LoanPurpose } from '@hl/engine';
import { useRef, type FormEvent } from 'react';
import { CREDIT_BANDS, PURPOSE_LABEL } from '@/lib/format';
import { focusFirstError } from '@/lib/hooks';
import type { OfferFieldKey, OfferForm } from '@/lib/offerForm';
import { Button } from '../ui';
import { NumberField, RupeeField, SelectField } from '../ui/Field';

export function OfferFormView({ form, errors, onChange, onSubmit }: {
  form: OfferForm;
  errors: Record<string, string>;
  onChange: (form: OfferForm) => void;
  onSubmit: () => boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const common = (key: OfferFieldKey) => ({
    value: form.fields[key],
    onChange: (v: string) => onChange({ ...form, fields: { ...form.fields, [key]: v } }),
    error: errors[key],
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!onSubmit()) focusFirstError(ref.current);
  }

  return (
    <form ref={ref} onSubmit={submit} noValidate className="card">
      <fieldset className="toggle">
        <legend>What do you want to do?</legend>
        {(Object.keys(PURPOSE_LABEL) as LoanPurpose[]).map((p) => (
          <label key={p} className={form.purpose === p ? 'selected' : undefined}>
            <input type="radio" name="purpose" checked={form.purpose === p} onChange={() => onChange({ ...form, purpose: p })} />
            <span>{PURPOSE_LABEL[p]}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid-2">
        <RupeeField label={form.purpose === 'balance_transfer' ? 'Balance to transfer' : 'Loan amount you want'} {...common('amount')} />
        <NumberField label="Tenure" suffix="months" {...common('tenureMonths')} />
        <RupeeField label="Property value" {...common('propertyValue')} />
        <RupeeField label="Net monthly income" {...common('netMonthlyIncome')} />
        <RupeeField label="Other EMIs each month" hint="0 if none." {...common('otherEmis')} />
        <NumberField label="Your age" suffix="years" {...common('age')} />
        <SelectField label="Credit score" placeholder="Choose a band" options={CREDIT_BANDS} value={form.creditBand}
          onChange={(v) => onChange({ ...form, creditBand: v as OfferForm['creditBand'] })} error={errors.creditBand} />
      </div>
      <Button type="submit" variant="primary">Show indicative offers</Button>
    </form>
  );
}
