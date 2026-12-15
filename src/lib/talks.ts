import talksRaw from '@/data/talks.json';

export type TalkKind = 'talk' | 'podcast' | 'panel';

export interface Talk {
  title: string;
  venue: string;
  kind: TalkKind;
  /** YYYY-MM-DD, YYYY-MM when the day is unknown, or YYYY when the month is unknown */
  date: string;
  url?: string;
  /** Optional short note shown after the venue, in parentheses. */
  note?: string;
  /** Optional: the line under the title. Written by Comms or CXO; absent until they give it. */
  description?: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const KIND_LABEL: Record<TalkKind, string> = { talk: 'Talk', podcast: 'Podcast', panel: 'Panel' };

/** "September 17, 2026", "September 2026" when the day is unknown, "2026" when the month is too. Parsed by hand: no timezone shift. */
export function formatTalkDate(date: string): string {
  const [y, m, d] = date.split('-');
  if (!m) return y;
  const month = MONTHS[Number(m) - 1];
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}

/** Newest first. */
export const talks: Talk[] = [...(talksRaw as Talk[])].sort((a, b) => b.date.localeCompare(a.date));

/** The page, its links and its sitemap entry exist only once there is at least one item. */
export const hasTalks = talks.length > 0;
