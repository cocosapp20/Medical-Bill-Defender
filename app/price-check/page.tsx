import type { Metadata } from 'next';
import PriceChecker from '@/components/price-check/PriceChecker';

export const metadata: Metadata = {
  title: 'Medical Price Check Tool | BillDefender',
  description: 'Free tool to compare your medical bill charges to typical prices. Look up CPT codes and see if you\'re being overcharged for procedures.',
  keywords: ['medical price check', 'CPT code lookup', 'medical procedure prices', 'hospital price comparison', 'medical bill overcharge'],
  openGraph: {
    title: 'Free Medical Price Comparison Tool | BillDefender',
    description: 'Compare your medical charges to typical US prices and identify potential overcharges.',
    type: 'website',
  },
};

export default function PriceCheckPage() {
  return <PriceChecker />;
}
