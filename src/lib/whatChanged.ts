import raw from '@/data/what-changed.json';

export interface WhatChangedEntry {
  /** YYYY-MM-DD */
  date: string;
  /** Optional one-line opener, written by xian. */
  lead?: string;
  /** One plain-language line each, written by xian and fact-checked by Comms. */
  lines: string[];
}

/** Newest first. */
export const entries: WhatChangedEntry[] = [...(raw as WhatChangedEntry[])].sort((a, b) => b.date.localeCompare(a.date));

/** The page and its sitemap entry exist only once there is at least one approved entry (issue 2439). */
export const hasEntries = entries.length > 0;
