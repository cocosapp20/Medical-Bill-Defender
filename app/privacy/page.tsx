import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy | BillDefender',
  description: 'Learn how BillDefender protects your medical bill data with bank-level encryption and HIPAA-aligned security practices. We never sell your data.',
  keywords: ['privacy policy', 'data protection', 'HIPAA', 'medical data security', 'encryption'],
  openGraph: {
    title: 'Privacy Policy | BillDefender',
    description: 'Your privacy matters. Learn how we protect your sensitive medical and financial information.',
    type: 'website',
  },
};

export default function PrivacyPolicyPage() {
  const sections = [
    {
      id: '1',
      title: 'Information We Collect',
      content: (
        <>
          <h3 className="font-display text-lg text-charcoal-800 mt-6 mb-3">Information You Provide</h3>
          <ul className="space-y-2 text-charcoal-600">
            <li><strong>Medical Bills:</strong> Images or PDFs of medical bills you upload for analysis</li>
            <li><strong>Personal Information:</strong> Name, email address, and contact information</li>
            <li><strong>Financial Information:</strong> Household income and size (for charity care eligibility)</li>
            <li><strong>Payment Information:</strong> Credit card details processed securely through Stripe</li>
          </ul>

          <h3 className="font-display text-lg text-charcoal-800 mt-6 mb-3">Information Collected Automatically</h3>
          <ul className="space-y-2 text-charcoal-600">
            <li><strong>Usage Data:</strong> Pages visited, time spent, and features used</li>
            <li><strong>Device Information:</strong> Browser type, operating system, and device identifiers</li>
            <li><strong>Log Data:</strong> IP address, access times, and referring URLs</li>
          </ul>
        </>
      ),
    },
    {
      id: '2',
      title: 'How We Use Your Information',
      content: (
        <ul className="space-y-2 text-charcoal-600">
          <li>To analyze your medical bills and identify potential savings</li>
          <li>To check your eligibility for financial assistance programs</li>
          <li>To generate dispute letters and recommendations</li>
          <li>To process payments and provide customer support</li>
          <li>To improve our services and develop new features</li>
          <li>To send you important updates about your analysis</li>
        </ul>
      ),
    },
    {
      id: '3',
      title: 'HIPAA Compliance',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">
            While BillDefender is not a covered entity under HIPAA, we voluntarily follow HIPAA-aligned
            security practices to protect your health information:
          </p>
          <ul className="space-y-2 text-charcoal-600">
            <li>All data is encrypted in transit (TLS 1.3) and at rest (AES-256)</li>
            <li>Access to customer data is strictly limited and logged</li>
            <li>We conduct regular security assessments and audits</li>
            <li>Staff undergo privacy and security training</li>
            <li>We maintain incident response procedures</li>
          </ul>
        </>
      ),
    },
    {
      id: '4',
      title: 'Data Sharing',
      content: (
        <>
          <p className="text-charcoal-600 font-medium mb-4">We do NOT sell your personal information.</p>
          <p className="text-charcoal-600 mb-4">We may share your information only with:</p>
          <ul className="space-y-2 text-charcoal-600">
            <li><strong>Service Providers:</strong> Companies that help us operate (e.g., cloud hosting, payment processing)</li>
            <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
            <li><strong>With Your Consent:</strong> When you explicitly authorize sharing</li>
          </ul>
        </>
      ),
    },
    {
      id: '5',
      title: 'Data Retention',
      content: (
        <ul className="space-y-2 text-charcoal-600">
          <li>Uploaded bills and analysis results are retained for 2 years</li>
          <li>Account information is retained while your account is active</li>
          <li>You may request deletion of your data at any time</li>
          <li>Some data may be retained as required by law</li>
        </ul>
      ),
    },
    {
      id: '6',
      title: 'Your Rights',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">You have the right to:</p>
          <ul className="space-y-2 text-charcoal-600 mb-4">
            <li><strong>Access:</strong> Request a copy of your personal data</li>
            <li><strong>Correction:</strong> Request correction of inaccurate data</li>
            <li><strong>Deletion:</strong> Request deletion of your data</li>
            <li><strong>Portability:</strong> Request your data in a portable format</li>
            <li><strong>Opt-out:</strong> Unsubscribe from marketing communications</li>
          </ul>
          <p className="text-charcoal-600">
            To exercise these rights, contact us at privacy@billdefender.com.
          </p>
        </>
      ),
    },
    {
      id: '7',
      title: 'Security',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">
            We implement industry-standard security measures including:
          </p>
          <ul className="space-y-2 text-charcoal-600">
            <li>256-bit SSL/TLS encryption for all data transmission</li>
            <li>AES-256 encryption for data at rest</li>
            <li>Multi-factor authentication for internal systems</li>
            <li>Regular penetration testing and security audits</li>
            <li>SOC 2 Type II compliant infrastructure</li>
          </ul>
        </>
      ),
    },
    {
      id: '8',
      title: 'Cookies',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">
            We use cookies and similar technologies to:
          </p>
          <ul className="space-y-2 text-charcoal-600 mb-4">
            <li>Keep you logged in</li>
            <li>Remember your preferences</li>
            <li>Analyze site usage and performance</li>
            <li>Provide personalized content</li>
          </ul>
          <p className="text-charcoal-600">
            You can control cookies through your browser settings.
          </p>
        </>
      ),
    },
    {
      id: '9',
      title: "Children's Privacy",
      content: (
        <p className="text-charcoal-600">
          BillDefender is not intended for use by individuals under 18 years of age. We do not
          knowingly collect information from children.
        </p>
      ),
    },
    {
      id: '10',
      title: 'Changes to This Policy',
      content: (
        <p className="text-charcoal-600">
          We may update this policy from time to time. We will notify you of significant changes
          by email or through a notice on our website. Your continued use of BillDefender after
          changes constitutes acceptance of the updated policy.
        </p>
      ),
    },
    {
      id: '11',
      title: 'Contact Us',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">
            If you have questions about this Privacy Policy or our data practices, contact us at:
          </p>
          <div className="border-l-2 border-charcoal-200 pl-6 text-charcoal-600">
            <p className="font-medium">BillDefender Privacy Team</p>
            <p>Email: privacy@billdefender.com</p>
          </div>
        </>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Navigation - editorial style */}
      <nav className="border-b border-charcoal-100 bg-cream-50">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="font-display text-2xl text-charcoal-800 tracking-tight">
              BillDefender
            </Link>
            <Link
              href="/"
              className="flex items-center gap-2 text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Hero - editorial style */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Legal
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Privacy</span>
              </div>
              <h1 className="font-display text-[clamp(2rem,4vw,3.5rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Privacy<br />
                <span className="italic">policy</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-lg text-charcoal-500 leading-relaxed">
                Last updated: January 2025
              </p>
            </div>
          </div>
        </section>

        {/* Commitment Callout */}
        <section className="py-12 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="border-l-2 border-teal-500 bg-teal-50/50 p-8">
                <h3 className="font-display text-xl text-charcoal-800 mb-3">Our Commitment to Your Privacy</h3>
                <p className="text-charcoal-600 leading-relaxed">
                  We understand that medical bills contain sensitive personal and financial information.
                  We take your privacy seriously and are committed to protecting your data. This policy
                  explains how we collect, use, and safeguard your information.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Content Sections */}
        <section className="py-12">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="space-y-12">
                {sections.map((section) => (
                  <div key={section.id} className="border-b border-charcoal-100 pb-12 last:border-b-0">
                    <div className="flex items-start gap-6">
                      <span className="font-display text-3xl text-charcoal-200 flex-shrink-0">
                        {section.id.padStart(2, '0')}
                      </span>
                      <div className="flex-1">
                        <h2 className="font-display text-xl text-charcoal-800 mb-4">{section.title}</h2>
                        {section.content}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Related Links */}
        <section className="py-16 border-t border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-charcoal-300"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-charcoal-400">Related</span>
              </div>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/terms"
                  className="inline-flex items-center gap-2 px-6 py-3 border border-charcoal-200 text-charcoal-700 hover:border-charcoal-400 transition-colors"
                >
                  Terms of Service
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-charcoal-800 text-cream-50 hover:bg-charcoal-900 transition-colors"
                >
                  Back to Home
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer - minimal */}
      <footer className="border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          &copy; {new Date().getFullYear()} BillDefender. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
