import { SITE_NOTICE } from '@/lib/siteNotice';

/** Renders the outage notice above the navigation when `SITE_NOTICE.active` is true. */
export default function SiteNotice({
  active = SITE_NOTICE.active,
  text = SITE_NOTICE.text,
}: {
  active?: boolean;
  text?: string;
}) {
  if (!active) return null;
  const parts = text.split('support@pipermorgan.ai');
  return (
    <div
      role="region"
      aria-label="Service notice"
      className="site-notice"
      style={{
        background: 'var(--notice-bg, #FEF3C7)',
        color: 'var(--notice-text, #1F2937)',
        padding: '12px 16px',
        textAlign: 'center',
        fontSize: '1rem',
        lineHeight: 1.5,
        borderBottom: '1px solid var(--notice-border, #B45309)',
      }}
    >
      <p style={{ margin: '0 auto', maxWidth: '75ch' }}>
        {parts[0]}
        {parts.length > 1 && (
          <a href="mailto:support@pipermorgan.ai" style={{ color: 'inherit', textDecoration: 'underline' }}>
            support@pipermorgan.ai
          </a>
        )}
        {parts.slice(1).join('support@pipermorgan.ai')}
      </p>
    </div>
  );
}
