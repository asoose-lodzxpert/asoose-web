import { Hero } from "@/components/landing/Hero";
import { Services } from "@/components/landing/Services";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Features } from "@/components/landing/Features";
import { Partners } from "@/components/landing/Partners";
import { FAQ } from "@/components/landing/FAQ";
import { DownloadCTA } from "@/components/landing/DownloadCTA";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Services />
      <HowItWorks />
      <Features />
      <Partners />
      <FAQ />
      <DownloadCTA />
    </>
  );
}
