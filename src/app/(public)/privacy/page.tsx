import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/lib/domain-utils';

const seoData = generateSEOMetadata(
  'Privacy Policy - Piper Morgan',
  'Privacy policy for the Piper Morgan website, newsletter, and AI-assistant connector. Learn how we collect, use, and protect your personal information.',
  { canonical: 'https://pipermorgan.ai/privacy' }
);

export const metadata: Metadata = {
  title: seoData.title,
  description: seoData.description,
  keywords: seoData.keywords,
  openGraph: seoData.openGraph,
  twitter: seoData.twitter,
  alternates: {
    canonical: seoData.canonical,
  },
};

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-white">
      <div className="site-container py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold text-text-dark mb-8">
            Privacy Policy
          </h1>
          
          <div className="prose prose-lg max-w-none space-y-8 text-text-light">
            <div className="bg-primary-teal/10 p-6 rounded-lg mb-8">
              <p className="text-text-dark font-medium mb-2">
                <strong>Last updated:</strong> December 2026
              </p>
              <p className="text-text-dark">
                This privacy policy explains how Piper Morgan collects, uses, and protects your personal information when you visit our website, subscribe to our newsletter, use Piper, or connect Piper to an AI assistant.
              </p>
            </div>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Information We Collect
              </h2>
              
              <h3 className="text-xl font-semibold text-text-dark mb-3">
                Newsletter Subscription
              </h3>
              <p>When you subscribe to our newsletter, we collect:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li><strong>Email address:</strong> Required to send you newsletter content</li>
                <li><strong>Consent timestamp:</strong> Records when you provided GDPR consent</li>
                <li><strong>Signup source:</strong> Tracks which page you subscribed from</li>
                <li><strong>IP address:</strong> Collected automatically by our email service provider</li>
              </ul>

              <h3 className="text-xl font-semibold text-text-dark mb-3">
                Website Analytics
              </h3>
              <p className="mb-4">If you accept analytics in the cookie banner, we use Google Analytics 4 with privacy-friendly settings to understand how visitors use our site:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Pages visited and time spent on site</li>
                <li>Referring websites and search terms</li>
                <li>Device and browser information</li>
                <li>General location (country/city level)</li>
              </ul>

              <p className="text-sm italic">
                Our GA4 configuration anonymizes IP addresses, disables Google signals, and turns off ad personalization. We do not use advertising networks or build user profiles for targeting purposes.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                How We Use Your Information
              </h2>
              
              <h3 className="text-xl font-semibold text-text-dark mb-3">
                Newsletter Communications
              </h3>
              <p className="mb-4">We use your email address to:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Send occasional news and updates about Piper Morgan, and, if you joined the beta waiting list, your invitation to the private beta</li>
                <li>Share methodology insights and building-in-public updates</li>
                <li>Notify you about new features or significant site updates</li>
                <li>Send double opt-in confirmation emails (required by law)</li>
              </ul>

              <h3 className="text-xl font-semibold text-text-dark mb-3">
                Website Improvement
              </h3>
              <p className="mb-6">
                When analytics is on, we&apos;ll use it to improve our content and the site.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Data Sharing and Third Parties
              </h2>
              
              <h3 className="text-xl font-semibold text-text-dark mb-3">
                Email Service Provider
              </h3>
              <p className="mb-4">
                We use <strong>Buttondown</strong> to manage our newsletter subscriptions. Buttondown is GDPR-compliant and processes your data according to their privacy policy:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Your email and consent data are stored on Buttondown's secure servers</li>
                <li>Buttondown may process data in the United States under appropriate safeguards</li>
                <li>You can review Buttondown's privacy policy at: <a href="https://buttondown.com/legal/privacy" className="text-primary-teal-text hover:underline" target="_blank" rel="noopener noreferrer">https://buttondown.com/legal/privacy</a></li>
              </ul>

              <h3 className="text-xl font-semibold text-text-dark mb-3">
                Website Hosting
              </h3>
              <p className="mb-6">
                Our website is hosted on <strong>Vercel</strong>, which may collect basic server logs including IP addresses and request information. Vercel is GDPR-compliant and you can review their privacy policy at: <a href="https://vercel.com/legal/privacy-policy" className="text-primary-teal-text hover:underline" target="_blank" rel="noopener noreferrer">Vercel Privacy Policy</a>.
              </p>

              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
                <p className="text-yellow-800">
                  <strong>Important:</strong> We never sell, rent, or share your email address with third parties for marketing purposes.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Using Piper from ChatGPT, Claude and other AI assistants
              </h2>

              <p className="mb-4">
                You can connect Piper to an AI assistant you already use, such as ChatGPT or Claude, through Piper&apos;s connector at{' '}
                <code className="text-text-dark before:content-none after:content-none">mcp.pipermorgan.ai</code>{' '}
                (built on the Model Context Protocol, &ldquo;MCP&rdquo;). Here is what that connection does and doesn&apos;t do.
              </p>

              <p className="mb-4">
                <strong>What the assistant can read.</strong> With your approval, given on a Piper sign-in page, the assistant can read:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li>Your Piper profile: organization, active projects and stated priorities.</li>
                <li>The things Piper has confirmed with you about how you work.</li>
                <li>Your open GitHub issues, read through the GitHub account you connected to Piper.</li>
              </ul>
              <p className="mb-6">
                The assistant <strong>cannot change anything</strong> in Piper through this connection, and it <strong>cannot see another person&apos;s data</strong>.
              </p>

              <p className="mb-6">
                <strong>Where your data goes.</strong> When your assistant reads from Piper, that information goes to the assistant&apos;s provider (for example OpenAI or Anthropic) as part of your conversation. From then on it&apos;s handled under <strong>that provider&apos;s</strong> privacy terms, not ours. No AI model runs on Piper&apos;s side of this connection.
              </p>

              <p className="mb-4">
                <strong>What Piper keeps about the connection.</strong>
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li>A record of each connected assistant app: the name it registers with and its sign-in callback addresses.</li>
                <li>Access credentials, <strong>stored only as one-way hashes, never in readable form</strong>. Access tokens expire after one hour. The longer-lived token that renews them expires after 30 days.</li>
                <li>When each connection was created and last used.</li>
                <li>Standard technical request logs (time, address requested, result), kept for security and troubleshooting.</li>
              </ul>
              <p className="mb-6">
                Piper <strong>does not receive your conversations</strong> with the assistant. It only receives the specific requests your assistant makes to read the items listed above.
              </p>

              <p className="mb-6">
                <strong>Turning it off.</strong> You can remove an assistant&apos;s access at any time in <strong>Settings → Connected apps</strong> in Piper. Access ends right away. Removing Piper from your assistant&apos;s own settings also stops the assistant from using it.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Your Piper account
              </h2>

              <p className="mb-4">
                When you sign up for Piper and use it, here is what we keep, where it lives, and what you can delete.
              </p>

              <p className="mb-4">
                <strong>What we store.</strong>
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Your account details: username, email address, your password (stored only as a one-way hash, never in readable form), your settings, and your answers during setup.</li>
                <li>Your conversations with Piper: each message you send and each reply. Chat messages, replies and standups are <strong>encrypted</strong> when stored.</li>
                <li>What you create or connect in Piper: reminders and to-dos, projects and linked repositories, files you upload, and what Piper learns from your documents and your work. Uploaded files are <strong>encrypted</strong> when stored.</li>
                <li>The AI provider key you add. It&apos;s stored <strong>encrypted</strong>, and it&apos;s never written to our logs.</li>
                <li>Feedback you send from the app, as you wrote it. It isn&apos;t encrypted.</li>
              </ul>

              <p className="mb-6">
                <strong>Where it lives.</strong> On our hosting provider, Fly.io, in San Jose, California. Our admin tools don&apos;t display your conversations.
              </p>

              <p className="mb-6">
                <strong>Your AI provider.</strong> Piper sends your messages to the AI provider you connected (Anthropic or OpenAI), using <strong>your own key</strong>. From then on they&apos;re handled under that provider&apos;s privacy terms. There&apos;s no shared Piper key processing your conversations.
              </p>

              <p className="mb-6">
                <strong>Logs.</strong> Our server logs don&apos;t keep the text of the messages you send to Piper. At most, they keep a scrambled fingerprint of a message. This doesn&apos;t affect your conversations, which you can still see in Piper.
              </p>

              <p className="mb-6">
                <strong>Services you connect.</strong> If you connect GitHub, Slack or Notion, Piper reads and writes there when you ask. Google Calendar is read-only (see below). For GitHub and Slack, Piper never sees your password. Piper keeps the access the service grants, encrypted. When you disconnect GitHub, Piper deletes the stored copy.
              </p>

              <p className="mb-6">
                <strong>Google Calendar.</strong> If you connect Google Calendar, Piper asks Google for read-only access to your calendar and for your Google account&apos;s email address. Piper reads your events when it answers you in chat, so it can take your time into account: your standup, questions about your schedule, and other questions such as what to work on next or what you&apos;ve done this week. It reads today&apos;s events and the past week&apos;s. It uses them only to answer you. So it doesn&apos;t ask Google again on every message, it keeps what it read for up to five minutes. Piper can&apos;t create, change or delete events.
              </p>

              <p className="mb-6">
                To write that answer, Piper sends the details of those events to the AI provider you connected, using your own key. Piper&apos;s answer is kept with your conversations. For a standup, the events it used are kept with that standup too.
              </p>

              <p className="mb-6">
                Piper doesn&apos;t sell Google user data, use it for advertising, or use it to build or train AI models. No one at Piper Morgan reads it unless you ask us to, for example for support, or unless it&apos;s needed for security or to comply with the law.
              </p>

              <p className="mb-6">
                The access Google grants is stored encrypted. When you disconnect Google Calendar in Piper, Piper revokes that access at Google and deletes its copy.
              </p>

              <p className="mb-6">
                Piper Morgan&apos;s use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-primary-teal-text hover:underline" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.
              </p>

              <p className="mb-6">
                <strong>No analytics or ad tracking in the app.</strong> The Piper app doesn&apos;t use analytics, advertising or error-reporting services.
              </p>

              <p className="mb-6">
                <strong>How long we keep it.</strong> As long as your account exists. We don&apos;t automatically delete your conversations, files or account.
              </p>

              <p className="mb-4">
                <strong>Deleting your data.</strong> In Piper you can delete files you uploaded, your AI provider key, what Piper has learned about you, and your to-dos and projects. Deleting removes them. You can unlink a repository from a project. When it&apos;s no longer linked to any project, that removes it from Piper. You can change your settings at any time, and they are removed when your account is erased.
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>Conversations.</strong> When you delete a conversation, Piper removes it right away: its messages, what Piper remembered from it, and any standup you gave in it. Anything Piper made for you in it, such as a saved document, stays in your documents. Piper&apos;s backups can still hold a copy for up to about five days after you delete. We don&apos;t use them for anything but restoring after a failure. Piper keeps a short record each time it runs a safety check on a message: what kind of check it was, whether it flagged anything, and how long the message was. When you delete a conversation, any words in that record go, and none of your words stay in it. Piper deletes these records after 90 days. A trash, where you could set things aside and empty it later, isn&apos;t planned yet.</li>
                <li><strong>Your whole account.</strong> There&apos;s no way to delete your account inside Piper yet. We plan to add one. Until then, email{' '}
                  <a href="mailto:support@pipermorgan.ai" className="text-primary-teal-text hover:underline">support@pipermorgan.ai</a>{' '}
                  and we&apos;ll delete your account and the data attached to it within 14 days. We keep only a note that your invite code was used, and when, with nothing that links it to you. If it will take longer, we&apos;ll tell you.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                The list of people invited to the beta
              </h2>

              <p className="mb-4">
                We keep a list of people who asked to hear about Piper Morgan or whom we invited to try it. It lives in Piper&apos;s own database, and only the person who runs Piper Morgan can see it. Some entries are copied by hand from our newsletter sign-up list, which stays with our newsletter provider.
              </p>

              <p className="mb-4">
                For each person it holds an email address, sometimes a name, how they came to be on the list, whether they have been invited and when, and a short note we may add by hand. It also holds a masked reminder of the invitation code we sent, never the code itself. If you have a Piper account, the list shows whether you have used Piper and on how many days. It never shows what you wrote or what Piper said.
              </p>

              <p className="mb-4">
                To be removed, email{' '}
                <a href="mailto:privacy@pipermorgan.ai" className="text-primary-teal-text hover:underline">privacy@pipermorgan.ai</a>{' '}
                and we will delete your entry. Deleting your Piper account removes it too. Our hosting provider keeps database backups for about five days, so a deleted entry can stay in a backup for up to that long before it is gone.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Your Rights (GDPR)
              </h2>
              
              <p className="mb-4">Under the General Data Protection Regulation (GDPR), you have the following rights:</p>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Access and Portability</h3>
                  <p>You can request a copy of all personal data we hold about you.</p>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Rectification</h3>
                  <p>You can ask us to correct any inaccurate personal data.</p>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Erasure ("Right to be Forgotten")</h3>
                  <p>You can request that we delete your personal data.</p>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Withdraw Consent</h3>
                  <p>You can withdraw your consent at any time by unsubscribing from our newsletter.</p>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Object to Processing</h3>
                  <p>You can object to how we process your data for marketing purposes.</p>
                </div>
              </div>

              <div className="bg-primary-teal/10 p-4 rounded-lg mt-6">
                <p className="text-text-dark">
                  <strong>To exercise any of these rights:</strong> Contact us at{' '}
                  <a href="mailto:privacy@pipermorgan.ai" className="text-primary-teal-text hover:underline">
                    privacy@pipermorgan.ai
                  </a>{' '}
                  or use the unsubscribe link in any newsletter email.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Data Security
              </h2>
              
              <p className="mb-4">We implement appropriate security measures to protect your personal information:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>All data transmission is encrypted using HTTPS</li>
                <li>Email data is stored with Buttondown using industry-standard encryption</li>
                <li>We regularly review and update our security practices</li>
                <li>We limit access to personal data to authorized personnel only</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Data Retention
              </h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Newsletter Data</h3>
                  <p>We retain your email address and consent data until you unsubscribe or request deletion.</p>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Analytics Data</h3>
                  <p>Google Analytics deletes the data about each visit to this site after 2 months, and the data tied to a returning visitor 2 months after their last visit. Its standard summary reports, such as visits per page, are aggregate counts and aren&apos;t affected by that setting.</p>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold text-text-dark">Legal Requirements</h3>
                  <p>We may retain certain data if required by law or to resolve disputes.</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Cookies and Tracking
              </h2>
              
              <p className="mb-4">Our website can set these cookies:</p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li><strong>Analytics cookies:</strong> only if you accept them. Then Google Analytics 4 sets two cookies, _ga and _ga_SVPLRHEEBP. They count visits and tell a returning visitor from a new one, and they last about 400 days. If you turn analytics off later, we remove them from your browser. We don&apos;t use them for advertising.</li>
                <li><strong>Your choice:</strong> We remember your choice in your browser, not in a cookie, and it holds only your answer. You can change it at any time with the Cookie choices link at the bottom of every page. If your browser sends a Global Privacy Control signal, we treat it as a decline until you choose otherwise. If you then accept, your choice stands. Until you accept, Google Analytics isn&apos;t loaded. Your browser also keeps your light or dark display setting. Neither is sent to us.</li>
                <li><strong>No advertising cookies:</strong> We don&apos;t use cookies for advertising or to follow you across other sites.</li>
                <li><strong>No advertising trackers:</strong> We don&apos;t embed social media widgets or advertising networks.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                International Data Transfers
              </h2>
              
              <p className="mb-4">
                Your data may be processed in the United States by our service providers (Buttondown, Vercel, and Google if you accept analytics). These providers comply with appropriate data protection safeguards:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Standard Contractual Clauses (SCCs) for GDPR compliance</li>
                <li>Industry-standard security and privacy practices</li>
                <li>Regular privacy and security audits</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Children's Privacy
              </h2>
              
              <p className="mb-6">
                Our website and newsletter are not intended for children under 16 years of age. We do not knowingly collect personal information from children under 16. If you believe we have collected information from a child under 16, please contact us immediately.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Changes to This Policy
              </h2>
              
              <p className="mb-6">
                We may update this privacy policy to reflect changes in our practices or legal requirements. When we make significant changes, we will:
              </p>
              <ul className="list-disc pl-6 space-y-2 mb-6">
                <li>Update the "Last updated" date at the top of this policy</li>
                <li>Notify newsletter subscribers of significant changes</li>
                <li>Post the updated policy on our website</li>
              </ul>
            </section>

            <section className="bg-gray-50 p-6 rounded-lg">
              <h2 className="text-2xl font-semibold text-text-dark mb-4">
                Contact Us
              </h2>
              
              <p className="mb-4">
                If you have questions about this privacy policy or how we handle your personal information, please contact us:
              </p>
              
              <div className="space-y-2">
                <p><strong>Email:</strong> <a href="mailto:privacy@pipermorgan.ai" className="text-primary-teal-text hover:underline">privacy@pipermorgan.ai</a></p>
                <p><strong>Website:</strong> <a href="https://pipermorgan.ai" className="text-primary-teal-text hover:underline">https://pipermorgan.ai</a></p>
                <p><strong>Response Time:</strong> We aim to respond to privacy questions within 7 business days, and we&apos;ll tell you if it will take longer.</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}