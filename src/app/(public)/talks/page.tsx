import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { talks, hasTalks, formatTalkDate, KIND_LABEL } from '@/lib/talks';

const canonicalUrl = 'https://pipermorgan.ai/talks/';
const intro = 'Conference talks, panels and podcast conversations where xian has spoken.';

export const metadata: Metadata = {
  title: 'Talks and appearances | Piper Morgan',
  description: intro,
  alternates: { canonical: canonicalUrl },
  openGraph: { title: 'Talks and appearances | Piper Morgan', description: intro, url: canonicalUrl },
};

export default function TalksPage() {
  // The page does not go live empty: with no items it does not exist.
  if (!hasTalks) notFound();

  const years = Array.from(new Set(talks.map((t) => t.date.slice(0, 4))));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl md:text-5xl font-bold font-display text-text-dark dark:text-dark-text mb-4">
          Talks and appearances
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-10">{intro}</p>

        {years.map((year) => (
          <section key={year} aria-labelledby={`year-${year}`} className="mb-10">
            <h2 id={`year-${year}`} className="text-2xl font-bold text-text-dark dark:text-white mb-4">
              {year}
            </h2>
            <ul className="space-y-6">
              {talks
                .filter((t) => t.date.startsWith(year))
                .map((t) => (
                  <li key={`${t.date}-${t.title}`}>
                    <h3 className="text-xl font-semibold text-text-dark dark:text-white">
                      {t.url ? (
                        <a
                          href={t.url}
                          className="text-primary-teal-text dark:text-primary-teal hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-teal rounded"
                        >
                          {t.title}
                        </a>
                      ) : (
                        t.title
                      )}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {KIND_LABEL[t.kind]}{' '}<span aria-hidden="true">·</span>{' '}{t.venue}{t.note ? ` (${t.note})` : ''}{' '}<span aria-hidden="true">·</span>{' '}<time dateTime={t.date}>{formatTalkDate(t.date)}</time>
                    </p>
                    {t.description && <p className="mt-1 text-gray-700 dark:text-gray-300">{t.description}</p>}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
