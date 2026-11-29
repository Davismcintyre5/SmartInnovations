import { AnnouncementSection } from '@/components/public/AnnouncementSection';
import { BrowseFieldsSection } from '@/components/public/BrowseFieldsSection';
import { CTASection } from '@/components/public/CTASection';
import { FAQSection } from '@/components/public/FAQSection';
import { FeaturedInnovationsSection } from '@/components/public/FeaturedInnovationsSection';
import { HelpSection } from '@/components/public/HelpSection';
import { HeroSection } from '@/components/public/HeroSection';
import { HowItWorksSection } from '@/components/public/HowItWorksSection';
import { LatestIdeasSection } from '@/components/public/LatestIdeasSection';

export default function HomePage() {
  return (
    <>
      <AnnouncementSection />
      <HeroSection />
      <FeaturedInnovationsSection />
      <BrowseFieldsSection />
      <LatestIdeasSection />
      <HowItWorksSection />
      <FAQSection />
      <HelpSection />
      <CTASection />
    </>
  );
}
