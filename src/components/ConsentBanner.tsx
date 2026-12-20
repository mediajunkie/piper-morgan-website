'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CONSENT_OPEN_EVENT,
  effectiveChoice,
  storeChoice,
  type ConsentChoice,
} from '@/lib/consent';
import { consentCopy } from '@/lib/consentCopy';

// Opt-in banner. Accept and Decline carry identical styling and size. Not a modal:
// the page stays usable and focus is not trapped. Opened again from the footer link.
export function ConsentBanner() {
  const [open, setOpen] = useState(false);
  const regionRef = useRef<HTMLElement>(null);
  const focusOnOpen = useRef(false);

  useEffect(() => {
    // No choice yet and no Global Privacy Control signal: ask.
    if (effectiveChoice() === null) setOpen(true);
    const reopen = () => {
      focusOnOpen.current = true;
      setOpen(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (open && focusOnOpen.current) {
      focusOnOpen.current = false;
      regionRef.current?.focus();
    }
  }, [open]);

  const choose = useCallback((choice: ConsentChoice) => {
    storeChoice(choice);
    setOpen(false);
  }, []);

  if (!open) return null;

  const buttonClass =
    'min-h-[44px] px-5 py-2 rounded-lg border-2 border-white bg-transparent text-white font-semibold ' +
    'hover:bg-white hover:text-text-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

  return (
    <section
      ref={regionRef}
      tabIndex={-1}
      aria-label={consentCopy.regionLabel}
      className="fixed inset-x-0 bottom-0 z-50 bg-text-dark text-white border-t border-gray-600 shadow-lg"
    >
      <div className="site-container py-4 md:flex md:items-center md:justify-between md:gap-6">
        <div className="mb-4 md:mb-0 md:max-w-3xl">
          <h2 className="text-base font-semibold">{consentCopy.heading}</h2>
          <p className="text-sm text-gray-200">
            {consentCopy.body}{' '}
            <Link href="/privacy" className="underline text-white hover:text-primary-teal-text">
              {consentCopy.privacyLinkText}
            </Link>
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" className={buttonClass} onClick={() => choose('granted')}>
            {consentCopy.accept}
          </button>
          <button type="button" className={buttonClass} onClick={() => choose('denied')}>
            {consentCopy.decline}
          </button>
        </div>
      </div>
    </section>
  );
}

export default ConsentBanner;
