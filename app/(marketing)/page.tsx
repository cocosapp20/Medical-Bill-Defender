// Medical Bill Defender - Landing Page
// Warm, human-centered design for people under financial stress

import { Hero } from '@/components/marketing/Hero';
import { ProblemSection } from '@/components/marketing/ProblemSection';
import { HowItWorks } from '@/components/marketing/HowItWorks';
import { FiveFilters } from '@/components/marketing/FiveFilters';
import { FreeTools } from '@/components/marketing/FreeTools';
import { Testimonials } from '@/components/marketing/Testimonials';
import { Pricing } from '@/components/marketing/Pricing';
import { FAQ } from '@/components/marketing/FAQ';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { Footer } from '@/components/marketing/Footer';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-cream-50 text-charcoal overflow-x-hidden">
      <Hero />
      <ProblemSection />
      <HowItWorks />
      <FiveFilters />
      <FreeTools />
      <Testimonials />
      <Pricing />
      <FAQ />
      <FinalCTA />
      <Footer />
    </main>
  );
}
