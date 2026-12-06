'use client';

import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface ControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

export interface FieldBase {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
}

/** Label, hint and error wiring shared by every control. */
export function Field({ label, hint, error, optional, children }: FieldBase & { children: (p: ControlProps) => ReactNode }) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={error ? 'field has-error' : 'field'}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="optional"> (optional)</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error && <p id={`${id}-error`} className="error-text">{error}</p>}
    </div>
  );
}

type InputExtras = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'id'>;

export function TextField({ label, hint, error, optional, value, onChange, ...rest }:
  FieldBase & InputExtras & { value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      {(p) => <input type="text" {...rest} {...p} value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

/** Groups digits the Indian way while typing; the value passed around is plain digits. */
export const digitsOnly = (text: string) => text.split('.')[0]!.replace(/\D/g, '').slice(0, 10);

export function groupDigits(raw: string): string {
  const digits = digitsOnly(raw);
  return digits === '' ? '' : Number(digits).toLocaleString('en-IN');
}

export function RupeeField({ label, hint, error, optional, value, onChange, disabled }:
  FieldBase & { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      {(p) => (
        <span className="affix">
          <span aria-hidden="true" className="prefix">₹</span>
          <input {...p} type="text" inputMode="numeric" autoComplete="off" disabled={disabled}
            value={groupDigits(value)} onChange={(e) => onChange(digitsOnly(e.target.value))} />
        </span>
      )}
    </Field>
  );
}

export function NumberField({ label, hint, error, optional, value, onChange, suffix, decimal }:
  FieldBase & { value: string; onChange: (v: string) => void; suffix?: string; decimal?: boolean }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      {(p) => (
        <span className="affix">
          <input {...p} type="text" inputMode={decimal ? 'decimal' : 'numeric'} autoComplete="off" value={value}
            onChange={(e) => onChange(e.target.value.replace(decimal ? /[^\d.]/g : /\D/g, ''))} />
          {suffix && <span className="suffix">{suffix}</span>}
        </span>
      )}
    </Field>
  );
}

export function SelectField({ label, hint, error, optional, value, onChange, options, placeholder }:
  FieldBase & { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      {(p) => (
        <select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

export function CheckboxField({ label, checked, onChange, error }:
  { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  const id = useId();
  return (
    <div className={error ? 'field has-error' : 'field'}>
      <label htmlFor={id} className="checkbox">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
          aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
        <span>{label}</span>
      </label>
      {error && <p id={`${id}-error`} className="error-text">{error}</p>}
    </div>
  );
}
