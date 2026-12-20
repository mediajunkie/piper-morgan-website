// The words a visitor reads in the consent banner and footer link.
// CXO owns these (2063 finding 2; final words in the CXO mail 01MA8EF175).
// Edit here only; nothing else holds the text.
export const consentCopy = {
  regionLabel: 'Analytics cookies',
  lead: "We'd like to use Google Analytics to see how people use this site.",
  body: "It sets cookies on your device, so it stays off unless you say yes. We don't load it until you choose.",
  privacyLinkText: 'Privacy policy',
  accept: 'Accept analytics',
  decline: 'Decline analytics',
  footerLink: 'Cookie choices',
  stateOn: 'Analytics is on.',
  stateOff: 'Analytics is off.',
  stateGpc:
    'Your browser is asking sites not to track you, so analytics is off. You can turn it on here.',
} as const;
