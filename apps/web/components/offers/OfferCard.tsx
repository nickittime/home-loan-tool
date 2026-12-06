import type { IndicativeOffer } from '@hl/engine';
import type { ReactNode } from 'react';
import { date, duration, percent, rupees } from '@/lib/format';
import { Stats } from '../ui';

export function OfferCard({ offer, rank, children }: { offer: IndicativeOffer; rank: number; children?: ReactNode }) {
  const headingId = `offer-${offer.productId}`;
  return (
    <article className="card offer" aria-labelledby={headingId}>
      <header>
        <p className="eyebrow">Indicative offer #{rank}</p>
        <h3 id={headingId}>{offer.lenderName}</h3>
        <p className="apr"><strong>{percent(offer.apr)}</strong> APR</p>
      </header>
      <Stats items={[
        ['Loan amount', rupees(offer.amount)],
        ['Tenure', duration(offer.tenureMonths)],
        ['Interest rate', percent(offer.rate)],
        ['Monthly repayment', rupees(offer.emi)],
        ['Fees (incl. GST)', rupees(offer.fees)],
        ['Total payable', rupees(offer.totalPayable)],
        ['Penal charges', offer.penalCharges],
      ]} />
      <p className="hint">Source: {offer.sourceLabel}. Captured {date(offer.capturedAt)}.</p>
      {children}
    </article>
  );
}
