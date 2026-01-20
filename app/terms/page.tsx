import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service | BillDefender',
  description: 'Read BillDefender\'s terms of service for our medical bill analysis platform. $79 per analysis with a money-back guarantee.',
  keywords: ['terms of service', 'user agreement', 'medical bill analysis', 'service terms'],
  openGraph: {
    title: 'Terms of Service | BillDefender',
    description: 'Terms and conditions for using BillDefender\'s medical bill analysis service.',
    type: 'website',
  },
};

export default function TermsOfServicePage() {
  const sections = [
    {
      id: '1',
      title: 'Overview',
      content: (
        <p className="text-charcoal-600">
          BillDefender ("we," "us," or "our") provides a medical bill analysis service that helps
          users identify potential errors, overcharges, and savings opportunities in their medical bills.
          These Terms of Service ("Terms") govern your use of our website and services.
        </p>
      ),
    },
    {
      id: '2',
      title: 'Service Description',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">BillDefender provides:</p>
          <ul className="space-y-2 text-charcoal-600">
            <li>Analysis of uploaded medical bills to identify potential issues</li>
            <li>Comparison of charges against fair market prices</li>
            <li>Eligibility assessment for financial assistance programs</li>
            <li>Detection of potential billing errors and coding issues</li>
            <li>Generation of dispute letters and negotiation recommendations</li>
            <li>Free educational tools and resources</li>
          </ul>
        </>
      ),
    },
    {
      id: '3',
      title: 'Not Legal or Medical Advice',
      content: (
        <div className="border-l-2 border-coral-500 bg-coral-50/50 p-6">
          <p className="text-charcoal-700">
            <strong>Important:</strong> BillDefender is NOT a law firm, medical provider, or healthcare
            billing advocacy service. Our analysis and recommendations are for informational purposes only
            and do not constitute legal, medical, or financial advice. We recommend consulting with
            qualified professionals for complex disputes or legal matters.
          </p>
        </div>
      ),
    },
    {
      id: '4',
      title: 'User Responsibilities',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">By using BillDefender, you agree to:</p>
          <ul className="space-y-2 text-charcoal-600">
            <li>Provide accurate and complete information</li>
            <li>Only upload bills for which you are the patient or authorized representative</li>
            <li>Use the service for lawful purposes only</li>
            <li>Not attempt to circumvent security measures</li>
            <li>Not use automated systems to access the service without permission</li>
            <li>Keep your account credentials secure</li>
          </ul>
        </>
      ),
    },
    {
      id: '5',
      title: 'Payment and Refunds',
      content: (
        <>
          <h3 className="font-display text-lg text-charcoal-800 mt-4 mb-3">Pricing</h3>
          <p className="text-charcoal-600 mb-4">
            Our bill analysis service is priced at $79 per bill. Prices may change with notice.
          </p>

          <h3 className="font-display text-lg text-charcoal-800 mt-6 mb-3">Money-Back Guarantee</h3>
          <p className="text-charcoal-600 mb-4">
            If our analysis does not identify any potential issues, savings opportunities, or
            financial assistance eligibility, we will refund your full $79 payment. Refund requests
            must be made within 30 days of purchase.
          </p>

          <h3 className="font-display text-lg text-charcoal-800 mt-6 mb-3">Payment Processing</h3>
          <p className="text-charcoal-600">
            Payments are processed securely through Stripe. We do not store your credit card information.
          </p>
        </>
      ),
    },
    {
      id: '6',
      title: 'Intellectual Property',
      content: (
        <p className="text-charcoal-600">
          All content, features, and functionality of BillDefender — including but not limited to
          text, graphics, logos, and software — are owned by BillDefender and protected by
          intellectual property laws. You may not copy, modify, distribute, or create derivative
          works without our written permission.
        </p>
      ),
    },
    {
      id: '7',
      title: 'Limitation of Liability',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">
            To the maximum extent permitted by law:
          </p>
          <ul className="space-y-2 text-charcoal-600">
            <li>BillDefender is provided "as is" without warranties of any kind</li>
            <li>We do not guarantee any specific results or savings</li>
            <li>We are not liable for any indirect, incidental, or consequential damages</li>
            <li>Our total liability is limited to the amount you paid for the service</li>
            <li>We are not responsible for actions taken by hospitals or other parties</li>
          </ul>
        </>
      ),
    },
    {
      id: '8',
      title: 'Disclaimer of Results',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">
            While we strive to provide accurate analysis:
          </p>
          <ul className="space-y-2 text-charcoal-600">
            <li>We cannot guarantee that our analysis will result in bill reduction</li>
            <li>Savings estimates are approximations based on available data</li>
            <li>Hospital responses to disputes vary and are beyond our control</li>
            <li>Eligibility for financial assistance is determined solely by the hospital</li>
            <li>Medical coding assessments are opinions and may differ from professional auditors</li>
          </ul>
        </>
      ),
    },
    {
      id: '9',
      title: 'Indemnification',
      content: (
        <p className="text-charcoal-600">
          You agree to indemnify and hold harmless BillDefender, its officers, directors, employees,
          and agents from any claims, damages, or expenses arising from your use of the service
          or violation of these Terms.
        </p>
      ),
    },
    {
      id: '10',
      title: 'Termination',
      content: (
        <p className="text-charcoal-600">
          We may terminate or suspend your access to BillDefender at any time, without notice,
          for conduct that we believe violates these Terms or is harmful to other users or us.
          You may stop using the service at any time.
        </p>
      ),
    },
    {
      id: '11',
      title: 'Changes to Terms',
      content: (
        <p className="text-charcoal-600">
          We may modify these Terms at any time. We will notify you of material changes by
          posting the updated Terms on our website and updating the "Last updated" date.
          Your continued use of BillDefender after changes constitutes acceptance of the new Terms.
        </p>
      ),
    },
    {
      id: '12',
      title: 'Governing Law',
      content: (
        <p className="text-charcoal-600">
          These Terms are governed by and construed in accordance with the laws of the State of
          Delaware, without regard to conflict of law principles. Any disputes arising from these
          Terms or your use of BillDefender will be resolved in the courts of Delaware.
        </p>
      ),
    },
    {
      id: '13',
      title: 'Severability',
      content: (
        <p className="text-charcoal-600">
          If any provision of these Terms is found to be unenforceable, the remaining provisions
          will continue in full force and effect.
        </p>
      ),
    },
    {
      id: '14',
      title: 'Entire Agreement',
      content: (
        <p className="text-charcoal-600">
          These Terms, together with our Privacy Policy, constitute the entire agreement between
          you and BillDefender regarding your use of the service.
        </p>
      ),
    },
    {
      id: '15',
      title: 'Contact Us',
      content: (
        <>
          <p className="text-charcoal-600 mb-4">
            If you have questions about these Terms of Service, contact us at:
          </p>
          <div className="border-l-2 border-charcoal-200 pl-6 text-charcoal-600">
            <p className="font-medium">BillDefender Legal Team</p>
            <p>Email: legal@billdefender.com</p>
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
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Terms</span>
              </div>
              <h1 className="font-display text-[clamp(2rem,4vw,3.5rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Terms of<br />
                <span className="italic">service</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-lg text-charcoal-500 leading-relaxed">
                Last updated: January 2025
              </p>
            </div>
          </div>
        </section>

        {/* Important Notice Callout */}
        <section className="py-12 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="border-l-2 border-coral-500 bg-coral-50/50 p-8">
                <h3 className="font-display text-xl text-charcoal-800 mb-3">Important Notice</h3>
                <p className="text-charcoal-600 leading-relaxed">
                  By using BillDefender, you agree to these Terms of Service. Please read them carefully
                  before using our service. If you do not agree to these terms, please do not use our service.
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
                  href="/privacy"
                  className="inline-flex items-center gap-2 px-6 py-3 border border-charcoal-200 text-charcoal-700 hover:border-charcoal-400 transition-colors"
                >
                  Privacy Policy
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
