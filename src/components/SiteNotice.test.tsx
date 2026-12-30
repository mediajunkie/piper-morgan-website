import { renderToStaticMarkup } from 'react-dom/server';
import SiteNotice from './SiteNotice';
import { SITE_NOTICE } from '@/lib/siteNotice';

describe('SiteNotice', () => {
  it('is off in the committed config, so the live site shows nothing', () => {
    expect(SITE_NOTICE.active).toBe(false);
    expect(renderToStaticMarkup(<SiteNotice />)).toBe('');
  });

  it("shows CXO's unreachable words, with a working mailto link, when raised", () => {
    const html = renderToStaticMarkup(<SiteNotice active text={SITE_NOTICE.text} />);
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Service notice"');
    expect(html).toContain("Piper isn&#x27;t reachable right now. We know, and we&#x27;re working on it.");
    expect(html).toContain('href="mailto:support@pipermorgan.ai"');
    expect(html).toContain("If it&#x27;s still down in an hour, email ");
  });
});
