/** sessionStorage helpers. Values stay in this browser tab and are never put in a URL query. */
export const STORAGE = {
  checkDraft: 'hl_check_draft',
  offerPrefill: 'hl_offer_prefill',
} as const;

export function readStore<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeStore(key: string, value: unknown): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the page still works without it.
  }
}

export function removeStore(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function clearPrivateStorage(): void {
  Object.values(STORAGE).forEach(removeStore);
}
