'use client';

import { useState } from 'react';
import { RequireRole } from '../RequireRole';
import { ApplicationsTab, AuditTab, OverviewTab, UsersTab, WaitlistTab } from './ListTabs';
import { ProductsTab } from './ProductsTab';
import { RulesTab } from './RulesTab';

const TABS = [
  { id: 'overview', label: 'Overview', View: OverviewTab },
  { id: 'products', label: 'Lender products', View: ProductsTab },
  { id: 'rules', label: 'Rules', View: RulesTab },
  { id: 'waitlist', label: 'Waitlist', View: WaitlistTab },
  { id: 'users', label: 'Users', View: UsersTab },
  { id: 'applications', label: 'Applications', View: ApplicationsTab },
  { id: 'audit', label: 'Audit log', View: AuditTab },
] as const;

export function AdminPanel() {
  return <RequireRole role="admin">{() => <Tabs />}</RequireRole>;
}

function Tabs() {
  const [active, setActive] = useState<(typeof TABS)[number]['id']>('overview');
  const { View, label } = TABS.find((t) => t.id === active)!;
  return (
    <>
      <h1>Admin</h1>
      <nav className="tabs" aria-label="Admin sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={t.id === active ? 'page' : undefined} onClick={() => setActive(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      <section aria-label={label}>
        <View />
      </section>
    </>
  );
}
