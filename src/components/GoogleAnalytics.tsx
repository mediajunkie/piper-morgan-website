'use client';

import Script from 'next/script';
import { useEffect } from 'react';
import { initGA, trackPageView, GA_MEASUREMENT_ID } from '@/lib/analytics';

export function GoogleAnalytics() {
  // Analytics are off until the opt-in banner is live (xian's 2063 answer, A1 with B1).
  // Nothing loads from Google and no cookie is set. The tracking helpers in lib/analytics.ts
  // already do nothing when window.gtag is missing. The opt-in banner branch
  // (web/analytics-consent-opt-in) replaces this: it loads Google only after Accept.
  const ANALYTICS_OFF_UNTIL_BANNER = true;
  if (ANALYTICS_OFF_UNTIL_BANNER || !GA_MEASUREMENT_ID) {
    return null;
  }

  const handleLoad = () => {
    initGA();
    trackPageView();
  };

  // Track page views on route changes (for SPA behavior)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Track initial page view after GA loads
      const timer = setTimeout(() => {
        trackPageView();
      }, 100);

      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <>
      {/* Load Google Analytics script */}
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        onLoad={handleLoad}
      />
      
      {/* Initialize with privacy-compliant defaults */}
      <Script
        id="google-analytics-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            // Privacy-first consent defaults
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            
            // Default consent state. Analytics storage is GRANTED from first load (no opt-in control exists),
            // advertising storage is denied. The old comment here said denied-until-opt-in and was wrong (2063 packet).
            gtag('consent', 'default', {
              'analytics_storage': 'granted',
              'ad_storage': 'denied',
              'ad_user_data': 'denied', 
              'ad_personalization': 'denied'
            });
            
            console.log('🔒 GA4 privacy defaults set');
          `,
        }}
      />
    </>
  );
}

export default GoogleAnalytics;