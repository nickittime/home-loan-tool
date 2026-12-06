import { dateTime } from '@/lib/format';
import { statusLabel } from '@/lib/text';
import type { Application } from '@/lib/types';

export function StatusTimeline({ app }: { app: Application }) {
  const { status } = app;
  const ended = status === 'declined' || status === 'withdrawn';
  const steps: { label: string; state: 'done' | 'current' | 'todo' }[] = [
    { label: 'Submitted', state: status === 'submitted' ? 'current' : 'done' },
  ];
  if (ended) {
    steps.push({ label: statusLabel(app), state: 'current' });
  } else if (status === 'pre_approved') {
    // No status history is kept, so do not claim the lender made contact first.
    steps.push({ label: statusLabel(app), state: 'current' });
  } else {
    steps.push({ label: 'Lender contacted you', state: status === 'contacted' ? 'current' : 'todo' });
    steps.push({ label: 'Lender decision', state: 'todo' });
  }
  return (
    <>
      <ol className="timeline" aria-label="Application status">
        {steps.map((s) => (
          <li key={s.label} className={s.state} aria-current={s.state === 'current' ? 'step' : undefined}>
            {s.label}
            <span className="sr-only">{s.state === 'done' ? ' (done)' : s.state === 'todo' ? ' (not yet)' : ' (current)'}</span>
          </li>
        ))}
      </ol>
      <p className="hint">Submitted {dateTime(app.createdAt)}. Last updated {dateTime(app.updatedAt)}.</p>
    </>
  );
}
