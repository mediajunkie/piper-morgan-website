'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import {
  initGA,
  trackPageView,
  updateConsent,
  setAnalyticsDisabled,
  GA_MEASUREMENT_ID,
} from '@/lib/analytics';
import {
  CONSENT_CHANGED_EVENT,
  clearAnalyticsCookies,
  effectiveChoice,
  type ConsentChoice,
} from '@/lib/consent';

// Opt-in analytics (2063 finding 2). Consent defaults to denied with no network request.
// Google's script is not requested until the person accepts; a later decline switches
// storage off again and removes the cookies.
export function GoogleAnalytics() {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);

  useEffect(() => {
    const current = effectiveChoice();
    setChoice(current);
    // No accept on record (first visit, a decline, or Global Privacy Control): expire any
    // _ga cookies an earlier version of the site set, so "off unless you say yes" holds.
    if (current !== 'granted') {
      clearAnalyticsCookies();
      setAnalyticsDisabled(true);
    }
    const onChange = (event: Event) => {
      const next = (event as CustomEvent<ConsentChoice>).detail;
      setChoice(next);
      if (next === 'denied') {
        setAnalyticsDisabled(true);
        updateConsent(false);
        clearAnalyticsCookies();
      } else {
        setAnalyticsDisabled(false);
        updateConsent(true);
      }
    };
    window.addEventListener(CONSENT_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, onChange);
  }, []);

  if (!GA_MEASUREMENT_ID) {
    return null;
  }

  const granted = choice === 'granted';

  return (
    <>
      {/* Denied by default; sets the dataLayer only, so nothing is requested or stored. */}
      <Script
        id="google-analytics-consent-default"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('consent', 'default', {
              'analytics_storage': 'denied',
              'ad_storage': 'denied',
              'ad_user_data': 'denied',
              'ad_personalization': 'denied'
            });
          `,
        }}
      />
      {granted && (
        <Script
          id="google-analytics-loader"
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          onLoad={() => {
            updateConsent(true);
            initGA();
            trackPageView();
          }}
        />
      )}
    </>
  );
}

export default GoogleAnalytics;
