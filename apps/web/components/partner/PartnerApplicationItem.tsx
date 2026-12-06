'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { CREDIT_BANDS, dateTime, duration, percent, PURPOSE_LABEL, rupees } from '@/lib/format';
import { useAction } from '@/lib/hooks';
import { statusLabel } from '@/lib/text';
import type { Application, PartnerApplication } from '@/lib/types';
import { PreApprovalCard } from '../account/PreApprovalCard';
import { Alert, Badge, Button, Stats } from '../ui';
import { ConfirmButton } from '../ui/ConfirmButton';
import { PreApprovalForm } from './PreApprovalForm';

export function PartnerApplicationItem({ app, onChanged }: {
  app: PartnerApplication;
  onChanged: (app: Application) => void;
}) {
  const { busy, error, run } = useAction();
  const [issuing, setIssuing] = useState(false);
  const open = app.status === 'submitted' || app.status === 'contacted';
  const set = (status: 'contacted' | 'declined') =>
    run(async () => onChanged((await api.partnerSetStatus(app.id, status)).application));
  const r = app.request;

  return (
    <article className="card">
      <h2>{app.applicantName}</h2>
      <p><Badge>{statusLabel(app)}</Badge> Received {dateTime(app.createdAt)}</p>
      <Stats items={[
        ['Mobile', <a key="tel" href={`tel:+91${app.phone}`}>{app.phone}</a>],
        ['City', app.city],
        ['Purpose', PURPOSE_LABEL[app.purpose]],
        ['Amount', rupees(app.amount)],
        ['Tenure', duration(app.tenureMonths)],
      ]} />
      <details>
        <summary>Details and platform estimate</summary>
        <Stats items={[
          ['Property value', rupees(r.propertyValue)],
          ['Net monthly income', rupees(r.netMonthlyIncome)],
          ['Other EMIs', rupees(r.otherEmis)],
          ['Age', r.age],
          ['Credit score', CREDIT_BANDS.find((b) => b.value === r.creditBand)?.label ?? r.creditBand],
          ['Estimated rate', percent(app.estimate.rate)],
          ['Estimated APR', percent(app.estimate.apr)],
          ['Estimated monthly repayment', rupees(app.estimate.emi)],
          ['Estimated fees', rupees(app.estimate.fees)],
        ]} />
      </details>
      {app.status === 'pre_approved' && app.preApproval && <PreApprovalCard preApproval={app.preApproval} />}
      {open && !issuing && (
        <div className="row">
          <Button variant="primary" onClick={() => setIssuing(true)}>Issue pre-approval</Button>
          {app.status === 'submitted' && <Button busy={busy} onClick={() => set('contacted')}>Mark contacted</Button>}
          <ConfirmButton label="Decline" busy={busy} confirmLabel="Yes, decline" question="Decline this application?"
            onConfirm={() => set('declined')} />
        </div>
      )}
      {open && issuing && (
        <PreApprovalForm app={app} onCancel={() => setIssuing(false)}
          onIssued={(changed) => { setIssuing(false); onChanged(changed); }} />
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </article>
  );
}
