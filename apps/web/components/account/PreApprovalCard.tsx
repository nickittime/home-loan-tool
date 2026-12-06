import { date, duration, percent, rupees } from '@/lib/format';
import type { PreApproval } from '@/lib/types';
import { Stats } from '../ui';

/** Rendered only from a preApproval object returned by the API, so the wording is the lender's own act. */
export function PreApprovalCard({ preApproval }: { preApproval: PreApproval }) {
  const expired = new Date(`${preApproval.validUntil.slice(0, 10)}T23:59:59`).getTime() < Date.now();
  return (
    <div className="preapproval">
      <h4>Pre-approved by {preApproval.lenderName}</h4>
      <Stats items={[
        ['Amount', rupees(preApproval.amount)],
        ['Rate', percent(preApproval.rate)],
        ['Tenure', duration(preApproval.tenureMonths)],
        ['Valid until', `${date(preApproval.validUntil)}${expired ? ' (this date has passed)' : ''}`],
        ['Reference', preApproval.reference],
        ['Issued by', `${preApproval.lenderName} on ${date(preApproval.issuedAt)}`],
      ]} />
      <p className="hint">Issued by the lender, subject to the lender’s own conditions. Confirm the terms with them.</p>
    </div>
  );
}
