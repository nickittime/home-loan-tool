export function emi(principal: number, annualRate: number, months: number): number {
  const r = annualRate / 1200;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

/** Largest principal a monthly instalment can service. */
export function principalFor(instalment: number, annualRate: number, months: number): number {
  if (instalment <= 0) return 0;
  const r = annualRate / 1200;
  if (r === 0) return instalment * months;
  return (instalment * (1 - Math.pow(1 + r, -months))) / r;
}

/** Walks the loan month by month. Returns null if the payment never repays it. */
export function amortise(
  principal: number,
  annualRate: number,
  payment: number,
  extraMonthly = 0,
): { months: number; totalPaid: number; totalInterest: number } | null {
  const r = annualRate / 1200;
  let balance = principal;
  let months = 0;
  let totalPaid = 0;
  const pay = payment + extraMonthly;
  if (balance > 0 && pay <= balance * r) return null;
  while (balance > 0.5 && months < 1200) {
    const due = balance * (1 + r);
    const paid = Math.min(pay, due);
    balance = due - paid;
    totalPaid += paid;
    months += 1;
  }
  if (balance > 0.5) return null;
  return { months, totalPaid, totalInterest: totalPaid - principal };
}

export function presentValue(monthly: number, annualRate: number, months: number): number {
  const r = annualRate / 1200;
  if (r === 0) return monthly * months;
  return (monthly * (1 - Math.pow(1 + r, -months))) / r;
}

/** Annualised cost of credit: the monthly IRR of (amount - fees) repaid by `months` EMIs, x 12. */
export function apr(amount: number, fees: number, instalment: number, months: number): number {
  const net = amount - fees;
  let lo = 0;
  let hi = 100;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (presentValue(instalment, mid, months) > net) lo = mid;
    else hi = mid;
  }
  return Math.round(lo * 100) / 100;
}
