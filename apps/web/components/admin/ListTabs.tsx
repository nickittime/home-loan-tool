'use client';

import { api } from '@/lib/api';
import { dateTime, duration, percent, PURPOSE_LABEL, rupees } from '@/lib/format';
import { statusLabel } from '@/lib/text';
import { SURVEY_TEXT } from '../check/SurveyQuestions';
import { Alert, Stats, Table } from '../ui';
import { ResourceView } from './ResourceView';

export function OverviewTab() {
  return (
    <ResourceView load={api.adminOverview}>
      {(data) => (
        <>
          <section className="card">
            <h2>Totals</h2>
            <Stats items={[
              ['Users', data.counts.users],
              ['Saved checks', data.counts.checks],
              ['Applications', data.counts.applications],
              ['Waitlist', data.counts.waitlist],
            ]} />
          </section>
          <section className="card">
            <h2>Events</h2>
            <Table caption="Event counts" head={['Event', 'Count']} rows={data.events.map((e) => [e.name, e.count])} />
          </section>
          <section className="card">
            <h2>Anonymous survey</h2>
            <p className="hint">Optional questions on the health check. Unanswered questions are not counted.</p>
            <Table caption="Survey answers" head={['Question', 'Yes', 'No']}
              rows={(data.survey ?? []).map((s) => [SURVEY_TEXT[s.question] ?? s.question, s.yes, s.no])} />
          </section>
        </>
      )}
    </ResourceView>
  );
}

export function WaitlistTab() {
  return (
    <ResourceView load={api.adminWaitlist}>
      {({ entries }) => (
        <Table caption="Waitlist" head={['Email', 'Joined', 'Consent version']}
          rows={entries.map((e) => [e.email, dateTime(e.createdAt), e.consentVersion])} />
      )}
    </ResourceView>
  );
}

export function UsersTab() {
  return (
    <ResourceView load={api.adminUsers}>
      {({ users }) => (
        <Table caption="Users" head={['Name', 'Email', 'Role', 'Verified', 'Created']}
          rows={users.map((u) => [u.name, u.email, u.role, u.verified ? 'Yes' : 'No', dateTime(u.createdAt)])} />
      )}
    </ResourceView>
  );
}

export function ApplicationsTab() {
  return (
    <ResourceView load={api.adminApplications}>
      {({ applications }) => (
        <Table caption="Applications"
          head={['Lender', 'Purpose', 'Status', 'Amount', 'Tenure', 'Estimated APR', 'Created', 'Updated']}
          rows={applications.map((a) => [
            a.lenderName, PURPOSE_LABEL[a.purpose], statusLabel(a), rupees(a.amount), duration(a.tenureMonths),
            percent(a.estimate.apr), dateTime(a.createdAt), dateTime(a.updatedAt),
          ])} />
      )}
    </ResourceView>
  );
}

export function AuditTab() {
  return (
    <ResourceView load={api.adminAudit}>
      {({ entries, chainValid }) => (
        <>
          <Alert tone={chainValid ? 'success' : 'error'}>
            {chainValid
              ? 'Audit chain intact: every entry matches its hash.'
              : 'Audit chain broken: at least one entry does not match. Investigate before relying on this log.'}
          </Alert>
          <Table caption="Audit log" head={['#', 'When', 'Actor', 'Action', 'Target', 'Hash']}
            rows={entries.map((e) => [
              e.seq, dateTime(e.at), e.actor, e.action, e.target,
              <code key={e.seq} title={e.hash}>{e.hash.slice(0, 12)}…</code>,
            ])} />
        </>
      )}
    </ResourceView>
  );
}
