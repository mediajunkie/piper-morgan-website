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
  return (
    <div
      role="region"
      aria-label="Service notice"
      className="site-notice"
      style={{
        background: '#FEF3C7',
        color: '#1F2937',
        padding: '12px 16px',
        textAlign: 'center',
        fontSize: '1rem',
        lineHeight: 1.5,
        borderBottom: '1px solid #B45309',
      }}
    >
      <p style={{ margin: '0 auto', maxWidth: '75ch', color: 'inherit' }}>{text}</p>
    </div>
  );
}
