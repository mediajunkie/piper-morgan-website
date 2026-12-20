// Analytics consent: opt-in, remembered in localStorage (not a cookie).
// 2063 finding 2: xian's choice, 2026-12-19. No analytics cookie or Google
// request before a person chooses Accept. A Global Privacy Control signal
// counts as a decline until the person chooses otherwise.

export type ConsentChoice = 'granted' | 'denied';

export const CONSENT_STORAGE_KEY = 'pm-analytics-consent';
export const CONSENT_CHANGED_EVENT = 'pm-consent-changed';
export const CONSENT_OPEN_EVENT = 'pm-consent-open';

// The choice made in this page view. Used when storage is blocked, so an Accept or a Decline
// still applies until the page is left.
let memoryChoice: ConsentChoice | null = null;

// What the person chose, or null when they have not chosen (or storage is unavailable).
export function readStoredChoice(): ConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function gpcSignalOn(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

// The choice that applies right now: an explicit choice wins, then GPC (a decline), else none.
export function effectiveChoice(): ConsentChoice | null {
  if (memoryChoice) return memoryChoice;
  const stored = readStoredChoice();
  if (stored) return stored;
  return gpcSignalOn() ? 'denied' : null;
}

export function storeChoice(choice: ConsentChoice): void {
  if (typeof window === 'undefined') return;
  memoryChoice = choice;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Storage blocked: the choice applies for this page view only.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: choice }));
}

export function requestConsentBanner(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

// Remove Google Analytics cookies this site set (best effort, for a later decline).
export function clearAnalyticsCookies(): void {
  if (typeof document === 'undefined') return;
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((n) => n === '_ga' || n.startsWith('_ga_') || n === '_gid' || n.startsWith('_gat'));
  const host = window.location.hostname;
  const domains = [host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}`;
    }
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

// For tests: forget the choice made in this page view.
export function resetMemoryChoiceForTests(): void {
  memoryChoice = null;
}
