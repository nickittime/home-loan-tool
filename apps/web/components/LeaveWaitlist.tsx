'use client';

import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/hooks';
import { isEmail } from '@/lib/validate';
import { Alert, Button } from './ui';
import { TextField } from './ui/Field';

export function LeaveWaitlist() {
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [done, setDone] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!isEmail(email.trim())) return setFieldError('Enter a valid email address.');
    setFieldError(undefined);
    run(async () => {
      await api.leaveWaitlist(email.trim());
      setDone(true);
    });
  }

  if (done) return <Alert tone="success">If that address was on the waitlist, it has been removed.</Alert>;
  return (
    <form onSubmit={submit} noValidate>
      <TextField label="Email to remove" type="email" autoComplete="email" value={email} onChange={setEmail} error={fieldError} />
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" busy={busy}>Remove from waitlist</Button>
    </form>
  );
}
