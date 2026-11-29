import { UserPlus, Target, BookMarked } from "lucide-react";
import { useLang } from "@/lib/i18n";

const steps = [
  { icon: UserPlus, title: "how.step1", desc: "how.step1.desc", n: "01" },
  { icon: Target, title: "how.step2", desc: "how.step2.desc", n: "02" },
  { icon: BookMarked, title: "how.step3", desc: "how.step3.desc", n: "03" },
];

export function HowItWorks() {
  const { t } = useLang();

  return (
    <section className="border-y border-border/70 bg-secondary/35 py-20 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-gold">
              {t("how.eyebrow")}
            </p>
            <h2 className="mt-3 max-w-md font-heading text-3xl font-medium leading-tight sm:text-[2.4rem]">
              {t("how.title")}
            </h2>
          </div>
        </div>

        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, desc, n }) => (
            <li key={n} className="relative rounded-2xl bg-card p-6 ring-1 ring-border/70">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/8 text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" strokeWidth={1.7} />
                </span>
                <span className="font-heading text-2xl font-medium text-border">{n}</span>
              </div>
              <h3 className="mt-5 font-heading text-xl font-semibold">{t(title)}</h3>
              <p className="mt-2 text-[0.85rem] leading-relaxed text-muted-foreground">{t(desc)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorks;