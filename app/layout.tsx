import type { Metadata } from 'next';
import { Inter, Playfair_Display, DM_Sans } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BillDefender - Fight Unfair Medical Bills',
  description:
    'Upload your medical bill and get a complete analysis with dispute letter ready to send. Find billing errors, check charity eligibility, and fight back.',
  keywords: [
    'medical bill',
    'hospital bill',
    'bill dispute',
    'medical debt',
    'charity care',
    'no surprises act',
    'billing errors',
    'medical bill help',
  ],
  authors: [{ name: 'BillDefender' }],
  openGraph: {
    title: 'BillDefender - Fight Unfair Medical Bills',
    description:
      'Upload your medical bill. Get a complete analysis. Send your dispute letter. Average savings: $4,200.',
    url: 'https://billdefender.com',
    siteName: 'BillDefender',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BillDefender - Fight Unfair Medical Bills',
    description:
      'Upload your medical bill. Get a complete analysis. Send your dispute letter. Average savings: $4,200.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable} ${inter.variable}`}>
      <body className="font-body antialiased">{children}</body>
    </html>
  );
}
