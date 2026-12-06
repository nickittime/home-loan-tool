'use client';

import { matchOffers, type LoanPurpose, type OfferRequest } from '@hl/engine';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useConfig } from '@/lib/config';
import { track } from '@/lib/events';
import { PURPOSE_LABEL, rupees } from '@/lib/format';
import { emptyOfferForm, offerFormFrom, parseOfferForm, type OfferForm } from '@/lib/offerForm';
import { readStore, STORAGE, writeStore } from '@/lib/storage';
import { Alert, Button, LoadError, Loading } from '../ui';
import { ApplyForm } from './ApplyForm';
import { OfferCard } from './OfferCard';
import { OfferFormView } from './OfferFormView';

export function OffersClient() {
  const params = useSearchParams();
  const purpose: LoanPurpose = params.get('purpose') === 'new_purchase' ? 'new_purchase' : 'balance_transfer';
  return <Marketplace key={purpose} purpose={purpose} />;
}

/** Values handed over from the health check or an earlier search in this tab. */
function prefilled(purpose: LoanPurpose): { form: OfferForm; request: OfferRequest | null; errors: Record<string, string> } {
  const stored = readStore<OfferRequest>(STORAGE.offerPrefill);
  if (!stored) return { form: emptyOfferForm(purpose), request: null, errors: {} };
  const form = offerFormFrom(stored);
  const sameJourney = stored.purpose === purpose;
  if (!sameJourney) {
    // Loan figures belong to the other journey; carry over only the personal details.
    form.purpose = purpose;
    form.fields.amount = form.fields.tenureMonths = form.fields.propertyValue = '';
  }
  const parsed = parseOfferForm(form);
  return { form, request: parsed.request, errors: sameJourney ? parsed.errors : {} };
}

function Marketplace({ purpose }: { purpose: LoanPurpose }) {
  const { config, loading, error, reload } = useConfig();
  const [form, setForm] = useState<OfferForm>(() => emptyOfferForm(purpose));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [request, setRequest] = useState<OfferRequest | null>(null);
  const [applyingTo, setApplyingTo] = useState<string | null>(null);
  const viewed = useRef(false);

  useEffect(() => {
    const start = prefilled(purpose);
    setForm(start.form);
    setRequest(start.request);
    setErrors(start.errors);
  }, [purpose]);

  const match = useMemo(
    () => (request && config ? matchOffers(request, config.products, config.rules) : null),
    [request, config],
  );

  useEffect(() => {
    if (match && !viewed.current) {
      viewed.current = true;
      track('offers_viewed');
    }
  }, [match]);

  function change(next: OfferForm) {
    setForm(next);
    // Results must never describe values that are no longer on screen.
    setRequest(null);
    setApplyingTo(null);
  }

  function submit(): boolean {
    const parsed = parseOfferForm(form);
    setErrors(parsed.errors);
    if (!parsed.request) return false;
    setRequest(parsed.request);
    writeStore(STORAGE.offerPrefill, parsed.request);
    requestAnimationFrame(() => document.getElementById('offers-heading')?.focus());
    return true;
  }

  return (
    <>
      <h1>{form.purpose === 'new_purchase' ? 'Find a loan for a new home' : 'Transfer my loan'}</h1>
      <p className="lead">
        An instant indicative eligibility check, run in your browser. Nothing is sent to a lender unless you apply.
      </p>
      <OfferFormView form={form} errors={errors} onChange={change} onSubmit={submit} />

      {!config && loading && <Loading label="Loading lender products…" />}
      {!config && !loading && error && <LoadError message={`Lender products could not be loaded. ${error}`} onRetry={reload} />}

      {match && request && config && (
        <section aria-labelledby="offers-heading">
          <h2 id="offers-heading" tabIndex={-1}>
            {match.offers.length} indicative {match.offers.length === 1 ? 'offer' : 'offers'}: {PURPOSE_LABEL[request.purpose].toLowerCase()}
          </h2>
          <p>
            Ranked by APR (annual cost including fees), lowest first. These are estimates; each lender decides its own terms.
          </p>

          {request.purpose === 'new_purchase' && (
            <div className="card affordable">
              <p className="eyebrow">Estimated maximum affordable loan</p>
              <p className="big">{match.maxAffordableLoan > 0 ? rupees(match.maxAffordableLoan) : 'None on these details'}</p>
              <p className="hint">The highest across the lender products above, based on income, other EMIs, tenure and property value.</p>
            </div>
          )}

          {match.offers.length === 0 && <Alert tone="warn">No lender product matches these details. The reasons are listed below.</Alert>}

          <div className="offer-list">
            {match.offers.map((offer, i) => (
              <OfferCard key={offer.productId} offer={offer} rank={i + 1}>
                {config.features.applications && (applyingTo === offer.productId ? (
                  <ApplyForm offer={offer} request={request} consentTemplate={config.consent.application}
                    onCancel={() => setApplyingTo(null)} />
                ) : (
                  <Button onClick={() => setApplyingTo(offer.productId)}>
                    Apply<span className="sr-only"> to {offer.lenderName}</span>
                  </Button>
                ))}
              </OfferCard>
            ))}
          </div>

          {match.unmatched.length > 0 && (
            <section className="card">
              <h2>Lenders that did not match</h2>
              <ul className="unmatched">
                {match.unmatched.map((u, i) => (
                  <li key={i}>
                    <strong>{u.lenderName}</strong>
                    <ul>{u.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </section>
      )}
    </>
  );
}
