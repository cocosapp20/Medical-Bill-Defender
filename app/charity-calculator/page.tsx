import type { Metadata } from 'next';
import CharityCalculator from '@/components/calculator/CharityCalculator';

export const metadata: Metadata = {
  title: 'Charity Care Calculator | BillDefender',
  description: 'Free tool to check if you qualify for hospital financial assistance. Based on 2024 Federal Poverty Level guidelines. A family of 4 earning up to $124,800 may qualify.',
  keywords: ['charity care calculator', 'hospital financial assistance', 'FPL calculator', 'medical bill help', 'free hospital care'],
  openGraph: {
    title: 'Free Charity Care Eligibility Calculator | BillDefender',
    description: 'Check if you qualify for 50-100% off your hospital bills based on your income and household size.',
    type: 'website',
  },
};

export default function CharityCalculatorPage() {
  return <CharityCalculator />;
}
