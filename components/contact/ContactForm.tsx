'use client';

// Contact Form Component - Editorial Style
// Full-page contact form with editorial layout

import { useState } from 'react';
import Link from 'next/link';

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSubmitting(false);
    setIsSubmitted(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const contactMethods = [
    {
      num: '01',
      label: 'General Inquiries',
      value: 'hello@billdefender.com',
      href: 'mailto:hello@billdefender.com',
      description: 'Questions about our service',
    },
    {
      num: '02',
      label: 'Customer Support',
      value: 'support@billdefender.com',
      href: 'mailto:support@billdefender.com',
      description: 'Help with your analysis',
    },
    {
      num: '03',
      label: 'Press & Media',
      value: 'press@billdefender.com',
      href: 'mailto:press@billdefender.com',
      description: 'Media inquiries only',
    },
  ];

  const quickLinks = [
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'Pricing', href: '/#pricing' },
    { label: 'FAQ', href: '/#faq' },
    { label: 'Privacy Policy', href: '/privacy' },
  ];

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Navigation */}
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
        {/* Hero Section */}
        <section className="py-24 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Contact
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Get In Touch</span>
              </div>
              <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Have a<br />
                <span className="italic">question?</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-xl text-charcoal-500 leading-relaxed">
                We're here to help with your medical bill questions. Our team typically responds within 24 hours on business days.
              </p>
            </div>
          </div>
        </section>

        {/* Contact Methods */}
        <section className="py-12 border-b border-charcoal-100">
          <div className="grid md:grid-cols-3 gap-px bg-charcoal-100">
            {contactMethods.map((method) => (
              <div key={method.num} className="bg-cream-50 p-6 md:p-8">
                <span className="font-display text-3xl text-charcoal-200 block mb-4">{method.num}</span>
                <span className="text-[0.65rem] uppercase tracking-wide text-charcoal-400 block mb-2">
                  {method.label}
                </span>
                <a
                  href={method.href}
                  className="font-display text-lg text-charcoal-800 hover:text-coral-600 transition-colors block mb-2"
                >
                  {method.value}
                </a>
                <p className="text-sm text-charcoal-400">{method.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Main Content */}
        <section className="py-20">
          <div className="grid lg:grid-cols-12 gap-12">
            {/* Sidebar */}
            <div className="lg:col-span-4 space-y-8">
              {/* Response Time */}
              <div className="border-l-2 border-sage-500 bg-sage-50/50 p-6">
                <span className="text-[0.65rem] uppercase tracking-wide text-sage-600 block mb-2">
                  Response Time
                </span>
                <p className="font-display text-xl text-charcoal-800 mb-2">Within 24 hours</p>
                <p className="text-sm text-charcoal-500">
                  On business days (Monday - Friday)
                </p>
              </div>

              {/* Office Hours */}
              <div className="border border-charcoal-100 bg-white p-6">
                <h3 className="font-display text-lg text-charcoal-800 mb-4">Office Hours</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-charcoal-500">Monday - Friday</span>
                    <span className="text-charcoal-800">9am - 6pm ET</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-charcoal-500">Saturday</span>
                    <span className="text-charcoal-800">10am - 2pm ET</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-charcoal-500">Sunday</span>
                    <span className="text-charcoal-400">Closed</span>
                  </div>
                </div>
              </div>

              {/* Quick Links */}
              <div className="border border-charcoal-100 bg-white p-6">
                <h3 className="font-display text-lg text-charcoal-800 mb-4">Quick Links</h3>
                <div className="space-y-3">
                  {quickLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="flex items-center justify-between text-sm text-charcoal-600 hover:text-coral-600 transition-colors group"
                    >
                      <span>{link.label}</span>
                      <svg className="w-4 h-4 text-charcoal-300 group-hover:text-coral-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Urgent Help */}
              <div className="border-l-2 border-coral-500 bg-coral-50/50 p-6">
                <h3 className="font-display text-lg text-charcoal-800 mb-2">Need Urgent Help?</h3>
                <p className="text-sm text-charcoal-600 mb-4">
                  If you have an urgent billing issue or deadline, please mention it in your subject line and we'll prioritize your request.
                </p>
              </div>
            </div>

            {/* Form */}
            <div className="lg:col-span-8">
              <div className="border border-charcoal-100 bg-white">
                {/* Form Header */}
                <div className="p-6 md:p-8 border-b border-charcoal-100">
                  <div className="flex items-center gap-4">
                    <span className="font-display text-3xl text-charcoal-200">04</span>
                    <div>
                      <h2 className="font-display text-xl text-charcoal-800">Send a Message</h2>
                      <p className="text-sm text-charcoal-500">Fill out the form and we'll get back to you</p>
                    </div>
                  </div>
                </div>

                {/* Form Content */}
                <div className="p-6 md:p-8">
                  {isSubmitted ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-6 border-2 border-sage-500 flex items-center justify-center">
                        <svg className="w-8 h-8 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <h3 className="font-display text-2xl text-charcoal-800 mb-4">Message Sent</h3>
                      <p className="text-charcoal-500 mb-8 max-w-md mx-auto">
                        Thanks for reaching out. We'll get back to you within 24 hours at the email address you provided.
                      </p>
                      <button
                        onClick={() => {
                          setIsSubmitted(false);
                          setFormData({ name: '', email: '', subject: '', message: '' });
                        }}
                        className="inline-flex items-center gap-2 text-coral-600 hover:text-coral-700 font-medium transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                        </svg>
                        Send another message
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-8">
                      {/* Name & Email Row */}
                      <div className="grid sm:grid-cols-2 gap-6">
                        <div>
                          <label htmlFor="name" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                            Your Name *
                          </label>
                          <input
                            type="text"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                            placeholder="John Smith"
                            className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                          />
                        </div>
                        <div>
                          <label htmlFor="email" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            placeholder="you@example.com"
                            className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                          />
                        </div>
                      </div>

                      {/* Subject */}
                      <div>
                        <label htmlFor="subject" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                          Subject *
                        </label>
                        <select
                          id="subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleChange}
                          required
                          className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                        >
                          <option value="">Select a topic</option>
                          <option value="general">General Inquiry</option>
                          <option value="support">Help with My Analysis</option>
                          <option value="billing">Billing Question</option>
                          <option value="refund">Refund Request</option>
                          <option value="partnership">Partnership Opportunity</option>
                          <option value="press">Press Inquiry</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      {/* Message */}
                      <div>
                        <label htmlFor="message" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                          Message *
                        </label>
                        <textarea
                          id="message"
                          name="message"
                          value={formData.message}
                          onChange={handleChange}
                          required
                          rows={5}
                          placeholder="How can we help you?"
                          className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors resize-none"
                        />
                      </div>

                      {/* Privacy Note */}
                      <p className="text-xs text-charcoal-400">
                        By submitting this form, you agree to our{' '}
                        <Link href="/privacy" className="text-charcoal-600 hover:text-coral-600 underline">
                          Privacy Policy
                        </Link>
                        . We'll never share your information with third parties.
                      </p>

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                      >
                        {isSubmitting ? (
                          <>
                            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Sending...
                          </>
                        ) : (
                          <>
                            Send Message
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                            </svg>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Common Questions Section */}
        <section className="py-16 border-t border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Common Questions</span>
              </div>
              <h2 className="font-display text-2xl text-charcoal-800">Before you reach out</h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                q: 'How long does analysis take?',
                a: 'Most analyses are completed within 2-3 minutes. You\'ll receive an email when your report is ready.',
              },
              {
                q: 'What if no savings are found?',
                a: 'We offer a full money-back guarantee. If we don\'t find any issues or savings opportunities, you\'ll receive a complete refund.',
              },
              {
                q: 'Can I get a refund?',
                a: 'Yes, if you\'re not satisfied or we don\'t find savings, contact us within 30 days for a full refund.',
              },
              {
                q: 'Is my information secure?',
                a: 'Absolutely. We use bank-level encryption and never share your data with third parties. See our Privacy Policy for details.',
              },
              {
                q: 'Do you offer phone support?',
                a: 'We currently provide support via email only, which allows us to keep our service affordable while maintaining quality.',
              },
              {
                q: 'Can you help with old bills?',
                a: 'Yes, we can analyze bills up to 2 years old. However, disputing older bills may be more challenging.',
              },
            ].map((item, i) => (
              <div key={i} className="border border-charcoal-100 bg-white p-6">
                <span className="font-display text-2xl text-charcoal-200 block mb-3">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-lg text-charcoal-800 mb-2">{item.q}</h3>
                <p className="text-sm text-charcoal-500">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-charcoal-100 mt-12">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-charcoal-400">
              &copy; {new Date().getFullYear()} BillDefender. All rights reserved.
            </p>
            <div className="flex gap-6 text-sm">
              <Link href="/privacy" className="text-charcoal-400 hover:text-charcoal-600 transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="text-charcoal-400 hover:text-charcoal-600 transition-colors">
                Terms
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
