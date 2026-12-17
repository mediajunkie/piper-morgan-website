/**
 * A post page already has one h1: the post title in the page header.
 * Some stored post bodies use h1 for their section headings (the drafts use a single # on purpose,
 * so the levels survive a LinkedIn paste). When a body holds any h1, shift every body heading
 * down one level (h1 to h2, h2 to h3, and so on, stopping at h6) so the page keeps one h1 and the
 * body's own structure stays intact. Bodies with no h1 are left alone. Stored HTML is not changed.
 */
export function shiftBodyHeadings(html: string): string {
  if (!/<h1[\s>]/i.test(html)) return html;
  return html.replace(/<(\/?)h([1-6])(?=[\s>])/gi, (_m, slash: string, level: string) => {
    const next = Math.min(Number(level) + 1, 6);
    return `<${slash}h${next}`;
  });
}
