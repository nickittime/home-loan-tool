'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { api, fieldErrors } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { focusFirstError, useAction } from '@/lib/hooks';
import { isEmail } from '@/lib/validate';
import { Alert, Button } from '../ui';
import { TextField } from '../ui/Field';
import { SignedIn } from './SignedIn';
import { VerifyStep } from './VerifyStep';

export function RegisterForm() {
  const next = useSearchParams().get('next');
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [verifying, setVerifying] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  if (verifying) {
    return <VerifyStep email={email.trim()} password={password} next={next} onBack={() => setVerifying(false)} />;
  }
  if (user) return <SignedIn user={user} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = 'Enter your name.';
    if (!isEmail(email.trim())) found.email = 'Enter a valid email address.';
    if (password.length < 10) found.password = 'Use at least 10 characters.';
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(form.current);
    run(async () => {
      try {
        await api.register({ name: name.trim(), email: email.trim(), password });
        setVerifying(true);
      } catch (err) {
        setErrors(fieldErrors(err));
        throw err;
      }
    });
  }

  return (
    <section className="card narrow">
      <h1>Create an account</h1>
      <p>An account lets you save checks and apply to lenders.</p>
      <form ref={form} onSubmit={submit} noValidate>
        <TextField label="Name" autoComplete="name" maxLength={100} value={name} onChange={setName} error={errors.name} />
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email} />
        <TextField label="Password" type="password" autoComplete="new-password" maxLength={72} hint="At least 10 characters." value={password}
          onChange={setPassword} error={errors.password} />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" variant="primary" busy={busy}>Create account</Button>
      </form>
      <p>
        Already registered? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}>Sign in</Link>. If you
        have not verified your email yet, signing in takes you to the code step.
      </p>
    </section>
  );
}
