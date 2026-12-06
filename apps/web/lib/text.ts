import type { HealthResult, ResultState } from '@hl/engine';
import type { Application } from './types';

export const STATE_TEXT: Record<ResultState, { headline: string; body: string; tone: 'good' | 'warn' | 'neutral' }> = {
  need_more_info: { headline: 'We need a little more information', body: 'Fill in the missing details to get an estimate.', tone: 'neutral' },
  ask_lender_first: { headline: 'Ask your current lender to reprice first', body: 'A lower rate from your own lender could get you much of the benefit with less effort.', tone: 'good' },
  switch_unlikely: { headline: 'A transfer looks unlikely right now', body: 'One or more checks that lenders commonly apply would probably not pass.', tone: 'warn' },
  stay: { headline: 'Staying looks like the sensible choice', body: 'On these numbers, switching does not pay for its own cost well enough.', tone: 'neutral' },
  marginal: { headline: 'Switching is a close call', body: 'There may be a saving, but it is small or slow to arrive.', tone: 'warn' },
  switch_worth_exploring: { headline: 'Switching looks worth exploring', body: 'On these numbers, the estimated saving covers the cost of moving. Confirm it with written figures from a lender.', tone: 'good' },
};

const COSTS_UNKNOWN = {
  headline: 'Find the missing costs before deciding',
  body: 'The saving shown leaves out costs you do not know yet. Ask the new lender and your current lender for them in writing.',
  tone: 'warn' as const,
};

export const stateText = (result: Pick<HealthResult, 'state' | 'reasons'>) =>
  result.reasons?.includes('costs_unknown') ? COSTS_UNKNOWN : STATE_TEXT[result.state];

const REASONS: Record<string, string> = {
  costs_unknown: 'Some switching costs are not known.',
  repricing_still_saves: 'Repricing with your current lender would still save something.',
  missing_inputs: 'Some required details are missing.',
  repricing_saves_most_of_switching: 'Repricing could deliver most of what a transfer would save.',
  repricing_saves_and_switch_not_viable: 'Repricing saves money, while a transfer does not work on these numbers.',
  fail_emis_paid: 'Too few EMIs have been paid so far.',
  fail_missed_payments: 'There are missed payments in the last 12 months.',
  fail_loan_to_value: 'The loan is large compared with the property value.',
  fail_income_share: 'EMIs would take too large a share of your income.',
  fail_age_at_end: 'You would be older than lenders usually allow when the loan ends.',
  fail_credit_score: 'The credit score band is below what is usually needed.',
  no_net_saving: 'The estimated costs are as large as the saving, or larger.',
  break_even_too_long: 'It would take too long to recover the cost of switching.',
  slow_break_even: 'It would take a while to recover the cost of switching.',
  small_saving: 'The estimated net saving is small.',
  borderline_emis_paid: 'Number of EMIs paid is borderline.',
  borderline_missed_payments: 'A recent missed payment may be questioned.',
  borderline_loan_to_value: 'Loan to property value is borderline.',
  borderline_income_share: 'EMIs take a fairly high share of your income.',
  borderline_age_at_end: 'Your age when the loan ends is borderline.',
  borderline_credit_score: 'Your credit score band is borderline.',
};

export const reasonText = (code: string) => REASONS[code] ?? code.replace(/_/g, ' ');

export function breakEvenText(month: number | null): string {
  if (month === null) return 'Not within the loan term';
  if (month === 0) return 'Immediately';
  return `Month ${month}`;
}

export function stateHeadline(result: HealthResult): string {
  return stateText(result)?.headline ?? 'Estimate';
}

/** A lender's pre-approval is named only when the API returned the preApproval object itself. */
export function statusLabel(app: Pick<Application, 'status' | 'preApproval' | 'lenderName'>): string {
  switch (app.status) {
    case 'submitted': return 'Submitted';
    case 'contacted': return 'Lender contacted you';
    case 'pre_approved': return app.preApproval ? `Pre-approved by ${app.preApproval.lenderName}` : 'Lender responded';
    case 'declined': return 'Declined by lender';
    case 'withdrawn': return 'Consent withdrawn';
  }
}
