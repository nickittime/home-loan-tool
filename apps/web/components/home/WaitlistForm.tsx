'use client';

import { useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { useConfig } from '@/lib/config';
import { track } from '@/lib/events';
import { focusFirstError, useAction } from '@/lib/hooks';
import { isEmail } from '@/lib/validate';
import { Alert, Button } from '../ui';
import { CheckboxField, TextField } from '../ui/Field';

export function WaitlistForm() {
  const { config, loading, error: configError } = useConfig();
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; consent?: string }>({});
  const [done, setDone] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!isEmail(email.trim())) next.email = 'Enter a valid email address.';
    if (!consent) next.consent = 'Tick the box so we may email you.';
    setErrors(next);
    if (Object.keys(next).length) return focusFirstError(form.current);
    run(async () => {
      await api.joinWaitlist(email.trim());
      track('waitlist_joined');
      setDone(true);
    });
  }

  if (done) return <Alert tone="success">You are on the waitlist.</Alert>;

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email} />
      {config ? (
        <CheckboxField label={config.consent.waitlist} checked={consent} onChange={setConsent} error={errors.consent} />
      ) : (
        <p className="hint">
          {loading ? 'Loading consent text…' : `The waitlist is unavailable right now. ${configError ?? ''}`}
        </p>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" busy={busy} disabled={!config}>Join the waitlist</Button>
    </form>
  );
}
