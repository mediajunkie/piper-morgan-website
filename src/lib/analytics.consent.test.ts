/** @jest-environment jsdom */
// HOST's two gaps (2063 finding 2): nothing queued before Accept, and the Google switch after Decline.
const ID = 'G-TEST000000';

type AnalyticsModule = typeof import('./analytics');
type ConsentModule = typeof import('./consent');

function load(): { analytics: AnalyticsModule; consent: ConsentModule } {
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = ID;
  let analytics!: AnalyticsModule;
  let consent!: ConsentModule;
  jest.isolateModules(() => {
    consent = require('./consent');
    analytics = require('./analytics');
  });
  return { analytics, consent };
}

beforeEach(() => {
  window.localStorage.clear();
  Object.defineProperty(window.navigator, 'globalPrivacyControl', { value: undefined, configurable: true });
  (window as unknown as { dataLayer: unknown[] }).dataLayer = [];
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    (window as unknown as { dataLayer: unknown[] }).dataLayer.push(arguments);
  } as Window['gtag'];
  delete (window as unknown as Record<string, unknown>)[`ga-disable-${ID}`];
});

const events = () => (window as unknown as { dataLayer: unknown[] }).dataLayer.length;

describe('events before a choice', () => {
  it('a click before Accept queues nothing', () => {
    const { analytics } = load();
    analytics.trackBlogClick('A post', '/blog/a');
    analytics.trackCTAClick('Try', '/try', 'home');
    analytics.trackNewsletterSignup('footer');
    expect(events()).toBe(0);
  });

  it('nothing queues after a decline, or with Global Privacy Control on', () => {
    const { analytics, consent } = load();
    consent.storeChoice('denied');
    analytics.trackBlogClick('A post', '/blog/a');
    expect(events()).toBe(0);
    window.localStorage.clear();
    consent.resetMemoryChoiceForTests();
    Object.defineProperty(window.navigator, 'globalPrivacyControl', { value: true, configurable: true });
    analytics.trackBlogClick('A post', '/blog/a');
    expect(events()).toBe(0);
  });

  it('events queue after Accept', () => {
    const { analytics, consent } = load();
    consent.storeChoice('granted');
    analytics.trackBlogClick('A post', '/blog/a');
    expect(events()).toBe(1);
  });

  it('an Accept applies for the page view even when storage is blocked', () => {
    const { analytics, consent } = load();
    const spy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    consent.storeChoice('granted');
    analytics.trackBlogClick('A post', '/blog/a');
    expect(events()).toBe(1);
    spy.mockRestore();
  });

  it('the consent update still goes out after a decline', () => {
    const { analytics, consent } = load();
    consent.storeChoice('denied');
    analytics.updateConsent(false);
    expect(events()).toBe(1);
  });
});

describe('Google per-property switch', () => {
  it('is set after a decline and cleared after an accept', () => {
    const { analytics } = load();
    analytics.setAnalyticsDisabled(true);
    expect((window as unknown as Record<string, unknown>)[`ga-disable-${ID}`]).toBe(true);
    analytics.setAnalyticsDisabled(false);
    expect((window as unknown as Record<string, unknown>)[`ga-disable-${ID}`]).toBe(false);
  });
});
