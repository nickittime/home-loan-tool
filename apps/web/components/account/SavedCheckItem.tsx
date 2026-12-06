'use client';

import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { date, duration, percent, rupees } from '@/lib/format';
import { formFromInput } from '@/lib/healthForm';
import { useAction } from '@/lib/hooks';
import { STORAGE, writeStore } from '@/lib/storage';
import { breakEvenText, reasonText, stateHeadline } from '@/lib/text';
import type { SavedCheck } from '@/lib/types';
import type { CheckDraft } from '../check/CheckClient';
import { Alert, Button, Stats } from '../ui';
import { ConfirmButton } from '../ui/ConfirmButton';

export function SavedCheckItem({ check, onDeleted }: { check: SavedCheck; onDeleted: () => void }) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  const { input, result } = check;

  function open() {
    writeStore(STORAGE.checkDraft, { form: formFromInput(input), showResults: true } satisfies CheckDraft);
    router.push('/check');
  }

  return (
    <article className="card">
      <h3>{check.label || 'Saved check'}</h3>
      <p>{date(check.createdAt)} · {stateHeadline(result)}</p>
      <details>
        <summary>View summary</summary>
        <Stats items={[
          ['Balance', rupees(input.balance)],
          ['Current rate', percent(input.currentRate)],
          ['Compared with', percent(input.targetRate)],
          ['Time left', duration(input.monthsLeft)],
          ['Calculated monthly repayment', rupees(result.currentEmi)],
          ['Estimated net saving from switching', result.switching ? rupees(result.switching.netSaving) : 'Not calculated'],
          ['Break-even', result.switching ? breakEvenText(result.switching.breakEvenMonth) : 'Not calculated'],
          ['Costs not included', result.excludedCosts.join(', ') || 'None'],
          ['Rates version', check.rateVersion],
          ['Rules version', result.rulesVersion],
        ]} />
        {result.reasons.length > 0 && <ul>{result.reasons.map((r) => <li key={r}>{reasonText(r)}</li>)}</ul>}
        <Button onClick={open}>Open in health check</Button>
      </details>
      <ConfirmButton label="Delete" busy={busy} confirmLabel="Yes, delete" question="Delete this saved check?"
        onConfirm={() => run(async () => { await api.deleteCheck(check.id); onDeleted(); })} />
      {error && <Alert tone="error">{error}</Alert>}
    </article>
  );
}
