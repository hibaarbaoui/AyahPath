import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/landing/Hero";
import { Features } from "@/components/landing/Features";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { AccessibilitySection } from "@/components/landing/AccessibilitySection";
import { FinalCta } from "@/components/landing/FinalCta";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AyahPath — Your Journey with the Quran Starts Here" },
      {
        name: "description",
        content:
          "Read, listen, memorize and revise the Holy Quran with AyahPath, a complete Quran learning companion with authentic Adhkar and Hadith.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <AccessibilitySection />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}