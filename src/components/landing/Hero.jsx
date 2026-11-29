import { Link } from "@tanstack/react-router";
import { ArrowRight, PlayCircle } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useAuth } from "@/lib/AuthContext";

const verse = {
  arabic: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
  translation: "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
  reference: "Al-Fatihah · 1:1 · Sahih International",
};

export function Hero() {
  const { t } = useLang();
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative overflow-hidden">
      <div className="hero-pattern">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-28 lg:pt-24">
          <div className="fade-up" style={{ color: "#f7f2e7" }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-[0.68rem] uppercase tracking-[0.2em] text-white/75">
              <span className="h-1 w-1 rounded-full" style={{ background: "#e4c07a" }} />
              {t("hero.eyebrow")}
            </span>

            <h1 className="mt-6 max-w-[16ch] font-heading text-[2.6rem] font-medium leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.1rem]">
              {t("hero.title")}
            </h1>

            <p className="mt-6 max-w-lg text-[0.98rem] leading-relaxed text-white/72">
              {t("hero.desc")}
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to={isAuthenticated ? "/dashboard" : "/register"}
                className="group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-transform duration-300 hover:-translate-y-0.5"
                style={{ background: "#f7f2e7", color: "#12362b" }}
              >
                {isAuthenticated ? t("nav.dashboard") : t("hero.primary")}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                {t("hero.secondary")}
              </a>
            </div>

            <dl className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-white/12 pt-6">
              {[
                ["114", t("hero.statSurahs")],
                ["6,236", t("hero.statAyahs")],
                ["3", t("hero.statLanguages")],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-heading text-2xl font-medium" style={{ color: "#e4c07a" }}>
                    {value}
                  </dt>
                  <dd className="mt-0.5 text-[0.7rem] uppercase tracking-[0.16em] text-white/55">
                    {label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <div className="arch-mask relative overflow-hidden bg-card p-8 pt-14 text-center shadow-2xl shadow-black/30 ring-1 ring-white/15">
              <span
                className="absolute inset-x-0 top-0 h-1.5"
                style={{ background: "linear-gradient(90deg, transparent, #e4c07a, transparent)" }}
              />
              <p className="text-[0.65rem] uppercase tracking-[0.28em] text-muted-foreground">
                {t("hero.verseLabel")}
              </p>
              <p
                dir="rtl"
                lang="ar"
                className="font-arabic mt-6 text-[1.9rem] leading-[1.9] text-foreground"
              >
                {verse.arabic}
              </p>
              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                {verse.translation}
              </p>
              <p className="mt-5 text-[0.68rem] uppercase tracking-[0.18em]" style={{ color: "hsl(var(--gold))" }}>
                {verse.reference}
              </p>
              {isAuthenticated ? (
                <div className="mt-7">
                  <Link
                    to="/dashboard"
                    className="block rounded-full bg-primary px-4 py-2.5 text-center text-xs font-semibold text-primary-foreground"
                  >
                    {t("nav.dashboard")}
                  </Link>
                </div>
              ) : (
                <div className="mt-7 grid grid-cols-2 gap-2">
                  <Link
                    to="/register"
                    className="rounded-full bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground"
                  >
                    {t("nav.start")}
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-full border border-border px-4 py-2.5 text-xs font-semibold text-foreground"
                  >
                    {t("nav.login")}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;