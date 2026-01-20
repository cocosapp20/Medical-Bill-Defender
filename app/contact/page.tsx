import type { Metadata } from 'next';
import ContactForm from '@/components/contact/ContactForm';

export const metadata: Metadata = {
  title: 'Contact Us | BillDefender',
  description: 'Get in touch with BillDefender. We\'re here to help with questions about your medical bill analysis, refunds, or general inquiries.',
  keywords: ['contact', 'support', 'help', 'medical bill help', 'customer service'],
  openGraph: {
    title: 'Contact BillDefender',
    description: 'Have a question about your medical bill? We\'re here to help.',
    type: 'website',
  },
};

export default function ContactPage() {
  return <ContactForm />;
}
