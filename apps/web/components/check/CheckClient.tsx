'use client';

import { assessLoan, DEFAULT_RULES, type HealthInput } from '@hl/engine';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useConfig } from '@/lib/config';
import { track } from '@/lib/events';
import { emptyForm, formFromInput, parseForm, type HealthForm } from '@/lib/healthForm';
import { decodeShareHash } from '@/lib/share';
import { readStore, removeStore, STORAGE, writeStore } from '@/lib/storage';
import type { SurveyAnswers } from '@/lib/types';
import { Alert, Button, Loading } from '../ui';
import { HealthFormView } from './HealthFormView';
import { ResultActions } from './ResultActions';
import { ResultSummary } from './ResultSummary';

export interface CheckDraft {
  form: HealthForm;
  showResults: boolean;
}

export function CheckClient() {
  const { config, loading, error: configError } = useConfig();
  const [form, setForm] = useState<HealthForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [survey, setSurvey] = useState<SurveyAnswers>({});
  const [submitted, setSubmitted] = useState<HealthInput | null>(null);
  const [ready, setReady] = useState(false);
  const [badLink, setBadLink] = useState(false);
  const restored = useRef(false);
  const started = useRef(false);
  const finished = useRef(false);

  // Restore once: a share link wins over the draft kept in this tab.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const hash = window.location.hash;
    const shared = decodeShareHash(hash);
    if (shared) {
      setForm(formFromInput(shared));
      setSubmitted(shared);
      // Drop the figures from the address bar once they are loaded.
      window.history.replaceState(null, '', window.location.pathname);
    } else {
      if (hash.startsWith('#d=')) setBadLink(true);
      const draft = readStore<CheckDraft>(STORAGE.checkDraft);
      if (draft?.form?.fields && draft.form.costs) {
        setForm(draft.form);
        if (draft.showResults) setSubmitted(parseForm(draft.form).input);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeStore(STORAGE.checkDraft, { form, showResults: submitted !== null } satisfies CheckDraft);
  }, [ready, form, submitted]);

  const showingResults = submitted !== null;
  useEffect(() => {
    if (!ready) return;
    window.scrollTo({ top: 0 });
    if (showingResults) document.getElementById('result-heading')?.focus({ preventScroll: true });
  }, [ready, showingResults]);

  const rules = config?.rules ?? DEFAULT_RULES;
  const result = useMemo(() => (submitted ? assessLoan(submitted, rules) : null), [submitted, rules]);

  function change(next: HealthForm) {
    if (!started.current) {
      started.current = true;
      track('check_started');
    }
    setForm(next);
  }

  function submit(): boolean {
    const parsed = parseForm(form);
    setErrors(parsed.errors);
    if (!parsed.input) return false;
    setSubmitted(parsed.input);
    if (!finished.current) {
      finished.current = true;
      track('check_finished', assessLoan(parsed.input, rules), survey);
    }
    return true;
  }

  function clear() {
    removeStore(STORAGE.checkDraft);
    setForm(emptyForm());
    setErrors({});
    setSurvey({});
  }

  if (!ready) return <Loading />;

  const fallbackNote = !config && !loading && configError && (
    <Alert tone="warn">Current rules could not be loaded, so this estimate uses the built-in default rules.</Alert>
  );

  if (submitted && result) {
    return (
      <>
        <Button variant="link" onClick={() => setSubmitted(null)}>← Edit my numbers</Button>
        {fallbackNote}
        <ResultSummary input={submitted} result={result} />
        <ResultActions input={submitted} result={result} rateVersion={config?.rateVersion ?? null} />
        <p className="hint">
          Estimate calculated in your browser. Engine version {result.engineVersion}, rules version {result.rulesVersion}.
        </p>
      </>
    );
  }

  return (
    <>
      <h1>Check my current home loan</h1>
      <p className="lead">Everything is calculated in your browser. Nothing you type here is sent to us unless you save it.</p>
      {badLink && <Alert tone="error">That share link could not be read. Please enter your numbers below.</Alert>}
      {fallbackNote}
      <HealthFormView form={form} errors={errors} survey={survey} onChange={change} onSurvey={setSurvey}
        onSubmit={submit} onClear={clear} />
    </>
  );
}
