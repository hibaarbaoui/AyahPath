import {
  BookOpen,
  Headphones,
  Brain,
  CalendarCheck,
  Lightbulb,
  Sparkles,
  Library,
  Route,
} from "lucide-react";
import { useLang } from "@/lib/i18n";

const items = [
  { icon: BookOpen, title: "feature.reading", desc: "feature.reading.desc" },
  { icon: Headphones, title: "feature.listen", desc: "feature.listen.desc" },
  { icon: Brain, title: "feature.memorize", desc: "feature.memorize.desc" },
  { icon: CalendarCheck, title: "feature.revision", desc: "feature.revision.desc" },
  { icon: Lightbulb, title: "feature.understand", desc: "feature.understand.desc" },
  { icon: Sparkles, title: "feature.adhkar", desc: "feature.adhkar.desc" },
  { icon: Library, title: "feature.hadith", desc: "feature.hadith.desc" },
  { icon: Route, title: "feature.journey", desc: "feature.journey.desc" },
];

export function Features() {
  const { t } = useLang();

  return (
    <section id="features" className="scroll-mt-20 bg-background py-20 sm:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-gold">
            {t("features.eyebrow")}
          </p>
          <h2 className="mt-3 font-heading text-3xl font-medium leading-tight sm:text-[2.6rem]">
            {t("features.title")}
          </h2>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-muted-foreground">
            {t("features.subtitle")}
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, desc }) => (
            <article
              key={title}
              className="group rounded-2xl border border-border/80 bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" strokeWidth={1.6} />
              </span>
              <h3 className="mt-4 font-heading text-xl font-semibold leading-snug">{t(title)}</h3>
              <p className="mt-2 text-[0.83rem] leading-relaxed text-muted-foreground">{t(desc)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Features;