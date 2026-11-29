import { translateUI } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { LegalPage } from "@/components/site/LegalPage";
export const Route = createFileRoute("/privacy")({
    head: () => ({
        meta: [
            { title: translateUI("Privacy Policy — AyahPath") },
            { name: "description", content: "What AyahPath stores, why it stores it, and how your learning data stays private." },
        ],
    }),
    component: PrivacyPage,
});
function PrivacyPage() {
    return (<div className="min-h-screen bg-background">
      <Navbar />
      <LegalPage eyebrow="Privacy" title={translateUI("Privacy Policy")} intro="Your Quran learning record is personal. This page explains what AyahPath keeps and what it never does with it." sections={[
            {
                title: translateUI("What we store"),
                body: "Your account details (name, email and language preference), your learning settings, reading position, bookmarks, collections, memorization and revision records, saved favourites and reminder preferences. These records belong to your account and are only readable by you and, for support and moderation, platform administrators.",
            },
            {
                title: translateUI("What we do not store"),
                body: "AyahPath never stores passwords in readable form and never keeps payment card details. We do not sell learning data, and we do not share your private progress with other users.",
            },
            {
                title: translateUI("Quran and Hadith content"),
                body: "Verse text, translations, recitation audio and Hadith records are requested from verified external sources at the moment you view them. Those requests contain the surah or book you asked for, not your identity.",
            },
            {
                title: translateUI("Your choices"),
                body: "You can change your language, appearance and accessibility preferences at any time in Settings. Deleting a bookmark, collection or memorization record removes it from your account immediately.",
            },
            {
                title: "Contact",
                body: "Questions about this policy can be sent to contact@ayahpath.app.",
            },
        ]}/>
      <Footer />
    </div>);
}
