'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface DraftSummary {
  slug: string;
  title: string;
  status: string;
  pubDate: string;
  draftPath: string;
}

interface DraftDetail {
  slug: string;
  title: string;
  pubDate: string;
  frontmatter: { image: string; alt: string; caption: string };
  body: string;
  /** GitHub file SHA (GitHub storage mode) — null in local filesystem mode. */
  sha: string | null;
}

type SaveStatus =
  | { kind: 'idle' }
  | { kind: 'unsaved' }
  | { kind: 'saving' }
  | { kind: 'saved'; time: string; committed: boolean }
  | { kind: 'error'; message: string };

// ─── Helpers: notes split, non-breaking spaces, next up ─────────────────────

const NBSP_RE = /\u00a0/g;

/** Non-breaking spaces become plain spaces (they arrive from pasted web text and break the house style). */
export function stripNbsp(text: string): string {
  return text.replace(NBSP_RE, ' ');
}

/** The exact break line a scaffold carries (blog-post-template.md): everything from it down is reference notes. */
const NOTES_BREAK_RE = /^=====\s+REFERENCE NOTES BELOW\./m;

/** Split a draft body at the break line. `visible + notes` is always the original body, byte for byte. */
export function splitNotes(body: string): { visible: string; notes: string } {
  const idx = body.search(NOTES_BREAK_RE);
  if (idx < 0) return { visible: body, notes: '' };
  return { visible: body.slice(0, idx), notes: body.slice(idx) };
}

/** Today as YYYY-MM-DD in Pacific time. */
function todayPacific(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
}

/** The open draft scheduled soonest from today on: the one the calendar expects to be written next. */
export function pickNextUp(drafts: DraftSummary[], today: string): DraftSummary | null {
  const upcoming = drafts
    .filter(d => d.pubDate && d.pubDate >= today)
    .sort((a, b) => a.pubDate.localeCompare(b.pubDate));
  return upcoming[0] ?? null;
}

/** "Monday 2026-12-14" from "2026-12-14" (parsed as a calendar date, no timezone shift). */
export function slotLabel(pubDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(pubDate);
  if (!m) return pubDate;
  const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    .toLocaleDateString('en-US', { weekday: 'long' });
  return `${day} ${pubDate}`;
}

// ─── Title editor ────────────────────────────────────────────────────────────

/**
 * Edits the calendar row's title only (website#44). Deliberately self-contained: its own
 * state, its own endpoint action, no contact with the draft body's autosave/caret machinery.
 * The slug/filename is NOT changed here — that is the draft's identity (URL, local-draft key,
 * footer teases, publish slug) and is deferred on purpose.
 */
