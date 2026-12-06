import type { HealthInput, HealthResult } from './types.js';

const rupees = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-IN')}`;

export function repricingLetter(i: HealthInput): string {
  return [
    'To: The Branch Manager / Home Loan Servicing Team', '',
    'Subject: Request to review the interest rate on my home loan', '',
    'Loan account number: ______________', '',
    `My outstanding balance is about ${rupees(i.balance)} at ${i.currentRate}% with about ${i.monthsLeft} months left.`,
    `I have seen rates of about ${i.targetRate}% elsewhere. Please tell me:`,
    '1. The benchmark and spread now applied to my loan.',
    '2. The rate you can offer me today, and any conversion fee.',
    '3. The remaining tenure on your records.', '',
    'Please reply in writing.', '', 'Name: ______________', 'Date: ______________',
  ].join('\n');
}

export function foreclosureRequest(i: HealthInput): string {
  return [
    'To: The Branch Manager / Home Loan Servicing Team', '',
    'Subject: Request for foreclosure statement and list of property documents', '',
    'Loan account number: ______________', '',
    `Please issue a foreclosure statement for my home loan (outstanding about ${rupees(i.balance)}), showing`,
    'principal, interest to date, every charge and the date up to which the figure is valid.',
    'Please also list the original property documents you hold and the steps to release them and any charge.', '',
    'Name: ______________', 'Date: ______________',
  ].join('\n');
}

export function transferChecklist(r: HealthResult): string {
  return [
    'Balance transfer checklist', '',
    '[ ] Ask the current lender to reprice first, in writing',
    '[ ] Get the foreclosure statement and list of original documents',
    '[ ] Get a written sanction from the new lender with rate, spread, fees and APR',
    '[ ] Compare the Key Facts Statement with this estimate',
    `[ ] Confirm every cost not included in this estimate: ${r.excludedCosts.join(', ') || 'none listed'}`,
    '[ ] Confirm who collects the documents from the old lender and by when',
    '[ ] After closure: collect documents, no-dues certificate and removal of the charge',
  ].join('\n');
}
