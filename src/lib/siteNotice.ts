/**
 * Site notice, for when Piper (the app) is unreachable (product issue 2161, option b).
 *
 * OFF by default. To raise it, set `active` to true and push to main (xian's go);
 * to clear it, revert that commit. Nothing is read at runtime: the site is hosted
 * apart from the app, so it stays up when the app is down.
 *
 * The words are CXO's, from her 10-24 staging-banner/incident memo ("Outage page,
 * app unreachable"), cut by CXO on 12-30 to the first two sentences: the "in an hour" promise
 * and the support address are left out until someone owns them. Change the words only on CXO's word.
 * A static notice cannot know the account, so it states no account facts.
 */
export const SITE_NOTICE = {
  active: false,
  text: "Piper isn't reachable right now. We know, and we're working on it.",
} as const;
