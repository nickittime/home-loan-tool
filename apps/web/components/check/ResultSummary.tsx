import type { CheckStatus, HealthInput, HealthResult } from '@hl/engine';
import { duration, percent, rupees } from '@/lib/format';
import { breakEvenText, reasonText, stateText } from '@/lib/text';
import { Alert, Badge, Table } from '../ui';
import { PathCards } from './PathCards';

const STATUS: Record<CheckStatus, { label: string; tone: 'good' | 'warn' | 'bad' }> = {
  pass: { label: 'Looks fine', tone: 'good' },
  borderline: { label: 'Borderline', tone: 'warn' },
  fail: { label: 'Likely a problem', tone: 'bad' },
};

export function ResultSummary({ input, result }: { input: HealthInput; result: HealthResult }) {
  const text = stateText(result);
  const creep = result.tenureCreep;

  if (result.state === 'need_more_info') {
    return <Alert tone="warn">{text.headline}: {result.missing.join(', ')}.</Alert>;
  }

  return (
    <>
      <section className={`headline tone-${text.tone}`}>
        <p className="eyebrow">Your estimate</p>
        <h1 id="result-heading" tabIndex={-1}>{text.headline}</h1>
        <p>{text.body}</p>
        {result.reasons.length > 0 && (
          <ul>{result.reasons.map((r) => <li key={r}>{reasonText(r)}</li>)}</ul>
        )}
        {result.switching && (
          <p className="break-even">
            Break-even on switching: <strong>{result.excludedCosts.length ? 'Not known until every cost is entered' : breakEvenText(result.switching.breakEvenMonth)}</strong>
          </p>
        )}
      </section>

      {creep?.warning && (
        <Alert tone="warn">
          <strong>Tenure creep warning.</strong>{' '}
          {creep.derivedMonths === null
            ? `At an EMI of ${rupees(input.currentEmi ?? 0)}, the payment does not cover the interest, so the loan would not be repaid.`
            : `At an EMI of ${rupees(input.currentEmi ?? 0)}, the loan would take ${duration(creep.derivedMonths)}, not the ${duration(input.monthsLeft)} you entered.`}{' '}
          Ask your lender for the current tenure in writing.
        </Alert>
      )}

      {result.excludedCosts.length > 0 && (
        <Alert tone="warn">
          <strong>Not included in these numbers:</strong> {result.excludedCosts.join(', ')}. The real saving is likely to be
          lower once these are known.
        </Alert>
      )}

      <h2>Your four paths</h2>
      <PathCards input={input} result={result} />

      <section className="card">
        <h2>If the other lender’s rate is different</h2>
        <Table caption="Net saving from switching if the rate moves by one point"
          head={['New rate', 'Net saving from switching']}
          rows={result.rateShift.map((s) => [
            `${percent(Math.max(0, input.targetRate + s.shift))} (${s.shift > 0 ? '+' : '−'}${Math.abs(s.shift)} point)`,
            s.netSaving >= 0 ? rupees(s.netSaving) : `Costs ${rupees(-s.netSaving)} more`,
          ])} />
      </section>

      <section className="card">
        <h2>Eligibility self-check</h2>
        <p className="hint">Based on common rules of thumb. Each lender applies its own policy.</p>
        <Table caption="Eligibility self-check" head={['Check', 'Result', 'Detail']}
          rows={result.eligibility.map((c) => [
            c.label, <Badge key={c.id} tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>, c.detail,
          ])} />
      </section>
    </>
  );
}