function TitleEditor({ slug, title, onRenamed }: {
  slug: string; title: string; onRenamed: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const next = value.trim();
    if (next === title) { setEditing(false); setError(null); return; }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/compose?slug=${encodeURIComponent(slug)}&action=title`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: next }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null) as { error?: string } | null;
        throw new Error(errBody?.error || `HTTP ${res.status}`);
      }
      onRenamed(next);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex items-baseline gap-3 flex-wrap">
        <h2 className="text-xl font-bold text-text-dark dark:text-dark-text">{title || slug}</h2>
        <button
          type="button"
          onClick={() => { setValue(title); setError(null); setEditing(true); }}
          className="text-xs text-primary-teal-text dark:text-primary-teal hover:underline"
        >
          Edit title
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 flex-wrap">
        <input
          type="text"
          aria-label="Post title"
          value={value}
          maxLength={300}
          autoFocus
          disabled={busy}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); void save(); }
            if (e.key === 'Escape') { setEditing(false); setError(null); }
          }}
          className="min-w-[20rem] flex-1 px-2 py-1 text-lg font-bold border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-text-dark dark:text-dark-text"
        />
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy || !value.trim()}
          className="px-3 py-1 text-sm rounded bg-primary-teal-text text-white disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Save title'}
        </button>
        <button
          type="button"
          onClick={() => { setEditing(false); setError(null); }}
          disabled={busy}
          className="px-3 py-1 text-sm rounded border border-gray-300 dark:border-gray-600"
        >
          Cancel
        </button>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
        This changes the title in the editorial calendar only. The heading inside the draft, the filename and the web address stay as they are.
      </p>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>}
    </div>
  );
}

// ─── List view ───────────────────────────────────────────────────────────────

function ComposeList() {
  const router = useRouter();
  const [drafts, setDrafts] = useState<DraftSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/compose')
      .then(r => r.ok ? r.json() : Promise.reject(`HTTP ${r.status}`))
      .then(d => setDrafts(d.drafts))
      .catch(e => setError(String(e)));
  }, []);

  if (error) return (
    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
      Failed to load drafts: {error}
      <p className="mt-1 text-xs">Is the dev server running? (<code>npm run dev</code>)</p>
    </div>
  );
  if (!drafts) return <p className="text-sm text-gray-500 dark:text-gray-400 animate-pulse">Loading drafts…</p>;
  if (drafts.length === 0) return <p className="text-sm text-gray-500 dark:text-gray-400 italic">No in-flight drafts found.</p>;

  return (
    <ul className="space-y-2">
      {drafts.map(d => (
        <li key={d.slug}>
          <button
            onClick={() => router.push(`/admin/calendar/compose?slug=${encodeURIComponent(d.slug)}`)}
            className="w-full text-left px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-dark-surface hover:border-primary-teal hover:bg-primary-teal/5 dark:hover:bg-primary-teal/10 transition-colors group"
          >
            <span className="block text-sm font-semibold text-text-dark dark:text-dark-text group-hover:text-primary-teal-text dark:group-hover:text-primary-teal">
              {d.title || '(untitled)'}
            </span>
            <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              <StatusChip status={d.status} />
              {d.pubDate && <> · {d.pubDate}</>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ─── Markdown preview ─────────────────────────────────────────────────────────

function mdToHtml(md: string): string {
  // Minimal markdown → HTML for admin preview. Not exhaustive — covers typical post content.
  let html = md
    // Fenced code blocks (before inline code)
    .replace(/```[^\n]*\n([\s\S]*?)```/g, (_m, code) => `<pre><code>${escHtml(code.trim())}</code></pre>`)
    // Headings
    .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    // Horizontal rule
    .replace(/^---+$/gm, '<hr>')
    // Unordered list items
    .replace(/^[*-] (.+)$/gm, '<li>$1</li>')
    // Inline formatting
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  // Wrap consecutive <li> blocks in <ul>
  html = html.replace(/(<li>[\s\S]*?<\/li>\n?)+/g, m => `<ul>${m}</ul>`);

  // Wrap bare text blocks (not already wrapped in a block tag) in <p>
  html = html.split('\n\n').map(block => {
    const t = block.trim();
    if (!t) return '';
    if (/^<(h[1-6]|ul|ol|pre|hr|blockquote)/.test(t)) return t;
    return `<p>${t.replace(/\n/g, '<br>')}</p>`;
  }).join('\n');

  return html;
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─── Edit view ────────────────────────────────────────────────────────────────

const AUTOSAVE_MS = 30_000;
const PLACEHOLDER_RE = /\[[^\]]{1,120}\]/g;

/**
 * Local-storage safety net for the compose editor.
 *
 * The GitHub-Contents-API save is optimistic-concurrency guarded (rejects with
 * 409 if the file's sha changed since load — e.g. Comms pushing a direct git
 * commit while PM has the same draft open). Before this, a rejected save meant
 * PM had to manually copy the in-progress edit out, reload, and paste it back
 * in — and the pasted-back copy was based on the STALE pre-reload load, so
 * concurrent fixes (Comms' typos) got silently reverted on reapply (Comms
 * 2026-07-25). This persists every edit to localStorage as it happens, so a
 * failed save — or a crashed tab, or a stray navigation — never risks the
 * in-progress edit: reload always offers it back, with an explicit choice
 * rather than a silent overwrite of whatever just loaded from the server.
 */
function localDraftKey(slug: string) {
  return `compose-draft:${slug}`;
}

interface LocalDraft {
  image: string;
  alt: string;
  caption: string;
  body: string;
  savedAt: string;
  /** The GitHub sha this edit started from (website#51). Absent on copies written before it. */
  baseSha?: string | null;
  /** The saved/loaded content (JSON key) this edit started from. If the local content still
   *  equals it, the user has no unsaved edits of their own (website#51). */
  baseKey?: string;
}

interface LocalBase {
  baseSha: string | null;
  baseKey: string | null;
}

/** How a differing local copy relates to what just loaded (website#51). */
type LocalDraftKind =
  | 'edits' // your unsaved edits, on top of the version that just loaded
  | 'conflict' // your unsaved edits AND the file changed since you started
  | 'unknown'; // an older copy with no base recorded: cannot tell, show the diff

/**
 * Decide what a differing local copy is. Returns 'remote' when the local copy holds
 * nothing the user wrote since the last save, only an older copy of the file: someone
 * else committed in between, and offering Restore would silently revert them.
 */
export function classifyLocalDraft(
  local: Pick<LocalDraft, 'image' | 'alt' | 'caption' | 'body' | 'baseSha' | 'baseKey'>,
  loadedSha: string | null,
): LocalDraftKind | 'remote' {
  if (local.baseKey === undefined || local.baseKey === null) return 'unknown';
  const localKey = JSON.stringify({ image: local.image, alt: local.alt, caption: local.caption, body: local.body });
  if (localKey === local.baseKey) return 'remote';
  if (local.baseSha === undefined || local.baseSha === null || local.baseSha === loadedSha) return 'edits';
  return 'conflict';
}

type DiffRow = { kind: 'same' | 'changed'; theirs: string | null; mine: string | null };

/** Line diff (LCS) between what loaded and the local copy, as aligned rows for two columns. */
export function diffLines(theirs: string, mine: string): DiffRow[] {
  const a = theirs.split('\n');
  const b = mine.split('\n');
  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      rows.push({ kind: 'same', theirs: a[i], mine: b[j] });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      rows.push({ kind: 'changed', theirs: a[i++], mine: null });
    } else {
      rows.push({ kind: 'changed', theirs: null, mine: b[j++] });
    }
  }
  while (i < n) rows.push({ kind: 'changed', theirs: a[i++], mine: null });
  while (j < m) rows.push({ kind: 'changed', theirs: null, mine: b[j++] });
  return rows;
}

function LocalDraftDiff({ theirs, mine }: { theirs: string; mine: string }) {
  const rows = diffLines(theirs, mine).filter(r => r.kind === 'changed');
  return (
    <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-mono" data-testid="local-draft-diff">
      <div>
        <div className="font-sans font-semibold mb-1">What loaded from GitHub</div>
        {rows.map((r, i) => (
          <div key={i} className={r.theirs === null ? 'min-h-4' : 'bg-red-100 dark:bg-red-900/30 whitespace-pre-wrap'}>{r.theirs}</div>
        ))}
      </div>
      <div>
        <div className="font-sans font-semibold mb-1">Your local copy</div>
        {rows.map((r, i) => (
          <div key={i} className={r.mine === null ? 'min-h-4' : 'bg-green-100 dark:bg-green-900/30 whitespace-pre-wrap'}>{r.mine}</div>
        ))}
      </div>
    </div>
  );
}

function readLocalDraft(slug: string): LocalDraft | null {
  try {
    const raw = window.localStorage.getItem(localDraftKey(slug));
    return raw ? (JSON.parse(raw) as LocalDraft) : null;
  } catch {
    return null;
  }
}

function writeLocalDraft(slug: string, d: Pick<LocalDraft, 'image' | 'alt' | 'caption' | 'body'>, base: LocalBase) {
  try {
    window.localStorage.setItem(localDraftKey(slug), JSON.stringify({ ...d, ...base, savedAt: new Date().toISOString() }));
  } catch {
    // Storage full/unavailable (private browsing, quota) — the safety net is
    // best-effort; the server save path is unaffected either way.
  }
}

function clearLocalDraft(slug: string) {
  try {
    window.localStorage.removeItem(localDraftKey(slug));
  } catch {
    // no-op — see writeLocalDraft
  }
}

/**
 * Body view mode (PM request 2026-09-12).
 *
 * PM's stated pain was NOT remembering markdown syntax — it was that raw markdown
 * is "literally easier to read" when rendered. PM proposed the cheapest fix
 * themselves: a toggle that maintains cursor location. That's this.
 *
 * Deliberately NOT a true WYSIWYG: a real rich-text editor re-serializes markdown
 * on save, which normalizes formatting (noisy git diffs on a file Comms also edits
 * directly, more spurious 409s) and risks silently breaking publish-post.js's house
 * conventions — the adjacent image+caption <figure> rule among them. This keeps
 * markdown as the single stored representation and changes only what's on screen.
 *
 * Preference is per-user, not per-draft, so it persists across drafts and reloads.
 */
type BodyView = 'split' | 'source' | 'preview';
const BODY_VIEW_KEY = 'compose-body-view';

function readBodyView(): BodyView {
  try {
    const v = window.localStorage.getItem(BODY_VIEW_KEY);
    return v === 'source' || v === 'preview' || v === 'split' ? v : 'split';
  } catch {
    return 'split';
  }
}

function writeBodyView(v: BodyView) {
  try {
    window.localStorage.setItem(BODY_VIEW_KEY, v);
  } catch {
    // no-op — a lost view preference is cosmetic
  }
}

function ComposeEdit({ slug }: { slug: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form field state
  const [image, setImage] = useState('');
  const [alt, setAlt] = useState('');
  const [caption, setCaption] = useState('');
  const [body, setBody] = useState('');

  const [saveStatus, setSaveStatus] = useState<SaveStatus>({ kind: 'idle' });
  const [placeholders, setPlaceholders] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [localDraftOffer, setLocalDraftOffer] = useState<LocalDraft | null>(null);
  const [localDraftKind, setLocalDraftKind] = useState<LocalDraftKind>('unknown');
  const [loadedFields, setLoadedFields] = useState<{ image: string; alt: string; caption: string; body: string } | null>(null);
  const [remoteNotice, setRemoteNotice] = useState<string | null>(null);
  // Wayfinding (website#54): the post the calendar expects next, the once-per-open wrong-post
  // confirm, and the reference-notes side panel (closed by default).
  const [nextUp, setNextUp] = useState<DraftSummary | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmedRef = useRef(false);
  // True once he has changed something in THIS open. A save (blur, autosave, Save now) before
  // that would only be the page cleaning up a file he merely looked at, so it does nothing.
  const editedRef = useRef(false);
  const pendingEditRef = useRef<(() => void) | null>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const [notesOpen, setNotesOpen] = useState(false);

  // Body view toggle + caret preservation (PM 2026-09-12). Initialized from a
  // lazy initializer, not a useEffect: reading localStorage during the first
  // client render avoids a visible flip from the default to the stored view.
  // (Safe here — this file is 'use client' and ComposeEdit only ever renders
  // client-side, behind the admin gate.)
  const [bodyView, setBodyView] = useState<BodyView>(() =>
    typeof window === 'undefined' ? 'split' : readBodyView());
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  // The textarea is UNMOUNTED in 'preview' mode, so its selection can't be read
  // at toggle time — it has to be captured continuously while it exists.
  const caretRef = useRef({ start: 0, end: 0, scrollTop: 0 });
  // Which view the restore effect below has already run for. Restoring is only
  // correct on a view CHANGE; doing it on a body change fights the browser's own
  // caret advance and inserts typed text backwards.
  const restoredViewRef = useRef<BodyView | null>(null);

  const rememberCaret = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    caretRef.current = {
      start: el.selectionStart,
      end: el.selectionEnd,
      scrollTop: el.scrollTop,
    };
  }, []);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string | null>(null);
  // Key of the last save whose outcome we never learned (the request failed in transit or
  // came back as a 5xx): it may have committed on GitHub while we still hold the old sha.
  const unconfirmedRef = useRef<string | null>(null);
  const shaRef = useRef<string | null>(null);
  // Autosave's 30s setTimeout closure is created at the moment a field changes and can
  // outlive several further edits before it fires. If doSave read `image`/`alt`/`caption`/
  // `body` from that closure, it would save whatever those fields were AT ARM TIME, not at
  // fire time — a real incident (2026-07-30): a timer armed by a field's first edit captured
  // that field as empty, a later manual "Save now" click correctly persisted the real value
  // but didn't cancel the pending timer, and 28s later it fired and silently overwrote the
  // correct save with its stale empty snapshot. Reading current values through this ref
  // (kept in sync every render, below) makes ANY leftover timer harmless — whenever it fires,
  // it saves what is actually on screen, never a frozen-in-time snapshot.
  const fieldsRef = useRef({ image: '', alt: '', caption: '', body: '' });

  // Load draft on mount
  useEffect(() => {
    fetch(`/api/compose?slug=${encodeURIComponent(slug)}`)
      .then(r => r.ok ? r.json() : Promise.reject(`HTTP ${r.status}`))
      .then((d: DraftDetail) => {
        setDraft(d);
        setImage(d.frontmatter.image);
        setAlt(d.frontmatter.alt);
        setCaption(d.frontmatter.caption);
        setBody(d.body);
        scanPlaceholders(d.body);
        shaRef.current = d.sha ?? null;
        const serverKey = JSON.stringify({ image: d.frontmatter.image, alt: d.frontmatter.alt, caption: d.frontmatter.caption, body: d.body });
        lastSavedRef.current = serverKey;

        // Offer a local draft only if it exists AND differs from what the
        // server just returned — an identical local copy is just noise.
        const local = readLocalDraft(slug);
        if (local) {
          const localKey = JSON.stringify({ image: local.image, alt: local.alt, caption: local.caption, body: local.body });
          if (localKey === serverKey) {
            clearLocalDraft(slug); // redundant, safe to drop
          } else {
            const kind = classifyLocalDraft(local, d.sha ?? null);
            if (kind === 'remote') {
              // Nothing the user wrote is in this copy: it is an older version of the
              // file and the server has moved on. Restoring would revert that edit.
              clearLocalDraft(slug);
              setRemoteNotice(`This draft was updated remotely since your last save (${new Date(local.savedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}); showing the latest version. Nothing of yours was unsaved.`);
            } else {
              setLoadedFields({ image: d.frontmatter.image, alt: d.frontmatter.alt, caption: d.frontmatter.caption, body: d.body });
              setLocalDraftKind(kind);
              setLocalDraftOffer(local);
            }
          }
        }
      })
      .catch(e => setLoadError(String(e)));
  }, [slug]);

  // Which post does the calendar expect next? Read once per open; a failed read just means no
  // "next up" line and no confirm (the page never blocks writing on this).
  useEffect(() => {
    fetch('/api/compose')
      .then(r => (r.ok ? r.json() : null))
      .then((d: { drafts?: DraftSummary[] } | null) => {
        if (d?.drafts) setNextUp(pickNextUp(d.drafts, todayPacific()));
      })
      .catch(() => { /* no next-up line */ });
  }, [slug]);

  useEffect(() => { if (confirmOpen) confirmRef.current?.focus(); }, [confirmOpen]);

  /** Run an edit now, or hold it behind the once-per-open confirm when this isn't the expected post. */
  const guardEdit = (apply: () => void) => {
    if (!nextUp || nextUp.slug === slug || confirmedRef.current) { apply(); return; }
    pendingEditRef.current = apply;
    setConfirmOpen(true);
  };

  // getPayload reads the ref, not the closed-over state — see fieldsRef's comment above for why.
  const getPayload = useCallback(() => ({ ...fieldsRef.current }), []);

  // Keep fieldsRef current AND persist every edit locally — one effect, since both need to
  // fire on exactly the same changes. Cheap, synchronous-enough (effects run before any
  // queued setTimeout can fire), and the whole point of both is surviving whatever the
  // server save does or doesn't do.
  useEffect(() => {
    fieldsRef.current = { image, alt, caption, body };
    if (!draft) return; // don't clobber localStorage with pre-load empty state
    writeLocalDraft(slug, { image, alt, caption, body }, { baseSha: shaRef.current, baseKey: lastSavedRef.current });
  }, [slug, draft, image, alt, caption, body]);

  const doSave = useCallback(async () => {
    if (!editedRef.current) return;
    const raw = getPayload();
    // Non-breaking spaces never reach the file: strip them here too, and show the cleaned text.
    // The reference notes below the break line are saved byte for byte; only the text above is cleaned.
    const split = splitNotes(raw.body);
    const payload = {
      image: stripNbsp(raw.image), alt: stripNbsp(raw.alt),
      caption: stripNbsp(raw.caption), body: stripNbsp(split.visible) + split.notes,
    };
    if (JSON.stringify(payload) !== JSON.stringify(raw)) {
      fieldsRef.current = payload;
      setImage(payload.image); setAlt(payload.alt); setCaption(payload.caption); setBody(payload.body);
    }
    const key = JSON.stringify(payload);
    if (lastSavedRef.current === key) return;
    setSaveStatus({ kind: 'saving' });
    try {
      let retried = false;
      let res: Response;
      for (;;) {
        try {
          res = await fetch(`/api/compose?slug=${encodeURIComponent(slug)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, sha: shaRef.current }),
          });
        } catch (netErr) {
          // No response: the save may or may not have committed.
          unconfirmedRef.current = key;
          throw netErr;
        }
        if (res.status >= 500) unconfirmedRef.current = key;
        if (res.status === 409 && !retried && unconfirmedRef.current) {
          // A save of ours may have committed without us hearing. If GitHub now holds
          // exactly that content, our sha is merely stale: take the new one and go again.
          const cur = await fetch(`/api/compose?slug=${encodeURIComponent(slug)}`)
            .then(r => (r.ok ? r.json() : null)).catch(() => null) as DraftDetail | null;
          const curKey = cur ? JSON.stringify({ image: cur.frontmatter.image, alt: cur.frontmatter.alt, caption: cur.frontmatter.caption, body: cur.body }) : null;
          if (cur?.sha && curKey && (curKey === unconfirmedRef.current || curKey === key)) {
            shaRef.current = cur.sha;
            lastSavedRef.current = curKey;
            unconfirmedRef.current = null;
            retried = true;
            if (curKey === key) break; // already saved; nothing to resend
            continue;
          }
        }
        break;
      }
      if (lastSavedRef.current === key && !res.ok) {
        // Reconciled: GitHub already holds this exact content.
        const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setSaveStatus({ kind: 'saved', time: t, committed: false });
        clearLocalDraft(slug);
        return;
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => null) as { error?: string } | null;
        // Deliberately do NOT clear the local draft here — a rejected save
        // (409 conflict or otherwise) is exactly the case this safety net
        // exists for. It stays in localStorage until a save succeeds.
        throw new Error(errBody?.error || `HTTP ${res.status}`);
      }
      lastSavedRef.current = key;
      unconfirmedRef.current = null;
      const { committed, sha: newSha } = await res.json();
      if (newSha) shaRef.current = newSha;
      const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setSaveStatus({ kind: 'saved', time: t, committed: !!committed });
      // Successfully persisted server-side — the local safety copy is no
      // longer the only record of this content, so clear it. But only if nothing was typed
      // while the save was in flight: those newer edits exist only in the local copy, so
      // keep it, now based on what was just saved (website#51).
      const now = getPayload();
      if (JSON.stringify(now) === key) clearLocalDraft(slug);
      else writeLocalDraft(slug, now, { baseSha: shaRef.current, baseKey: key });
    } catch (e) {
      setSaveStatus({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }, [slug, getPayload]);

  const scheduleAutosave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSaveStatus(s => s.kind === 'saved' ? { kind: 'unsaved' } : s.kind === 'idle' ? { kind: 'unsaved' } : s);
    timerRef.current = setTimeout(doSave, AUTOSAVE_MS);
  }, [doSave]);

  const applyLocalDraft = useCallback((local: LocalDraft) => {
    editedRef.current = true;
    setImage(local.image);
    setAlt(local.alt);
    setCaption(local.caption);
    setBody(local.body);
    scanPlaceholders(local.body);
    setLocalDraftOffer(null);
    setSaveStatus({ kind: 'unsaved' });
    scheduleAutosave();
  }, [scheduleAutosave]);

  const discardLocalDraft = useCallback(() => {
    clearLocalDraft(slug);
    setLocalDraftOffer(null);
  }, [slug]);

  function scanPlaceholders(text: string) {
    setPlaceholders(Array.from(text.matchAll(PLACEHOLDER_RE), m => m[0]));
  }

  // `val` is the text in the editor, which stops at the break line; the reference notes below
  // it are put back unchanged, so the saved file keeps them byte for byte.
  const handleBodyChange = (val: string) => guardEdit(() => {
    editedRef.current = true;
    const full = val + splitNotes(fieldsRef.current.body).notes;
    setBody(full);
    scanPlaceholders(full);
    setSaveStatus({ kind: 'unsaved' });
    scheduleAutosave();
  });

  const handleFieldChange = (setter: (v: string) => void) => (val: string) => guardEdit(() => {
    editedRef.current = true;
    setter(val);
    setSaveStatus({ kind: 'unsaved' });
    scheduleAutosave();
  });

  // Save on focus leaving the form area
  const handleFormBlur = useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      if (timerRef.current) clearTimeout(timerRef.current);
      doSave();
    }
  }, [doSave]);

  // Manual "Save now" click — belt-and-suspenders defense alongside the fieldsRef fix above:
  // this used to call doSave directly without cancelling a pending autosave timer, which was
  // half of the 2026-07-30 incident (the other half was the timer's stale closure, fixed
  // above). Clearing the timer here means a manual save also cancels whatever's still armed,
  // matching handleFormBlur's behavior instead of leaving a redundant timer ticking.
  const handleManualSave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    doSave();
  }, [doSave]);

  // Cleanup timer on unmount
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  // Restore caret + scroll whenever the textarea comes back (PM's explicit ask:
  // "a toggle that maintains cursor location"). useLayoutEffect, not useEffect —
  // it runs before paint, so the caret never visibly lands at position 0 first.
  // Must fire on a VIEW CHANGE only, never on a keystroke. `body` is in the deps
  // because the preview scroll math reads it, so the guard — not the deps array —
  // is what enforces that. Without the guard this effect re-ran on every
  // keystroke and rewound the caret to its pre-keystroke position, so typed
  // characters came out reversed ("odd" → "ddo"). Regression shipped in bb579b5,
  // reported by PM 2026-09-15.
  useLayoutEffect(() => {
    if (restoredViewRef.current === bodyView) return;
    restoredViewRef.current = bodyView;
    if (bodyView === 'preview') {
      // Scroll the preview to roughly where the caret was. Proportional mapping
      // (caret line / total lines), NOT a real source-to-output map — mdToHtml is
      // regex-based and tracks no line numbers, so an exact anchor would mean
      // rewriting it. Approximate is honest here and costs nothing.
      const el = previewRef.current;
      if (!el) return;
      const total = body.split('\n').length;
      if (total <= 1) return;
      const caretLine = body.slice(0, caretRef.current.start).split('\n').length;
      const ratio = Math.min(1, Math.max(0, (caretLine - 1) / (total - 1)));
      el.scrollTop = ratio * Math.max(0, el.scrollHeight - el.clientHeight);
      return;
    }
    const el = bodyRef.current;
    if (!el) return;
    const { start, end, scrollTop } = caretRef.current;
    const max = el.value.length;
    el.selectionStart = Math.min(start, max);
    el.selectionEnd = Math.min(end, max);
    el.scrollTop = scrollTop;
  }, [bodyView, body]);

  // The editor and the preview show the text above the break line; the notes below it live in
  // the side panel. visible + notes is the body exactly as stored.
  const { visible: visibleBody, notes } = splitNotes(body);

  if (loadError) return (
    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
      {loadError}
    </div>
  );
  if (!draft) return <p className="text-sm text-gray-500 dark:text-gray-400 animate-pulse">Loading draft…</p>;

  return (
    <div onBlur={handleFormBlur}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 font-medium mb-1">
            <button onClick={() => router.push('/admin/calendar/compose')} className="hover:text-primary-teal-text dark:hover:text-primary-teal">
              ← All drafts
            </button>
          </p>
          <TitleEditor
            slug={slug}
            title={draft.title}
            onRenamed={t => setDraft(d => (d ? { ...d, title: t } : d))}
          />
          {draft.pubDate && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Scheduled {slotLabel(draft.pubDate)}</p>}
          {nextUp && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5" data-testid="next-up">
              {nextUp.slug === slug
                ? 'Next up: this post'
                : `Next up: "${nextUp.title}", ${slotLabel(nextUp.pubDate)}`}
            </p>
          )}
        </div>
        <SaveIndicator status={saveStatus} onSave={handleManualSave} />
      </div>

      {remoteNotice && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded text-sm text-blue-900 dark:text-blue-200" role="status" aria-live="polite">
          {remoteNotice}
        </div>
      )}

      {localDraftOffer && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded text-sm text-blue-900 dark:text-blue-200" role="alert" aria-live="polite">
          <strong>
            {localDraftKind === 'edits' && 'You have unsaved edits'}
            {localDraftKind === 'conflict' && 'Conflict: you have unsaved edits, and this draft changed since you started them'}
            {localDraftKind === 'unknown' && 'A local copy was found that differs from what loaded'}
          </strong>{' '}
          (local copy from{' '}
          {new Date(localDraftOffer.savedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}).
          {localDraftKind === 'edits' && ' Likely from a save that did not go through. The lines below show what differs.'}
          {localDraftKind === 'conflict' && ' Restoring replaces the newer version with your copy. Check the lines below first.'}
          {localDraftKind === 'unknown' && ' This copy has no record of the version it started from, so it may be only an older copy of the file: Restore could revert someone else\'s edit. Check the lines below first.'}
          {loadedFields && (
            <LocalDraftDiff
              theirs={[loadedFields.image, loadedFields.alt, loadedFields.caption, loadedFields.body].join('\n')}
              mine={[localDraftOffer.image, localDraftOffer.alt, localDraftOffer.caption, localDraftOffer.body].join('\n')}
            />
          )}
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => applyLocalDraft(localDraftOffer)}
              className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
            >
              Restore local copy
            </button>
            <button
              onClick={discardLocalDraft}
              className="px-3 py-1.5 rounded-md border border-blue-300 dark:border-blue-700 text-xs font-medium hover:bg-blue-100 dark:hover:bg-blue-900/40"
            >
              Discard, keep what loaded
            </button>
          </div>
        </div>
      )}

      {confirmOpen && nextUp && (
        <div
          ref={confirmRef}
          tabIndex={-1}
          role="alertdialog"
          aria-labelledby="wrong-post-text"
          className="mb-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded text-sm text-amber-900 dark:text-amber-200 focus:outline-none"
        >
          <p id="wrong-post-text">
            {`This isn't the post scheduled for ${slotLabel(nextUp.pubDate)}. You opened "${draft.title}"; the next post is "${nextUp.title}". Edit "${draft.title}"?`}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                confirmedRef.current = true;
                setConfirmOpen(false);
                const run = pendingEditRef.current;
                pendingEditRef.current = null;
                run?.();
              }}
              className="px-3 py-1.5 rounded-md border border-amber-400 text-xs font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40"
            >
              Edit this post
            </button>
            <button
              type="button"
              onClick={() => {
                pendingEditRef.current = null;
                setConfirmOpen(false);
                router.push('/admin/calendar/compose');
              }}
              className="px-3 py-1.5 rounded-md border border-amber-400 text-xs font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40"
            >
              Go back
            </button>
          </div>
        </div>
      )}

      {placeholders.length > 0 && (
        <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded text-sm text-amber-800 dark:text-amber-300" role="alert" aria-live="polite">
          <strong>⚠ Placeholder blocks remaining:</strong>
          <ul className="mt-1 ml-4 list-disc space-y-0.5 text-xs font-mono">
            {placeholders.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
        </div>
      )}

      <div className="space-y-4">
        <details className="rounded-md border border-gray-200 dark:border-gray-800 p-3">
          <summary className="cursor-pointer text-xs font-medium text-gray-600 dark:text-gray-400">
            Image, alt text and caption
          </summary>
          <div className="space-y-4 mt-3">
        <Field label="Image filename" htmlFor="field-image">
          <div className="flex gap-2">
            <input
              id="field-image"
              type="text"
              value={image}
              onChange={e => handleFieldChange(setImage)(e.target.value)}
              className={`${inputCls} flex-1`}
            />
            <ImageUpload
              slug={slug}
              uploading={uploading}
              onUploadStart={() => setUploading(true)}
              onUploaded={filename => {
                setUploading(false);
                handleFieldChange(setImage)(filename);
              }}
              onError={message => {
                setUploading(false);
                setUploadError(message);
              }}
            />
          </div>
          {uploadError && (
            <p className="mt-1 text-xs text-red-700 dark:text-red-300" role="alert">{uploadError}</p>
          )}
        </Field>

        <Field label="Alt text" htmlFor="field-alt">
          <input
            id="field-alt"
            type="text"
            value={alt}
            onChange={e => handleFieldChange(setAlt)(e.target.value)}
            className={inputCls}
          />
        </Field>

        <Field label="Caption (spoken-line text — double quotes added automatically)" htmlFor="field-caption">
          <input
            id="field-caption"
            type="text"
            value={caption}
            onChange={e => handleFieldChange(setCaption)(e.target.value)}
            className={inputCls}
          />
        </Field>
          </div>
        </details>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">Body</label>
            <div className="flex items-center gap-2">
            {notes && (
              <button
                type="button"
                onClick={() => setNotesOpen(o => !o)}
                aria-expanded={notesOpen}
                className="px-3 py-1 text-xs font-medium rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Reference notes
              </button>
            )}
            <div className="flex rounded-md border border-gray-300 dark:border-gray-700 overflow-hidden" role="group" aria-label="Body view">
              {(['source', 'split', 'preview'] as BodyView[]).map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    // Capture BEFORE the state change — in 'preview' the textarea
                    // unmounts, so this is the last chance to read its selection.
                    rememberCaret();
                    setBodyView(v);
                    writeBodyView(v);
                  }}
                  aria-pressed={bodyView === v}
                  className={`px-3 py-1 text-xs font-medium transition-colors ${
                    bodyView === v
                      ? 'bg-primary-teal text-white'
                      : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {v === 'source' ? 'Source' : v === 'split' ? 'Split' : 'Preview'}
                </button>
              ))}
            </div>
            </div>
          </div>
          <div className="flex flex-col xl:flex-row gap-4">
            {bodyView !== 'preview' && (
              <textarea
                id="field-body"
                ref={bodyRef}
                value={visibleBody}
                onChange={e => handleBodyChange(e.target.value)}
                onPaste={e => {
                  const text = e.clipboardData.getData('text');
                  if (!/\u00a0/.test(text)) return;
                  e.preventDefault();
                  const el = e.currentTarget;
                  el.setRangeText(stripNbsp(text), el.selectionStart, el.selectionEnd, 'end');
                  handleBodyChange(el.value);
                }}
                // Track the caret continuously: onSelect covers clicks, arrow keys,
                // and typing; onScroll covers scrolling without moving the caret.
                onSelect={rememberCaret}
                onScroll={rememberCaret}
                rows={40}
                className={`${inputCls} font-mono text-sm resize-y ${bodyView === 'split' ? 'xl:w-1/2' : 'w-full'}`}
                aria-label="Markdown source"
              />
            )}
            {bodyView !== 'source' && (
              <div
                ref={previewRef}
                className={`${bodyView === 'split' ? 'xl:w-1/2' : 'w-full'} min-h-[10rem] ${bodyView === 'preview' ? 'max-h-[80vh]' : ''} border border-gray-200 dark:border-gray-700 rounded-md p-4 overflow-auto bg-gray-50 dark:bg-gray-900 prose prose-sm dark:prose-invert max-w-none`}
                aria-label="Preview"
                dangerouslySetInnerHTML={{ __html: mdToHtml(visibleBody) }}
              />
            )}
            {notes && notesOpen && (
              <aside
                aria-label="Reference notes"
                className="xl:w-1/3 max-h-[80vh] overflow-auto border border-gray-200 dark:border-gray-700 rounded-md p-3 bg-gray-50 dark:bg-gray-900"
              >
                <pre className="whitespace-pre-wrap text-xs text-text-dark dark:text-dark-text">{notes}</pre>
              </aside>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Root component ───────────────────────────────────────────────────────────

export function ComposeApp() {
  const params = useSearchParams();
  const slug = params?.get('slug') ?? null;
  // key={slug} forces a full remount on every slug change (website#35) — without it, React
  // reuses the same ComposeEdit instance across different drafts (same component type, same
  // JSX position), so a slug change lands mid-render with the PREVIOUS draft's still-loaded
  // state (draft/image/alt/caption/body) intact. The local-draft write-effect's guard
  // (`if (!draft) return`) checks whether ANY draft is loaded, not whether it's the draft for
  // the CURRENT slug — so it can persist the previous draft's content under the new slug's
  // localStorage key before the new slug's own fetch resolves, which the load-effect's
  // local-vs-server diff then offers back as an "unsaved local copy" for the wrong draft.
  return slug ? <ComposeEdit key={slug} slug={slug} /> : <ComposeList />;
}

// ─── Shared sub-components ────────────────────────────────────────────────────

const inputCls = [
  'w-full px-3 py-2 rounded-md border border-gray-300 dark:border-gray-700',
  'bg-white dark:bg-dark-surface text-text-dark dark:text-dark-text',
  'focus:outline-none focus:ring-2 focus:ring-primary-teal-text dark:focus:ring-primary-teal focus:border-primary-teal',
  'text-sm',
].join(' ');

function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // data:<mime>;base64,<payload> — strip the prefix, keep the payload
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

// Client-side normalize for phone uploads (PM report 2026-09-12): modern phone
// photos routinely exceed the server's ~3.3MB cap (Vercel body-limit headroom),
// and a HEIC picked via the Files app bypasses the Photos picker's automatic
// JPEG transcode and hits the server's extension allowlist. Decoding into a
// canvas solves both at once — Safari (where HEICs come from) can decode HEIC
// natively — and a 2000px-max JPEG re-encode is comfortably under the cap while
// staying a good webp-conversion source for publish time. Files that can't
// decode (or GIFs, which would lose animation) fall through untouched to the
// existing server checks.
const NORMALIZE_MAX_DIM = 2000;
const NORMALIZE_QUALITY = 0.88;
const NORMALIZE_SKIP_TYPES = new Set(['image/gif']);
const NORMALIZE_THRESHOLD_BYTES = 2.5 * 1024 * 1024;

async function normalizeImageIfNeeded(file: File): Promise<{ file: Blob; filename: string }> {
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  const needsFormatFix = ['.heic', '.heif'].includes(ext);
  const needsSizeFix = file.size > NORMALIZE_THRESHOLD_BYTES;
  if ((!needsFormatFix && !needsSizeFix) || NORMALIZE_SKIP_TYPES.has(file.type)) {
    return { file, filename: file.name };
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, NORMALIZE_MAX_DIM / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { file, filename: file.name };
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, 'image/jpeg', NORMALIZE_QUALITY));
    if (!blob) return { file, filename: file.name };
    const base = file.name.slice(0, file.name.lastIndexOf('.')) || file.name;
    return { file: blob, filename: `${base}.jpg` };
  } catch {
    // Not decodable in this browser (e.g. HEIC on Chrome) — let the server's
    // own checks produce their specific, actionable message.
    return { file, filename: file.name };
  }
}

function ImageUpload({
  slug, uploading, onUploadStart, onUploaded, onError,
}: {
  slug: string;
  uploading: boolean;
  onUploadStart: () => void;
  onUploaded: (filename: string) => void;
  onError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file later
    if (!file) return;
    onUploadStart();
    try {
      const normalized = await normalizeImageIfNeeded(file);
      const contentBase64 = await fileToBase64(normalized.file);
      const res = await fetch(`/api/compose/upload?slug=${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: normalized.filename, contentBase64 }),
      });
      const data = await res.json().catch(() => null) as { filename?: string; error?: string } | null;
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      if (!data?.filename) throw new Error('Upload succeeded but no filename returned');
      onUploaded(data.filename);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp,image/heic,image/heif"
        onChange={handleChange}
        className="hidden"
        aria-label="Upload image"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="px-3 py-2 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-dark-surface text-sm text-text-dark dark:text-dark-text hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {uploading ? 'Uploading…' : 'Upload…'}
      </button>
    </>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}

