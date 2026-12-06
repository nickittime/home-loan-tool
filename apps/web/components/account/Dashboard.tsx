'use client';

import Link from 'next/link';
import { api } from '@/lib/api';
import { useResource } from '@/lib/hooks';
import type { User } from '@/lib/types';
import { RequireRole } from '../RequireRole';
import { LoadError, Loading } from '../ui';
import { ApplicationItem } from './ApplicationItem';
import { DeleteAccount } from './DeleteAccount';
import { SavedCheckItem } from './SavedCheckItem';

export function Dashboard() {
  return <RequireRole role="user">{(user) => <Content user={user} />}</RequireRole>;
}

function Content({ user }: { user: User }) {
  const checks = useResource(api.checks);
  const applications = useResource(api.applications);

  return (
    <>
      <h1>Hello, {user.name}</h1>
      <p className="lead">{user.email}</p>
      <Link className="btn btn-primary" href="/check">Run a new check</Link>

      <section>
        <h2>Applications</h2>
        {applications.error && <LoadError message={applications.error} onRetry={applications.reload} />}
        {!applications.data && applications.loading && <Loading />}
        {applications.data?.applications.length === 0 && (
          <p>No applications yet. <Link href="/offers">See indicative offers</Link>.</p>
        )}
        {applications.data?.applications.map((app) => (
          <ApplicationItem key={app.id} app={app} onChanged={(changed) => applications.setData((d) => d && {
            applications: d.applications.map((a) => (a.id === changed.id ? changed : a)),
          })} />
        ))}
      </section>

      <section>
        <h2>Saved checks</h2>
        {checks.error && <LoadError message={checks.error} onRetry={checks.reload} />}
        {!checks.data && checks.loading && <Loading />}
        {checks.data?.checks.length === 0 && <p>No saved checks yet.</p>}
        {checks.data?.checks.map((check) => (
          <SavedCheckItem key={check.id} check={check} onDeleted={() => checks.setData((d) => d && {
            checks: d.checks.filter((c) => c.id !== check.id),
          })} />
        ))}
      </section>

      <DeleteAccount />
    </>
  );
}
