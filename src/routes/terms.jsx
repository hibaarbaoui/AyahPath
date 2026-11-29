import { translateUI } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { LegalPage } from "@/components/site/LegalPage";
export const Route = createFileRoute("/terms")({
    head: () => ({
        meta: [
            { title: translateUI("Terms of Use — AyahPath") },
            { name: "description", content: "The terms that apply when you use AyahPath to read, memorize and revise the Quran." },
        ],
    }),
    component: TermsPage,
});
function TermsPage() {
    return (<div className="min-h-screen bg-background">
      <Navbar />
      <LegalPage eyebrow="Terms" title={translateUI("Terms of Use")} intro="AyahPath is a learning aid for the Quran. These terms describe the care we ask of you in return for using it." sections={[
            {
                title: translateUI("Using AyahPath"),
                body: "You may use AyahPath for personal, non-commercial Quran learning. Keep your account credentials private and use your own account: your progress belongs to you and only you should manage it.",
            },
            {
                title: translateUI("Content and references"),
                body: "Quran text, translations, recitation and Hadith records are provided by external verified sources and keep their references. AyahPath does not issue religious rulings, and memorization or revision assessments are your own self-evaluation, not a certification.",
            },
            {
                title: "Availability",
                body: "Some content depends on external services. When a source is unavailable, AyahPath says so rather than showing incomplete or invented content.",
            },
            {
                title: "Changes",
                body: "These terms may be updated as the product develops. Continued use after an update means you accept the current version.",
            },
            {
                title: "Contact",
                body: "For anything about these terms, write to contact@ayahpath.app.",
            },
        ]}/>
      <Footer />
    </div>);
}
