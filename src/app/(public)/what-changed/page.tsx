import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { entries, hasEntries } from '@/lib/whatChanged';
import { formatTalkDate } from '@/lib/talks';

const canonicalUrl = 'https://pipermorgan.ai/what-changed/';
const intro = 'What has changed in Piper, newest first.';
// CXO's wording (12-15), before the first entry; the release-notes sentence is Comms' (12-26), passed by CXO, linked on "Release notes".
const scope =
  'These notes cover the Piper Morgan beta we run for you. If you run your own copy, it may not have every change listed here.';

const releaseNotesUrl = 'https://github.com/mediajunkie/piper-morgan-product/releases';

export const metadata: Metadata = {
  title: 'What changed | Piper Morgan',
  description: intro,
  alternates: { canonical: canonicalUrl },
  openGraph: { title: 'What changed | Piper Morgan', description: intro, url: canonicalUrl },
};

export default function WhatChangedPage() {
  // The page does not go live empty: with no approved entry it does not exist.
  if (!hasEntries) notFound();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl md:text-5xl font-bold font-display text-text-dark dark:text-dark-text mb-4">
          What changed
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">{intro}</p>
        <p className="text-gray-700 dark:text-gray-300 mb-10">
          {scope}{' '}
          <a
            href={releaseNotesUrl}
            className="text-primary-teal-text hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Release notes
          </a>{' '}
          for your own copy are on GitHub.
        </p>

        {entries.map((entry) => (
          <section key={entry.date} aria-labelledby={`entry-${entry.date}`} className="mb-10">
            <h2 id={`entry-${entry.date}`} className="text-2xl font-bold text-text-dark dark:text-white mb-2">
              <time dateTime={entry.date}>{formatTalkDate(entry.date)}</time>
            </h2>
            {entry.lead && <p className="mb-3 text-gray-700 dark:text-gray-300">{entry.lead}</p>}
            <ul className="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300">
              {entry.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
