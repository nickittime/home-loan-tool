'use client';

import { useState } from 'react';
import { Button } from '.';

/** Two-step confirmation inside the page, in place of a browser dialog. */
export function ConfirmButton({ label, question, confirmLabel, onConfirm, busy }:
  { label: string; question: string; confirmLabel: string; onConfirm: () => void; busy?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button variant="link" onClick={() => setAsking(true)}>{label}</Button>;
  return (
    <div className="confirm" role="group" aria-label={question}>
      <p>{question}</p>
      <div className="row">
        <Button variant="danger" busy={busy} onClick={onConfirm}>{confirmLabel}</Button>
        <Button onClick={() => setAsking(false)} disabled={busy} autoFocus>Cancel</Button>
      </div>
    </div>
  );
}
