'use client';

import { requestConsentBanner } from '@/lib/consent';
import { consentCopy } from '@/lib/consentCopy';

// Footer control that reopens the consent banner so the choice can change later.
export function CookieSettingsLink() {
  return (
    <button
      type="button"
      onClick={requestConsentBanner}
      className="text-gray-300 hover:text-primary-teal-text transition-colors py-1 inline-block text-left"
    >
      {consentCopy.footerLink}
    </button>
  );
}

export default CookieSettingsLink;
