// Shared markdown → HTML renderer for the publish path (website issue 57).
// One module, used by scripts/publish-post.js and the compose preview, so what
// a writer previews is what publishes. markdown-it does the parsing; the house
// rules below sit on top of it:
//  - the first H1 is the post title and is stripped (it renders separately)
//  - ` -- ` becomes ` — ` (text only, never inside code)
//  - a line break inside a paragraph is <br /> (breaks: true); inside a
//    blockquote consecutive lines join with a space
//  - an image (or linked image) directly followed by an italic caption line
//    becomes <figure> with <figcaption> (a screen reader announces the caption)
//  - raw block HTML and HTML comments pass through untouched
//  - lists, tables and quotes keep the compact one-line block layout
import MarkdownIt from 'markdown-it';

function titleStrip(state) {
  const t = state.tokens;
  for (let i = 0; i < t.length; i++) {
    if (t[i].type === 'heading_open' && t[i].tag === 'h1') {
      t.splice(i, 3); // open, inline, close
      return;
    }
  }
}

function emDash(state) {
  for (const blk of state.tokens) {
    if (blk.type !== 'inline') continue;
    for (const c of blk.children) {
      if (c.type === 'text' && c.content.includes(' -- ')) c.content = c.content.replace(/ -- /g, ' — ');
    }
  }
}

// Lines inside a blockquote join with a space, not <br />.
function quoteJoin(state) {
  let depth = 0;
  for (const blk of state.tokens) {
    if (blk.type === 'blockquote_open') depth++;
    else if (blk.type === 'blockquote_close') depth--;
    else if (blk.type === 'inline' && depth > 0) {
      for (const c of blk.children) if (c.type === 'softbreak') { c.type = 'text'; c.content = ' '; }
    }
  }
}

// A line that is only bold (or only italic) at the start of a paragraph is its own
// paragraph, even with no blank line after it: "**Thanks,**" then "the team" are two
// paragraphs, as the publisher has always rendered them (issue 31 rules).
function standaloneSplit(state) {
  const t = state.tokens;
  const standalone = (k, kind) =>
    k.length >= 3 && k[0].type === `${kind}_open` && k[k.length - 1].type === `${kind}_close` &&
    !k.slice(1, -1).some(c => /^(em|strong)_/.test(c.type));
  for (let i = 0; i + 2 < t.length; i++) {
    if (t[i].type !== 'paragraph_open' || t[i + 1].type !== 'inline' || t[i + 2].type !== 'paragraph_close') continue;
    if (t[i].hidden) continue; // tight list item: leave alone
    const k = t[i + 1].children;
    const s = k.findIndex(c => c.type === 'softbreak');
    if (s <= 0) continue;
    const blank = c => c.type === 'text' && c.content === '';
    const head = k.slice(0, s).filter(c => !blank(c));
    if (!standalone(head, 'strong') && !standalone(head, 'em')) continue;
    const inl = (children, src) => { const x = new state.Token('inline', '', 0); x.children = children; x.content = src; x.level = t[i + 1].level; return x; };
    const po = () => { const x = new state.Token('paragraph_open', 'p', 1); x.level = t[i].level; x.block = true; return x; };
    const pc = () => { const x = new state.Token('paragraph_close', 'p', -1); x.level = t[i].level; x.block = true; return x; };
    t.splice(i, 3, po(), inl(head, ''), pc(), po(), inl(k.slice(s + 1).filter(c => !blank(c)), ''), pc());
    // the remainder is re-examined on the next pass of the loop (i advances to it)
  }
}

// image-only line (plain or linked) + an italic caption line directly under it
function figure(state) {
  const t = state.tokens;
  for (let i = 0; i + 2 < t.length; i++) {
    if (t[i].type !== 'paragraph_open' || t[i + 1].type !== 'inline') continue;
    const k = t[i + 1].children;
    let n = 0;
    if (k[0]?.type === 'image') n = 1;
    else if (k[0]?.type === 'link_open' && k[1]?.type === 'image' && k[2]?.type === 'link_close') n = 3;
    else continue;
    if (k[n]?.type !== 'softbreak' || k[n + 1]?.type !== 'em_open') continue;
    // the rest must be exactly one emphasis run: em_open … em_close, with no other emphasis inside
    const rest = k.slice(n + 2);
    if (rest[rest.length - 1]?.type !== 'em_close') continue;
    const inner = rest.slice(0, -1);
    if (inner.some(c => /^(em|strong)_/.test(c.type))) continue;
    const open = new state.Token('html_inline', '', 0); open.content = '<figcaption>';
    const close = new state.Token('html_inline', '', 0); close.content = '</figcaption>';
    t[i + 1].children = [...k.slice(0, n), open, ...inner, close];
    t[i].tag = 'figure';
    t[i + 2].tag = 'figure';
  }
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function createRenderer() {
  const md = new MarkdownIt({ html: true, breaks: true, linkify: false, typographer: false, xhtmlOut: true });
  md.core.ruler.push('title_strip', titleStrip);
  md.core.ruler.push('quote_join', quoteJoin);
  md.core.ruler.push('em_dash', emDash);
  md.core.ruler.push('standalone_split', standaloneSplit);
  md.core.ruler.push('figure', figure);

  const r = md.renderer.rules;
  r.softbreak = () => '<br />';
  r.hardbreak = () => '<br />';
  r.hr = () => '<hr>\n';
  // quotes in text stay as typed; only & < > are escaped
  r.text = (tokens, i) => esc(tokens[i].content);
  // fenced code: no trailing newline inside <code>, class="language-x"
  r.fence = (tokens, i) => {
    const tok = tokens[i];
    const lang = (tok.info || '').trim().split(/\s+/)[0];
    const cls = lang ? ` class="language-${esc(lang)}"` : '';
    return `<pre><code${cls}>${esc(tok.content.replace(/\n$/, ''))}</code></pre>\n`;
  };
  // compact list, table and quote layout: drop the newline the default adds after these tags
  for (const name of ['bullet_list_open', 'ordered_list_open', 'list_item_close', 'table_open', 'thead_open',
    'thead_close', 'tbody_open', 'tbody_close', 'tr_open', 'tr_close', 'th_close', 'td_close', 'blockquote_open']) {
    r[name] = (tokens, i, o, env, self) => self.renderToken(tokens, i, o).replace(/\n$/, '');
  }
  // a paragraph inside a quote closes without a newline
  const pclose = r.paragraph_close || ((tokens, i, o, env, self) => self.renderToken(tokens, i, o));
  r.paragraph_close = (tokens, i, o, env, self) => {
    const out = pclose(tokens, i, o, env, self);
    return tokens[i + 1]?.type === 'blockquote_close' ? out.replace(/\n$/, '') : out;
  };
  return md;
}

const md = createRenderer();

// An HTML comment that never closes swallows everything after it (in the parser and in a
// browser). Fail loud with the line number rather than publish a post that loses its tail.
export function assertCommentsClosed(body) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  let open = null;
  for (let i = 0; i < lines.length; i++) {
    let rest = lines[i];
    if (open === null) {
      const at = rest.indexOf('<!--');
      if (at === -1) continue;
      rest = rest.slice(at + 4);
      open = i + 1;
    }
    if (rest.includes('-->')) open = null;
  }
  if (open !== null) {
    throw new Error(`unclosed HTML comment starting on body line ${open}: add the closing "-->" (everything after it would be hidden)`);
  }
}

export function renderMarkdown(body) {
  assertCommentsClosed(body);
  return md.render(body.replace(/\r\n/g, '\n')).replace(/\n+$/, '');
}
