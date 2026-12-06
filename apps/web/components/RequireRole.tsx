'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { homeFor, useAuth } from '@/lib/auth';
import type { Role, User } from '@/lib/types';
import { LoadError, Loading } from './ui';

const ROLE_NAME: Record<Role, string> = { user: 'borrower', partner: 'lender partner', admin: 'administrator' };

/** A courtesy gate for the screen only; the API enforces access. */
export function RequireRole({ role, children }: { role: Role; children: (user: User) => ReactNode }) {
  const { user, loading, error, reload } = useAuth();
  const path = usePathname();
  if (loading) return <Loading />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!user) {
    return (
      <section className="card narrow">
        <h1>Please sign in</h1>
        <p>This page needs a {ROLE_NAME[role]} account.</p>
        <Link className="btn btn-primary" href={`/login?next=${encodeURIComponent(path)}`}>Sign in</Link>
      </section>
    );
  }
  if (user.role !== role) {
    return (
      <section className="card narrow">
        <h1>Not available for this account</h1>
        <p>This page needs a {ROLE_NAME[role]} account. You are signed in as {user.email}.</p>
        <Link className="btn btn-primary" href={homeFor(user)}>Go to your account</Link>
      </section>
    );
  }
  return <>{children(user)}</>;
}
