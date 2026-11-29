import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Compass, Eye, ShieldCheck, Feather, RefreshCw, HeartHandshake, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { useLang } from "@/lib/i18n";
export const Route = createFileRoute("/about")({
    head: () => ({
        meta: [
            { title: translateUI("About AyahPath — A companion for your daily journey with the Quran") },
            {
                name: "description",
                content: "Learn why AyahPath exists: making Quran learning more organized, accessible and consistent, with authentic sources and a calm, respectful experience.",
            },
        ],
    }),
    component: AboutPage,
});
const differences = [
    {
        icon: Compass,
        title: translateUI("Personalized Quran learning"),
        desc: "Your goals, your language and your pace shape what AyahPath puts in front of you each day.",
    },
    {
        icon: RefreshCw,
        title: translateUI("Structured memorization and revision"),
        desc: "Verses move through clear stages, and reviews return on a schedule you can see and adjust.",
    },
    {
        icon: Feather,
        title: translateUI("Quran audio and reading support"),
        desc: "Uthmani text with adjustable size, translation and verse-by-verse recitation in one calm reader.",
    },
    {
        icon: ShieldCheck,
        title: translateUI("Authentic Adhkar and Hadith resources"),
        desc: "Curated content keeps its source and reference attached. Nothing is invented or inferred.",
    },
    {
        icon: Eye,
        title: translateUI("Accessible multilingual experience"),
        desc: "Arabic, English and French, with right-to-left layouts and keyboard-first navigation.",
    },
    {
        icon: HeartHandshake,
        title: translateUI("Personal progress tracking"),
        desc: "Streaks, activity and milestones are calculated from what you actually completed.",
    },
];
const values = [
    { title: "Authenticity", desc: "Sources and references come first. Where a source gives no field, we show nothing rather than guess." },
    { title: "Accessibility", desc: "Readable text, real keyboard support and no dependence on audio or colour alone." },
    { title: "Simplicity", desc: "One clear next step at a time, without decorative clutter between you and the page." },
    { title: "Consistency", desc: "Small daily steps are honoured over bursts, and the app remembers where you stopped." },
    { title: translateUI("Respect for Islamic knowledge"), desc: "AyahPath is a learning tool. It does not issue rulings or claim religious authority." },
];
function AboutPage() {
    const { t } = useLang();
    return (<div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <section className="border-b border-border/70 bg-secondary/30 py-16 sm:py-24">
          <div className="mx-auto w-full max-w-4xl px-5 sm:px-8">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-gold"><Trans text="About"/></p>
            <h1 className="mt-4 font-heading text-4xl font-medium leading-tight sm:text-[3.4rem]"><Trans text="About AyahPath"/></h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground"><Trans text="A companion for your daily journey with the Quran."/></p>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-2 sm:py-20">
          <div className="rounded-2xl border border-border/80 bg-card p-7">
            <h2 className="font-heading text-2xl font-semibold"><Trans text="Our mission"/></h2>
            <p className="mt-3 text-[0.92rem] leading-relaxed text-muted-foreground"><Trans text="AyahPath exists to make Quran learning more organized, accessible and consistent. Many people&#xA;              begin with intention but lose their place, their rhythm or their confidence. We want the&#xA;              technology to hold that structure so attention can stay on the Quran itself."/></p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-7">
            <h2 className="font-heading text-2xl font-semibold"><Trans text="Our vision"/></h2>
            <p className="mt-3 text-[0.92rem] leading-relaxed text-muted-foreground"><Trans text="A complete digital companion for reading, memorizing, understanding and living with the Quran,&#xA;              together with the daily remembrance and Prophetic guidance that surround it, available in the&#xA;              language each person thinks in."/></p>
          </div>
        </section>

        <section className="border-y border-border/70 bg-background py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <h2 className="font-heading text-3xl font-medium sm:text-[2.4rem]"><Trans text="What makes AyahPath different?"/></h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {differences.map(({ icon: Icon, title, desc }) => (<article key={title} className="rounded-2xl border border-border/80 bg-card p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" strokeWidth={1.7}/>
                  </span>
                  <h3 className="mt-4 font-heading text-xl font-semibold">{translateUI(title)}</h3>
                  <p className="mt-2 text-[0.84rem] leading-relaxed text-muted-foreground">{translateUI(desc)}</p>
                </article>))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="font-heading text-3xl font-medium sm:text-[2.4rem]"><Trans text="Our values"/></h2>
          <ul className="mt-8 divide-y divide-border border-y border-border">
            {values.map((v, i) => (<li key={v.title} className="grid gap-2 py-5 sm:grid-cols-[3rem_1fr_1.4fr] sm:items-baseline sm:gap-6">
                <span className="font-heading text-sm text-gold">0{i + 1}</span>
                <h3 className="font-heading text-xl font-semibold">{translateUI(v.title)}</h3>
                <p className="text-[0.88rem] leading-relaxed text-muted-foreground">{translateUI(v.desc)}</p>
              </li>))}
          </ul>
        </section>

        <section className="px-5 pb-20 sm:px-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 rounded-[1.75rem] bg-primary px-8 py-12 sm:flex-row sm:items-center sm:px-12">
            <div>
              <h2 className="font-heading text-3xl font-medium text-primary-foreground"><Trans text="Start your journey"/></h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-primary-foreground/70"><Trans text="Free to begin. Your reading position, bookmarks and progress stay with your account."/></p>
            </div>
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-background px-6 py-3.5 text-sm font-semibold text-foreground">
              {t("hero.primary")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true"/>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>);
}
