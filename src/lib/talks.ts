import talksRaw from '@/data/talks.json';

export type TalkKind = 'talk' | 'podcast' | 'panel';

export interface Talk {
  title: string;
  venue: string;
  kind: TalkKind;
  /** YYYY-MM-DD, or YYYY-MM when the day is unknown */
  date: string;
  url?: string;
  description: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const KIND_LABEL: Record<TalkKind, string> = { talk: 'Talk', podcast: 'Podcast', panel: 'Panel' };

/** "September 17, 2026", or "September 2026" when the day is unknown. Parsed by hand: no timezone shift. */
export function formatTalkDate(date: string): string {
  const [y, m, d] = date.split('-');
  const month = MONTHS[Number(m) - 1];
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}

/** Newest first. */
export const talks: Talk[] = [...(talksRaw as Talk[])].sort((a, b) => b.date.localeCompare(a.date));

/** The page, its links and its sitemap entry exist only once there is at least one item. */
export const hasTalks = talks.length > 0;
