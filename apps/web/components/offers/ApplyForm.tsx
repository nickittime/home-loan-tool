'use client';

import type { IndicativeOffer, OfferRequest } from '@hl/engine';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage, fieldErrors } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useConfig } from '@/lib/config';
import { focusFirstError, useAction } from '@/lib/hooks';
import { isIndianMobile } from '@/lib/validate';
import { Alert, Button, Loading } from '../ui';
import { CheckboxField, TextField } from '../ui/Field';

function applyError(e: unknown): string {
  if (e instanceof ApiError && e.code === 'already_applied') return 'You have already applied to this lender product. See your account for its status.';
  if (e instanceof ApiError && e.code === 'not_eligible') return 'These details no longer match this product. Check them and search again.';
  return errorMessage(e);
}

export function ApplyForm({ offer, request, consentTemplate, onCancel }: {
  offer: IndicativeOffer;
  request: OfferRequest;
  consentTemplate: string;
  onCancel: () => void;
}) {
  const { user, loading } = useAuth();
  const { config } = useConfig();
  const { busy, error, run } = useAction();
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const next = encodeURIComponent(`/offers?purpose=${request.purpose}`);

  if (loading) return <Loading />;
  if (!user) {
    return (
      <div className="apply">
        <Alert>
          <p>
            <Link href={`/login?next=${next}`}>Sign in</Link> or <Link href={`/register?next=${next}`}>create an account</Link>{' '}
            to apply. Your details stay in this tab while you do.
          </p>
        </Alert>
        <Button variant="link" onClick={onCancel}>Close</Button>
      </div>
    );
  }
  if (user.role !== 'user') {
    return (
      <div className="apply">
        <Alert>Applying is available to borrower accounts.</Alert>
        <Button variant="link" onClick={onCancel}>Close</Button>
      </div>
    );
  }
  if (done) {
    return (
      <Alert tone="success">
        Your application was sent to {offer.lenderName}. <Link href="/dashboard">Track it in your account</Link>.
      </Alert>
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!isIndianMobile(phone)) found.phone = 'Enter a 10-digit Indian mobile number.';
    if (city.trim().length < 2) found.city = 'Enter your city.';
    if (!consent) found.consent = 'Tick the box to share your details with this lender.';
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(form.current);
    run(async () => {
      try {
        await api.apply({ productId: offer.productId, request, phone, city: city.trim(), consent: true });
        setDone(true);
      } catch (err) {
        setErrors(fieldErrors(err));
        throw err;
      }
    }, applyError);
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="apply" aria-label={`Apply to ${offer.lenderName}`}>
      <TextField label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} autoFocus
        value={phone} onChange={(v) => setPhone(v.replace(/\D/g, ''))} error={errors.phone} />
      <TextField label="City" autoComplete="address-level2" maxLength={60} value={city} onChange={setCity} error={errors.city} />
      <CheckboxField label={consentTemplate.split('{lender}').join(offer.lenderName)} checked={consent} onChange={setConsent}
        error={errors.consent} />
      {config?.demoData && (
        <Alert>
          <strong>Demo:</strong> this is a demonstration. The lenders and rates here are invented, and your application is
          not sent to a real lender.
        </Alert>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      <div className="row">
        <Button type="submit" variant="primary" busy={busy}>Send application</Button>
        <Button onClick={onCancel} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}
