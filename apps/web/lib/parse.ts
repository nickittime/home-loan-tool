/** Returns NaN for blank or non-numeric text, so a blank is never read as zero. */
export function num(text: string): number {
  const clean = text.replace(/[,\s]/g, '');
  return clean === '' ? Number.NaN : Number(clean);
}

export interface NumberRule {
  min?: number;
  max?: number;
  integer?: boolean;
  positive?: boolean;
}

/** Returns an error message, or null when the text is a valid number for the rule. */
export function checkNumber(text: string, { min = 0, max, integer, positive }: NumberRule = {}): string | null {
  if (text.trim() === '') return 'This is required.';
  const n = num(text);
  if (!Number.isFinite(n)) return 'Enter a number.';
  if (positive && n <= 0) return 'Enter a number above 0.';
  if (n < min) return `Must be at least ${min.toLocaleString('en-IN')}.`;
  if (max !== undefined && n > max) return `Must be at most ${max.toLocaleString('en-IN')}.`;
  if (integer && !Number.isInteger(n)) return 'Enter a whole number.';
  return null;
}
