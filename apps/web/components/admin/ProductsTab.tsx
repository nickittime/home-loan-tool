'use client';

import type { CreditBand, LenderProduct } from '@hl/engine';
import { useRef, useState, type FormEvent } from 'react';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { useConfig } from '@/lib/config';
import { CREDIT_BANDS, PURPOSE_LABEL } from '@/lib/format';
import { focusFirstError, useAction } from '@/lib/hooks';
import { checkNumber, num, type NumberRule } from '@/lib/parse';
import { Alert, Button } from '../ui';
import { TextField } from '../ui/Field';
import { ResourceView } from './ResourceView';

type NumericKey =
  | 'processingFeePct' | 'processingFeeCap' | 'legalAndValuation' | 'minLoan' | 'maxLoan'
  | 'maxTenureMonths' | 'maxIncomeShare' | 'maxAgeAtEnd' | 'minMonthlyIncome';

const NUMERIC: { key: NumericKey; label: string; rule?: NumberRule }[] = [
  { key: 'processingFeePct', label: 'Processing fee (% of loan)', rule: { max: 5 } },
  { key: 'processingFeeCap', label: 'Processing fee cap (₹)' },
  { key: 'legalAndValuation', label: 'Legal and valuation (₹)' },
  { key: 'minLoan', label: 'Smallest loan (₹)' },
  { key: 'maxLoan', label: 'Largest loan (₹)', rule: { positive: true } },
  { key: 'maxTenureMonths', label: 'Longest tenure (months)', rule: { min: 12, max: 480, integer: true } },
  { key: 'maxIncomeShare', label: 'Max EMI share of income (0.1 to 0.9)', rule: { min: 0.1, max: 0.9 } },
  { key: 'maxAgeAtEnd', label: 'Max age at loan end', rule: { min: 40, max: 90, integer: true } },
  { key: 'minMonthlyIncome', label: 'Min monthly income (₹)' },
];

type TextKey = 'penalCharges' | 'sourceLabel' | 'capturedAt';

export function ProductsTab() {
  return (
    <ResourceView load={api.adminProducts}>
      {({ products }) => (
        <>
          <p className="hint">Publishing replaces the live product immediately.</p>
          {products.map((p) => <ProductEditor key={p.id} product={p} />)}
        </>
      )}
    </ResourceView>
  );
}

function ProductEditor({ product }: { product: LenderProduct }) {
  const { reload: reloadConfig } = useConfig();
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(product);
  const [rates, setRates] = useState<Record<CreditBand, string>>(() => ({
    '750+': String(product.rates['750+'] ?? ''),
    '700-749': String(product.rates['700-749'] ?? ''),
    'below-700': String(product.rates['below-700'] ?? ''),
  }));
  const [numbers, setNumbers] = useState(() =>
    Object.fromEntries(NUMERIC.map(({ key }) => [key, String(product[key])])) as Record<NumericKey, string>);
  const [texts, setTexts] = useState<Record<TextKey, string>>({
    penalCharges: product.penalCharges,
    sourceLabel: product.sourceLabel,
    capturedAt: product.capturedAt.slice(0, 10),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [published, setPublished] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    const next: LenderProduct = { ...saved, ...texts, rates: {} };
    for (const { value } of CREDIT_BANDS) {
      if (rates[value].trim() === '') continue; // blank: this lender does not serve the band
      const problem = checkNumber(rates[value], { min: 0.1, max: 30 });
      if (problem) found[value] = problem;
      else next.rates[value] = num(rates[value]);
    }
    for (const { key, rule } of NUMERIC) {
      const problem = checkNumber(numbers[key], rule);
      if (problem) found[key] = problem;
      else next[key] = num(numbers[key]);
    }
    for (const key of Object.keys(texts) as TextKey[]) if (!texts[key].trim()) found[key] = 'This is required.';
    setErrors(found);
    setPublished(false);
    if (Object.keys(found).length) return focusFirstError(form.current);
    run(
      async () => {
        const res = await api.adminPutProduct(next);
        setSaved(res.product);
        setPublished(true);
        reloadConfig();
      },
      (err) => { setErrors(fieldErrors(err)); return errorMessage(err); },
    );
  }

  return (
    <details className="card">
      <summary>{saved.lenderName} · {PURPOSE_LABEL[saved.purpose]}</summary>
      <form ref={form} onSubmit={submit} noValidate>
        <p className="hint">Product id: {saved.id}</p>
        <fieldset>
          <legend>Interest rate by credit band (% a year; blank means not served)</legend>
          <div className="grid-3">
            {CREDIT_BANDS.map(({ value, label }) => (
              <TextField key={value} label={label} inputMode="decimal" value={rates[value]} error={errors[value]}
                onChange={(v) => { setRates({ ...rates, [value]: v }); setPublished(false); }} />
            ))}
          </div>
        </fieldset>
        <div className="grid-3">
          {NUMERIC.map(({ key, label }) => (
            <TextField key={key} label={label} inputMode="decimal" value={numbers[key]} error={errors[key]}
              onChange={(v) => { setNumbers({ ...numbers, [key]: v }); setPublished(false); }} />
          ))}
        </div>
        <div className="grid-3">
          <TextField label="Penal charges" maxLength={300} value={texts.penalCharges} error={errors.penalCharges}
            onChange={(v) => setTexts({ ...texts, penalCharges: v })} />
          <TextField label="Source" maxLength={200} value={texts.sourceLabel} error={errors.sourceLabel}
            onChange={(v) => setTexts({ ...texts, sourceLabel: v })} />
          <TextField label="Captured on" type="date" value={texts.capturedAt} error={errors.capturedAt}
            onChange={(v) => setTexts({ ...texts, capturedAt: v })} />
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        {published && <Alert tone="success">Published.</Alert>}
        <Button type="submit" busy={busy}>
          Publish<span className="sr-only"> {saved.lenderName} {PURPOSE_LABEL[saved.purpose]}</span>
        </Button>
      </form>
    </details>
  );
}
