import { HomeHero } from "@/components/railway/HomeHero";
import { PopularRoutes } from "@/components/railway/PopularRoutes";
import { HomeBenefits } from "@/components/railway/HomeBenefits";
import { HowItWorks } from "@/components/railway/HowItWorks";
import { HomeFaq } from "@/components/railway/HomeFaq";
import { SiteFooter } from "@/components/layout/SiteFooter";

export default function Home() {
  return (
    <>
      <a href="#main-content" className="sr-only z-50 rounded-md bg-card p-4 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
      <main id="main-content" className="flex-1" tabIndex={-1}>
        <HomeHero />
        <div className="mx-auto max-w-6xl space-y-16 px-4 pt-8 pb-16 sm:px-6 md:space-y-20 md:pt-12 md:pb-20">
          <PopularRoutes />
          <HomeBenefits />
        </div>
        <HowItWorks />
        <div className="mx-auto max-w-6xl px-4 pt-16 pb-8 sm:px-6 md:pt-20 md:pb-12">
          <HomeFaq />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
