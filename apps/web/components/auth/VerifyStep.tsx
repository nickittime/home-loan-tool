'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { afterSignIn, useAuth } from '@/lib/auth';
import { focusFirstError, useAction } from '@/lib/hooks';
import { Alert, Button } from '../ui';
import { TextField } from '../ui/Field';

/** The email and password are held in component memory only, never in the URL or storage. */
export function VerifyStep({ email, password, next, onBack }: {
  email: string;
  password: string;
  next: string | null;
  onBack: () => void;
}) {
  const router = useRouter();
  const { setUser } = useAuth();
  const submit = useAction();
  const resend = useAction();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [resent, setResent] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function verify(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setCodeError('Enter the 6-digit code.');
      return focusFirstError(form.current);
    }
    setCodeError(undefined);
    submit.run(async () => {
      const { user } = await api.verify(email, code, password);
      setUser(user);
      router.replace(afterSignIn(user, next));
    });
  }

  return (
    <section className="card narrow">
      <h1>Verify your email</h1>
      <p>Enter the 6-digit code for <strong>{email}</strong>.</p>
      <Alert>
        Running in offline mode? No email is sent. The code is printed in the API terminal and written to{' '}
        <code>apps/api/data/outbox.log</code>.
      </Alert>
      <form ref={form} onSubmit={verify} noValidate>
        <TextField label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
          value={code} onChange={(v) => setCode(v.replace(/\D/g, ''))} error={codeError} />
        {submit.error && <Alert tone="error">{submit.error}</Alert>}
        <Button type="submit" variant="primary" busy={submit.busy}>Verify and sign in</Button>
      </form>
      <p className="hint">No code, or it is not accepted? If this email already has an account, go back and sign in.</p>
      <div className="row">
        <Button variant="link" busy={resend.busy} onClick={() => {
          setResent(false);
          resend.run(async () => {
            await api.resend(email);
            setResent(true);
          });
        }}>Resend code</Button>
        <Button variant="link" onClick={onBack}>Back</Button>
      </div>
      {resent && <Alert tone="success">A new code has been issued.</Alert>}
      {resend.error && <Alert tone="error">{resend.error}</Alert>}
    </section>
  );
}
