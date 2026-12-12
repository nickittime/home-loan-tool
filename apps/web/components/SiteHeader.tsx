'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { homeFor, useAuth } from '@/lib/auth';
import { useAction } from '@/lib/hooks';
import { LogoIcon } from './icons';

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const { busy, error, run } = useAction();
  const router = useRouter();
  const path = usePathname();
  const current = (href: string) => (path === href ? 'page' : undefined);

  return (
    <>
      <header className="site-header">
        <div className="header-bar">
          <Link href="/" className="brand"><LogoIcon /><span>SahiRate</span></Link>
          <nav aria-label="Main">
            <Link href="/check" aria-current={current('/check')}>Check</Link>
            <Link href="/offers" aria-current={current('/offers')}>Offers</Link>
            {!loading && !user && <Link href="/login" aria-current={current('/login')}>Sign in</Link>}
            {user && (
              <>
                <Link href={homeFor(user)} aria-current={current(homeFor(user))}>Account</Link>
                <button type="button" disabled={busy} onClick={() => run(async () => { await logout(); router.push('/'); })}>
                  Sign out
                </button>
              </>
            )}
          </nav>
        </div>
        {error && <p className="header-error" role="alert">Sign out failed: {error}</p>}
      </header>
    </>
  );
}
