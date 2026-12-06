'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAction } from '@/lib/hooks';
import { clearPrivateStorage } from '@/lib/storage';
import { Alert, Button } from '../ui';
import { CheckboxField } from '../ui/Field';

export function DeleteAccount() {
  const router = useRouter();
  const { setUser } = useAuth();
  const { busy, error, run } = useAction();
  const [open, setOpen] = useState(false);
  const [understood, setUnderstood] = useState(false);

  return (
    <section className="card">
      <h2>Delete my account</h2>
      <p>This removes your account and its data, including saved checks and applications. It cannot be undone.</p>
      {!open ? (
        <Button onClick={() => setOpen(true)}>Delete my account…</Button>
      ) : (
        <div className="confirm">
          <CheckboxField label="I understand this cannot be undone." checked={understood} onChange={setUnderstood} />
          <div className="row">
            <Button variant="danger" busy={busy} disabled={!understood} onClick={() => run(async () => {
              await api.deleteAccount();
              clearPrivateStorage();
              router.replace('/');
              setUser(null);
            })}>Permanently delete</Button>
            <Button disabled={busy} onClick={() => { setOpen(false); setUnderstood(false); }}>Cancel</Button>
          </div>
        </div>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </section>
  );
}
