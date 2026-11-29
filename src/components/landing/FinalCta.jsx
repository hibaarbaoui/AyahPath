import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useAuth } from "@/lib/AuthContext";

export function FinalCta() {
  const { t } = useLang();
  const { isAuthenticated } = useAuth();

  return (
    <section className="px-5 pb-20 sm:px-8 sm:pb-24">
      <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-[1.75rem] hero-pattern px-6 py-14 text-center sm:px-12 sm:py-20">
        <h2
          className="mx-auto max-w-xl font-heading text-3xl font-medium leading-tight sm:text-[2.6rem]"
          style={{ color: "#f7f2e7" }}
        >
          {t("cta.title")}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-[0.95rem] leading-relaxed text-white/70">
          {t("cta.desc")}
        </p>
        <Link
          to={isAuthenticated ? "/dashboard" : "/register"}
          className="group mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-transform duration-300 hover:-translate-y-0.5"
          style={{ background: "#f7f2e7", color: "#12362b" }}
        >
          {isAuthenticated ? t("nav.dashboard") : t("cta.button")}
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default FinalCta;