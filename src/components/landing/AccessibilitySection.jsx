import { Type, Keyboard, CheckCircle2, VolumeX } from "lucide-react";
import { useLang } from "@/lib/i18n";

const items = [
  { icon: Type, title: "access.text", desc: "access.text.desc" },
  { icon: Keyboard, title: "access.keyboard", desc: "access.keyboard.desc" },
  { icon: CheckCircle2, title: "access.feedback", desc: "access.feedback.desc" },
  { icon: VolumeX, title: "access.audio", desc: "access.audio.desc" },
];

export function AccessibilitySection() {
  const { t } = useLang();

  return (
    <section className="bg-background py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-gold">
            {t("access.eyebrow")}
          </p>
          <h2 className="mt-3 font-heading text-3xl font-medium leading-tight sm:text-[2.4rem]">
            {t("access.title")}
          </h2>
          <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
            {t("access.desc")}
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="rounded-2xl border border-border/80 bg-card p-5">
              <Icon className="h-[1.15rem] w-[1.15rem] text-primary" aria-hidden="true" strokeWidth={1.7} />
              <h3 className="mt-3 font-heading text-lg font-semibold">{t(title)}</h3>
              <p className="mt-1.5 text-[0.82rem] leading-relaxed text-muted-foreground">{t(desc)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default AccessibilitySection;