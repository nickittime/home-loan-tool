'use client';

import type { Rules } from '@hl/engine';
import { useRef, useState, type FormEvent } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useConfig } from '@/lib/config';
import { dateTime } from '@/lib/format';
import { focusFirstError, useAction } from '@/lib/hooks';
import { checkNumber, num, type NumberRule } from '@/lib/parse';
import { Alert, Button, Table } from '../ui';
import { TextField } from '../ui/Field';
import { ResourceView } from './ResourceView';

type NumericKey = Exclude<keyof Rules, 'version' | 'ltvSlabs'>;

const share: NumberRule = { max: 1 };

const NUMERIC: { key: NumericKey; label: string; rule?: NumberRule }[] = [
  { key: 'gstPct', label: 'GST (%)', rule: { max: 40 } },
  { key: 'maxBreakEvenMonths', label: 'Max break-even (months)', rule: { min: 1, max: 360, integer: true } },
  { key: 'marginalBreakEvenMonths', label: 'Marginal break-even (months)', rule: { min: 1, max: 360, integer: true } },
  { key: 'marginalNetSaving', label: 'Marginal net saving (₹)' },
  { key: 'repriceShareOfSwitch', label: 'Reprice share of switch (0 to 1)', rule: share },
  { key: 'repriceMinSaving', label: 'Reprice minimum saving (₹)' },
  { key: 'minEmisPaid', label: 'Minimum EMIs paid', rule: { max: 120, integer: true } },
  { key: 'foirPass', label: 'Income share: pass (0 to 1)', rule: share },
  { key: 'foirBorderline', label: 'Income share: borderline (0 to 1)', rule: share },
  { key: 'agePass', label: 'Age at end: pass', rule: { min: 30, max: 90, integer: true } },
  { key: 'ageBorderline', label: 'Age at end: borderline', rule: { min: 30, max: 100, integer: true } },
];

export function RulesTab() {
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      {notice && <Alert tone="success">{notice}</Alert>}
      <ResourceView load={api.adminRules}>
        {(data, reload) => (
          <>
            <RulesEditor key={data.rules.version} rules={data.rules} used={data.history.map((h) => h.version)}
              onPublished={(version) => { setNotice(`Version ${version} published.`); reload(); }} />
            <section className="card">
              <h2>History</h2>
              <Table caption="Rules history" head={['Version', 'Published']}
                rows={data.history.map((h) => [h.version, dateTime(h.createdAt)])} />
            </section>
          </>
        )}
      </ResourceView>
    </>
  );
}

function suggestVersion(used: string[]): string {
  const day = new Date().toISOString().slice(0, 10);
  let version = day;
  for (let n = 2; used.includes(version); n++) version = `${day}.${n}`;
  return version;
}

function RulesEditor({ rules, used, onPublished }: {
  rules: Rules;
  used: string[];
  onPublished: (version: string) => void;
}) {
  const { reload: reloadConfig } = useConfig();
  const { busy, error, run } = useAction();
  const [version, setVersion] = useState(() => suggestVersion([...used, rules.version]));
  const [numbers, setNumbers] = useState(() =>
    Object.fromEntries(NUMERIC.map(({ key }) => [key, String(rules[key])])) as Record<NumericKey, string>);
  const [slabs, setSlabs] = useState(() =>
    rules.ltvSlabs.map((s) => ({ upTo: s.upTo === null ? '' : String(s.upTo), cap: String(s.cap) })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    const next: Rules = { ...rules, version: version.trim(), ltvSlabs: [] };
    if (!next.version) found.version = 'This is required.';
    else if (next.version === rules.version || used.includes(next.version)) found.version = 'This version already exists.';
    for (const { key, rule } of NUMERIC) {
      const problem = checkNumber(numbers[key], rule);
      if (problem) found[key] = problem;
      else next[key] = num(numbers[key]);
    }
    let previous = 0;
    slabs.forEach((slab, i) => {
      const last = i === slabs.length - 1;
      if (!last) {
        const problem = checkNumber(slab.upTo, { positive: true });
        if (problem) found[`upTo${i}`] = problem;
        else if (num(slab.upTo) <= previous) found[`upTo${i}`] = 'Must be above the previous slab.';
        else previous = num(slab.upTo);
      }
      const problem = checkNumber(slab.cap, { positive: true, max: 1 });
      if (problem) found[`cap${i}`] = problem;
      next.ltvSlabs.push({ upTo: last ? null : num(slab.upTo), cap: num(slab.cap) });
    });
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(form.current);
    run(
      async () => {
        await api.adminPublishRules(next);
        reloadConfig();
        onPublished(next.version);
      },
      errorMessage,
    );
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="card">
      <h2>Publish a new version</h2>
      <p className="hint">Current version: {rules.version}. Values below start from it.</p>
      <TextField label="New version name" maxLength={40} value={version} onChange={setVersion} error={errors.version} />
      <div className="grid-3">
        {NUMERIC.map(({ key, label }) => (
          <TextField key={key} label={label} inputMode="decimal" value={numbers[key]} error={errors[key]}
            onChange={(v) => setNumbers({ ...numbers, [key]: v })} />
        ))}
      </div>
      <fieldset>
        <legend>Loan-to-value slabs</legend>
        {slabs.map((slab, i) => {
          const set = (patch: Partial<typeof slab>) => setSlabs(slabs.map((s, j) => (i === j ? { ...s, ...patch } : s)));
          return (
            <div key={i} className="grid-2">
              {i === slabs.length - 1
                ? <p className="slab-last">All larger loans</p>
                : <TextField label={`Slab ${i + 1}: loans up to (₹)`} inputMode="numeric" value={slab.upTo}
                    error={errors[`upTo${i}`]} onChange={(v) => set({ upTo: v })} />}
              <TextField label={`Slab ${i + 1}: cap (0 to 1)`} inputMode="decimal" value={slab.cap} error={errors[`cap${i}`]}
                onChange={(v) => set({ cap: v })} />
            </div>
          );
        })}
      </fieldset>
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" variant="primary" busy={busy}>Publish new rules</Button>
    </form>
  );
}
