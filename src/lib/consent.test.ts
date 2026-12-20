/** @jest-environment jsdom */
import {
  CONSENT_CHANGED_EVENT,
  CONSENT_STORAGE_KEY,
  clearAnalyticsCookies,
  effectiveChoice,
  readStoredChoice,
  storeChoice,
} from './consent';

function setGpc(value: boolean | undefined) {
  Object.defineProperty(window.navigator, 'globalPrivacyControl', {
    value,
    configurable: true,
  });
}

beforeEach(() => {
  window.localStorage.clear();
  setGpc(undefined);
  document.cookie.split(';').forEach((c) => {
    const n = c.split('=')[0].trim();
    if (n) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  });
});

describe('consent choice', () => {
  it('is none by default: nothing stored, no signal', () => {
    expect(readStoredChoice()).toBeNull();
    expect(effectiveChoice()).toBeNull();
  });

  it('ignores a stored value that is not granted or denied', () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, 'maybe');
    expect(readStoredChoice()).toBeNull();
  });

  it('remembers an explicit choice in localStorage, not a cookie', () => {
    storeChoice('granted');
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBe('granted');
    expect(document.cookie).toBe('');
    expect(effectiveChoice()).toBe('granted');
  });

  it('announces a change with the choice', () => {
    const seen: string[] = [];
    const listener = (e: Event) => seen.push((e as CustomEvent<string>).detail);
    window.addEventListener(CONSENT_CHANGED_EVENT, listener);
    storeChoice('denied');
    window.removeEventListener(CONSENT_CHANGED_EVENT, listener);
    expect(seen).toEqual(['denied']);
  });

  it('reads Global Privacy Control as a decline when nothing is stored', () => {
    setGpc(true);
    expect(effectiveChoice()).toBe('denied');
  });

  it('lets an explicit accept stand over Global Privacy Control', () => {
    setGpc(true);
    storeChoice('granted');
    expect(effectiveChoice()).toBe('granted');
  });
});

describe('clearAnalyticsCookies', () => {
  it('removes _ga cookies and leaves others', () => {
    document.cookie = '_ga=GA1.1.1; path=/';
    document.cookie = '_ga_ABC=GS1; path=/';
    document.cookie = 'other=1; path=/';
    clearAnalyticsCookies();
    expect(document.cookie).toBe('other=1');
  });
});
