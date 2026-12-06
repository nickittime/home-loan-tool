import type { HealthInput } from '@hl/engine';
import { CREDIT_BANDS } from './format';
import { formFromInput, parseForm } from './healthForm';

const PREFIX = '#d=';

/** Inputs go after the #, which browsers never send to a server. */
export function encodeShareHash(input: HealthInput): string {
  const bytes = new TextEncoder().encode(JSON.stringify(input));
  const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return PREFIX + b64;
}

/** Returns null for anything that is not a complete, valid set of inputs. */
export function decodeShareHash(hash: string): HealthInput | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const bin = atob(hash.slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'));
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!raw || typeof raw !== 'object' || !raw.costs) return null;
    if (!CREDIT_BANDS.some((b) => b.value === raw.creditBand)) return null;
    return parseForm(formFromInput(raw as HealthInput)).input;
  } catch {
    return null;
  }
}
