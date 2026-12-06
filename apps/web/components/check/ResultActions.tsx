'use client';

import {
  ENGINE_VERSION, foreclosureRequest, repricingLetter, transferChecklist,
  type HealthInput, type HealthResult, type OfferRequest,
} from '@hl/engine';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { downloadFile } from '@/lib/download';
import { track } from '@/lib/events';
import { useAction } from '@/lib/hooks';
import { encodeShareHash } from '@/lib/share';
import { STORAGE, writeStore } from '@/lib/storage';
import { Alert, Button, Loading } from '../ui';
import { TextField } from '../ui/Field';

interface Props {
  input: HealthInput;
  result: HealthResult;
  rateVersion: string | null;
}

export function ResultActions({ input, result, rateVersion }: Props) {
  const router = useRouter();

  function seeOffers() {
    const request: OfferRequest = {
      purpose: 'balance_transfer',
      amount: input.balance,
      tenureMonths: input.monthsLeft,
      propertyValue: input.propertyValue,
      netMonthlyIncome: input.netMonthlyIncome,
      otherEmis: input.otherEmis,
      age: input.age,
      creditBand: input.creditBand,
    };
    writeStore(STORAGE.offerPrefill, request);
    router.push('/offers?purpose=balance_transfer');
  }

  function downloadSummary() {
    const summary = {
      generatedAt: new Date().toISOString(),
      note: 'Estimates only. Not an offer from any lender.',
      engineVersion: result.engineVersion ?? ENGINE_VERSION,
      rulesVersion: result.rulesVersion,
      rateVersion,
      input,
      result,
    };
    downloadFile('home-loan-summary.json', JSON.stringify(summary, null, 2), 'application/json');
    track('summary_downloaded', result);
  }

  return (
    <>
      <section className="card center">
        <h2>Next step</h2>
        <Button variant="primary" onClick={seeOffers}>See matched lender offers</Button>
        <p className="hint">Your details are passed within this browser tab only.</p>
      </section>

      <section className="card">
        <h2>Action kit</h2>
        <p className="hint">Plain text files you can edit, print or paste into an email.</p>
        <div className="row">
          <Button onClick={() => downloadFile('repricing-letter.txt', repricingLetter(input))}>Repricing letter</Button>
          <Button onClick={() => downloadFile('foreclosure-request.txt', foreclosureRequest(input))}>Foreclosure request</Button>
          <Button onClick={() => downloadFile('transfer-checklist.txt', transferChecklist(result))}>Transfer checklist</Button>
        </div>
      </section>

      <section className="card">
        <h2>Keep or share this check</h2>
        <div className="row">
          <Button onClick={downloadSummary}>Download summary (JSON)</Button>
          <ShareLink input={input} />
        </div>
        <SaveCheck input={input} />
      </section>
    </>
  );
}

function ShareLink({ input }: { input: HealthInput }) {
  const [link, setLink] = useState<{ url: string; copied: boolean } | null>(null);

  async function share() {
    const url = `${window.location.origin}/check${encodeShareHash(input)}`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      // Clipboard is unavailable on some browsers; the link is shown to copy by hand.
    }
    setLink({ url, copied });
  }

  return (
    <>
      <Button onClick={share}>Copy share link</Button>
      {link && (
        <div className="full">
          <TextField label={link.copied ? 'Link copied' : 'Copy this link'} readOnly value={link.url} onChange={() => {}}
            onFocus={(e) => e.target.select()}
            hint="Anyone with this link can see the numbers you entered. They sit after the # and are not sent to our server." />
        </div>
      )}
    </>
  );
}

function SaveCheck({ input }: { input: HealthInput }) {
  const { user, loading } = useAuth();
  const { busy, error, run } = useAction();
  const [label, setLabel] = useState('');
  const [prompt, setPrompt] = useState(false);
  const [saved, setSaved] = useState<HealthInput | null>(null);

  function save(e: FormEvent) {
    e.preventDefault();
    if (!user) return setPrompt(true);
    run(async () => {
      await api.saveCheck(input, label.trim() || undefined);
      setSaved(input);
    });
  }

  if (loading) return <Loading />;
  if (user && user.role !== 'user') return <p className="hint">Saving checks is available to borrower accounts.</p>;
  if (saved === input) {
    return <Alert tone="success">Saved. <Link href="/dashboard">View it in your account</Link>.</Alert>;
  }

  return (
    <form onSubmit={save} className="save-form">
      {user && <TextField label="Name for this check" optional value={label} onChange={setLabel} maxLength={80} />}
      <p className="hint">Saving sends the numbers you entered to our server and stores them in your account.</p>
      <Button type="submit" busy={busy}>Save to my account</Button>
      {error && <Alert tone="error">{error}</Alert>}
      {prompt && !user && (
        <Alert>
          <p>
            <Link href="/login?next=/check">Sign in</Link> or <Link href="/register?next=/check">create an account</Link> to
            save. Your entries stay in this tab while you do.
          </p>
        </Alert>
      )}
    </form>
  );
}
