/**
 * Opt-in localStorage helpers for comparing the visitor's current fingerprint
 * hash against their previous visit. All access is wrapped in try/catch.
 */

const OPT_IN_KEY = 'websec-fp-remember';
const HASH_KEY = 'websec-fp-last-hash';

export function readRememberOptIn(): boolean {
  try {
    return window.localStorage.getItem(OPT_IN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setRememberOptIn(enabled: boolean): void {
  try {
    if (enabled) {
      window.localStorage.setItem(OPT_IN_KEY, 'true');
    } else {
      window.localStorage.removeItem(OPT_IN_KEY);
      window.localStorage.removeItem(HASH_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function readStoredFingerprintHash(): string | null {
  try {
    return window.localStorage.getItem(HASH_KEY);
  } catch {
    return null;
  }
}

export function saveFingerprintHash(hash: string): void {
  try {
    if (readRememberOptIn()) {
      window.localStorage.setItem(HASH_KEY, hash);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredFingerprint(): void {
  try {
    window.localStorage.removeItem(OPT_IN_KEY);
    window.localStorage.removeItem(HASH_KEY);
  } catch {
    // ignore storage errors
  }
}
