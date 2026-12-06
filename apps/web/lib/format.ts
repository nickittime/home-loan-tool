import type { CreditBand, LoanPurpose } from '@hl/engine';

export const rupees = (n: number) => `${n <= -0.5 ? '−' : ''}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
export const percent = (n: number) => `${Number(n.toFixed(2))}%`;

export function duration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [y ? `${y} yr` : '', m ? `${m} mo` : ''].filter(Boolean);
  return months >= 12 ? `${months} months (${parts.join(' ')})` : `${months} month${months === 1 ? '' : 's'}`;
}

export function date(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function dateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export const CREDIT_BANDS: { value: CreditBand; label: string }[] = [
  { value: '750+', label: '750 or higher' },
  { value: '700-749', label: '700 to 749' },
  { value: 'below-700', label: 'Below 700' },
];

export const PURPOSE_LABEL: Record<LoanPurpose, string> = {
  balance_transfer: 'Balance transfer',
  new_purchase: 'New home purchase',
};
