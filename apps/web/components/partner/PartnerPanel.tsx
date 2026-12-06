'use client';

import { api } from '@/lib/api';
import { useConfig } from '@/lib/config';
import { useResource } from '@/lib/hooks';
import type { User } from '@/lib/types';
import { RequireRole } from '../RequireRole';
import { Button, LoadError, Loading } from '../ui';
import { PartnerApplicationItem } from './PartnerApplicationItem';

export function PartnerPanel() {
  const { config, loading, error, reload } = useConfig();
  if (!config) {
    return error && !loading ? <LoadError message={error} onRetry={reload} /> : <Loading />;
  }
  if (!config.features.partnerPanel) {
    return (
      <section className="card narrow">
        <h1>Partner panel</h1>
        <p>The partner panel is not available.</p>
      </section>
    );
  }
  return <RequireRole role="partner">{(user) => <Applications user={user} />}</RequireRole>;
}

function Applications({ user }: { user: User }) {
  const list = useResource(api.partnerApplications);
  return (
    <>
      <h1>{user.partnerName ?? 'Partner'}: applications</h1>
      <Button busy={list.loading} onClick={list.reload}>Refresh</Button>
      {list.error && <LoadError message={list.error} onRetry={list.reload} />}
      {list.data?.applications.length === 0 && <p>No applications yet.</p>}
      {list.data?.applications.map((app) => (
        <PartnerApplicationItem key={app.id} app={app} onChanged={(changed) => list.setData((d) => d && {
          applications: d.applications.map((a) => (a.id === changed.id ? { ...a, ...changed } : a)),
        })} />
      ))}
    </>
  );
}
