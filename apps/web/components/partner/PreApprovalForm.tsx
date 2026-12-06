'use client';

import { useRef, useState, type FormEvent } from 'react';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { focusFirstError, useAction } from '@/lib/hooks';
import { checkNumber, num } from '@/lib/parse';
import type { Application, PartnerApplication } from '@/lib/types';
import { Alert, Button } from '../ui';
import { NumberField, RupeeField, TextField } from '../ui/Field';

/** The earliest date the API accepts: it requires a date after today (UTC). */
const earliest = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

export function PreApprovalForm({ app, onIssued, onCancel }: {
  app: PartnerApplication;
  onIssued: (app: Application) => void;
  onCancel: () => void;
}) {
  const { busy, error, run } = useAction();
  const [amount, setAmount] = useState(String(Math.round(app.amount)));
  const [rate, setRate] = useState('');
  const [tenure, setTenure] = useState(String(app.tenureMonths));
  const [validUntil, setValidUntil] = useState('');
  const [reference, setReference] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    const add = (key: string, message: string | null) => { if (message) found[key] = message; };
    add('amount', checkNumber(amount, { positive: true, max: 1_000_000_000 }));
    add('rate', checkNumber(rate, { min: 0.1, max: 30 }));
    add('tenureMonths', checkNumber(tenure, { min: 12, integer: true, max: 480 }));
    if (!validUntil) found.validUntil = 'Choose a date.';
    else if (validUntil < earliest()) found.validUntil = 'Choose a future date.';
    if (reference.trim().length < 3) found.reference = 'Enter your reference (3 characters or more).';
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(form.current);
    run(
      async () => {
        const res = await api.issuePreApproval(app.id, {
          amount: num(amount), rate: num(rate), tenureMonths: num(tenure), validUntil, reference: reference.trim(),
        });
        onIssued(res.application);
      },
      (err) => { setErrors(fieldErrors(err)); return errorMessage(err); },
    );
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="apply" aria-label={`Pre-approval for ${app.applicantName}`}>
      <p className="hint">This is your institution’s own commitment and is shown to the applicant under your name.</p>
      <div className="grid-2">
        <RupeeField label="Amount" value={amount} onChange={setAmount} error={errors.amount} />
        <NumberField label="Rate" suffix="% a year" decimal value={rate} onChange={setRate} error={errors.rate} />
        <NumberField label="Tenure" suffix="months" value={tenure} onChange={setTenure} error={errors.tenureMonths} />
        <TextField label="Valid until" type="date" min={earliest()} value={validUntil} onChange={setValidUntil} error={errors.validUntil} />
        <TextField label="Reference" maxLength={60} value={reference} onChange={setReference} error={errors.reference} />
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="row">
        <Button type="submit" variant="primary" busy={busy}>Issue pre-approval</Button>
        <Button onClick={onCancel} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}
