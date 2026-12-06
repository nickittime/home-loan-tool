'use client';

import { api } from '@/lib/api';
import { duration, percent, PURPOSE_LABEL, rupees } from '@/lib/format';
import { useAction } from '@/lib/hooks';
import type { Application } from '@/lib/types';
import { Alert, Stats } from '../ui';
import { ConfirmButton } from '../ui/ConfirmButton';
import { PreApprovalCard } from './PreApprovalCard';
import { StatusTimeline } from './StatusTimeline';

export function ApplicationItem({ app, onChanged }: { app: Application; onChanged: (app: Application) => void }) {
  const { busy, error, run } = useAction();
  return (
    <article className="card">
      <h3>{app.lenderName}</h3>
      <p>{PURPOSE_LABEL[app.purpose]} · {rupees(app.amount)} · {duration(app.tenureMonths)}</p>
      <StatusTimeline app={app} />
      {app.status === 'pre_approved' && app.preApproval && <PreApprovalCard preApproval={app.preApproval} />}
      <details>
        <summary>Our estimate when you applied</summary>
        <Stats items={[
          ['Interest rate', percent(app.estimate.rate)],
          ['APR', percent(app.estimate.apr)],
          ['Monthly repayment', rupees(app.estimate.emi)],
          ['Fees', rupees(app.estimate.fees)],
        ]} />
      </details>
      {app.status !== 'withdrawn' && (
        <ConfirmButton label="Withdraw consent" busy={busy} confirmLabel="Yes, withdraw"
          question={`Withdraw your consent for ${app.lenderName}? The application will be closed.`}
          onConfirm={() => run(async () => onChanged((await api.withdraw(app.id)).application))} />
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </article>
  );
}
