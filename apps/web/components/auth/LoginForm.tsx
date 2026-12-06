'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { afterSignIn, useAuth } from '@/lib/auth';
import { focusFirstError, useAction } from '@/lib/hooks';
import { isEmail } from '@/lib/validate';
import { Alert, Button } from '../ui';
import { TextField } from '../ui/Field';
import { SignedIn } from './SignedIn';
import { VerifyStep } from './VerifyStep';

export function LoginForm() {
  const next = useSearchParams().get('next');
  const router = useRouter();
  const { user, setUser } = useAuth();
  const { busy, error, run, setError } = useAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [verifying, setVerifying] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  if (verifying) {
    return <VerifyStep email={email.trim()} password={password} next={next} onBack={() => setVerifying(false)} />;
  }
  if (user && !leaving) return <SignedIn user={user} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!isEmail(email.trim())) found.email = 'Enter a valid email address.';
    if (!password) found.password = 'Enter your password.';
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(form.current);
    setError(null);
    run(
      async () => {
        try {
          const res = await api.login(email.trim(), password);
          setLeaving(true);
          setUser(res.user);
          router.replace(afterSignIn(res.user, next));
        } catch (err) {
          if (err instanceof ApiError && err.code === 'email_not_verified') return setVerifying(true);
          throw err;
        }
      },
      (err) => (err instanceof ApiError && err.code === 'bad_credentials'
        ? 'The email or password is not correct.'
        : errorMessage(err)),
    );
  }

  return (
    <section className="card narrow">
      <h1>Sign in</h1>
      <form ref={form} onSubmit={submit} noValidate>
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email} />
        <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword}
          error={errors.password} />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" variant="primary" busy={busy}>Sign in</Button>
      </form>
      <p>New here? <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'}>Create an account</Link></p>
    </section>
  );
}
