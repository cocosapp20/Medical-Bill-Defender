import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3006'),
  title: 'Medical Bill Defender - Stop Overpaying for Healthcare',
  description: 'Search real hospital price files. See the markup. Avoid surprise bills. Compare hospital prices and understand hidden charges before your procedure.',
  keywords: 'hospital prices, medical bills, healthcare costs, price transparency, surprise billing',
  icons: {
    icon: '/favicon.svg',
    apple: '/logo.svg',
  },
  openGraph: {
    title: 'Medical Bill Defender',
    description: 'Stop Overpaying for Healthcare. Search real hospital price files.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-slate-950 text-white antialiased`}>
        {/* Background Gradients */}
        <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-cyan-500/20 rounded-full blur-[120px]" />
          <div className="absolute bottom-[10%] right-[-5%] w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />
          <div className="absolute top-[40%] right-[20%] w-64 h-64 bg-blue-500/10 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10">
          <Providers>
            {children}
          </Providers>
        </div>
      </body>
    </html>
  )
}