function SaveIndicator({ status, onSave }: { status: SaveStatus; onSave: () => void }) {
  const base = 'text-xs px-3 py-1.5 rounded-md font-medium';
  if (status.kind === 'idle') return null;
  if (status.kind === 'unsaved') return (
    <button onClick={onSave} className={`${base} bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 hover:bg-amber-200`}>
      Unsaved — save now
    </button>
  );
  if (status.kind === 'saving') return <span className={`${base} bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400`}>Saving…</span>;
  if (status.kind === 'saved') return (
    <span className={`${base} bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300`}>
      {status.committed ? `Saved + committed ${status.time}` : `Saved ${status.time}`}
    </span>
  );
  return (
    <span role="alert" className={`${base} bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300`}>
      I couldn&apos;t save this. Your text is still here. Try again.
      <span className="block font-normal mt-0.5">{status.message}</span>
    </span>
  );
}

function StatusChip({ status }: { status: string }) {
  const s = (status || '').toLowerCase();
  const color =
    s === 'queued'  ? 'text-blue-700 dark:text-blue-300' :
    s === 'ready'   ? 'text-green-700 dark:text-green-300' :
    s === 'drafted' ? 'text-amber-700 dark:text-amber-300' :
                      'text-gray-600 dark:text-gray-400';
  return <span className={color}>{status || 'unset'}</span>;
}
