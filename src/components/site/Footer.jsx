import { Trans } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { useLang } from "@/lib/i18n";
export function Footer() {
    const { t } = useLang();
    return (<footer id="contact" className="border-t border-border bg-secondary/40">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            {t("footer.tagline")}
          </p>
        </div>

        <div>
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            {t("footer.explore")}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/" className="text-foreground/80 transition-colors hover:text-primary">
                {t("nav.home")}
              </Link>
            </li>
            <li>
              <Link to="/about" className="text-foreground/80 transition-colors hover:text-primary">
                {t("footer.about")}
              </Link>
            </li>
            <li>
              <Link to="/" hash="features" className="text-foreground/80 transition-colors hover:text-primary">
                {t("nav.features")}
              </Link>
            </li>
            <li>
              <Link to="/register" className="text-foreground/80 transition-colors hover:text-primary">
                {t("nav.start")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            {t("footer.resources")}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/privacy" className="text-foreground/80 transition-colors hover:text-primary">
                {t("footer.privacy")}
              </Link>
            </li>
            <li>
              <Link to="/terms" className="text-foreground/80 transition-colors hover:text-primary">
                {t("footer.terms")}
              </Link>
            </li>
            <li>
              <a href="mailto:contact@ayahpath.app" className="inline-flex items-center gap-1.5 text-foreground/80 transition-colors hover:text-primary">
                <Mail className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="contact@ayahpath.app"/></a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()}<Trans text="AyahPath."/>{t("footer.rights")}</p>
          <p className="max-w-xl sm:text-end">{t("footer.sourceNote")}</p>
        </div>
      </div>
    </footer>);
}
export default Footer;
