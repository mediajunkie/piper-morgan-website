/**
 * @jest-environment node
 *
 * `GET /api/compose` (the draft list the compose page reads for "next up"): finished posts
 * (published or distributed) must not appear, including a distributed post inside the page's
 * 7-day overdue window. A distributed row used to count as an open draft, so the page named
 * it as the next post and showed a wrong-post confirm for the real one.
 */
import type { NextApiRequest, NextApiResponse } from 'next';

jest.mock('@/lib/admin-auth', () => ({ ensureAdmin: async () => true }));

const ROWS = [
  { title: 'Distributed three days ago', status: 'distributed', pubDate: '2026-12-22', draftPath: 'docs/drafts/distributed-recent.md' },
  { title: 'Published two days ago', status: 'published', pubDate: '2026-12-24', draftPath: 'docs/drafts/published-recent.md' },
  { title: 'Drafted for today', status: 'drafted', pubDate: '2026-12-29', draftPath: 'docs/drafts/drafted-today.md' },
  { title: 'Queued later', status: 'queued', pubDate: '2027-01-02', draftPath: 'docs/drafts/queued-later.md' },
  { title: 'Distributed, no draft path', status: 'distributed', pubDate: '2026-12-20', draftPath: '' },
];

jest.mock('@/lib/editorial-calendar', () => ({
  ...jest.requireActual('@/lib/editorial-calendar'),
  loadCalendarLive: async () => ({ rows: ROWS, source: { kind: 'snapshot', reason: 'test' } }),
}));

function list(handler: (q: NextApiRequest, s: NextApiResponse) => Promise<unknown>) {
  const out: { status: number; json: any } = { status: 0, json: null }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const res = {
    status(c: number) { out.status = c; return this; },
    json(j: unknown) { out.json = j; return this; },
  } as unknown as NextApiResponse;
  const req = { method: 'GET', query: {}, body: undefined } as unknown as NextApiRequest;
  return handler(req, res).then(() => out);
}

describe('GET /api/compose draft list', () => {
  it('leaves out distributed and published rows, keeps open drafts', async () => {
    const handler = (await import('@/pages/api/compose')).default;
    const out = await list(handler);
    expect(out.status).toBe(200);
    const titles = out.json.drafts.map((d: { title: string }) => d.title);
    expect(titles).toEqual(['Drafted for today', 'Queued later']);
  });
});
