'use client';

import Link from 'next/link';
import { homeFor, useAuth } from '@/lib/auth';
import { useAction } from '@/lib/hooks';
import type { User } from '@/lib/types';
import { Alert, Button } from '../ui';

export function SignedIn({ user }: { user: User }) {
  const { logout } = useAuth();
  const { busy, error, run } = useAction();
  return (
    <section className="card narrow">
      <h1>You are signed in</h1>
      <p>{user.email}{user.partnerName ? ` (${user.partnerName})` : ''}</p>
      <Link className="btn btn-primary" href={homeFor(user)}>Go to your account</Link>
      <Button variant="link" busy={busy} onClick={() => run(logout)}>Sign in with another account</Button>
      {error && <Alert tone="error">{error}</Alert>}
    </section>
  );
}
