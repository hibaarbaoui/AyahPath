import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, X, Globe, LayoutDashboard } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import {useLang, LANGUAGES, translateUI} from "@/lib/i18n";
import { useAuth } from "@/lib/AuthContext";

const links = [
  { key: "nav.home", to: "/" },
  { key: "nav.about", to: "/about" },
  { key: "nav.features", to: "/", hash: "features" },
  { key: "nav.contact", to: "/", hash: "contact" },
];

export function Navbar({ variant = "light" }) {
  const { t, lang, setLang } = useLang();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  useEffect(() => {
    const close = () => setLangOpen(false);
    if (langOpen) {
      window.addEventListener("click", close);
      return () => window.removeEventListener("click", close);
    }
  }, [langOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label={translateUI("Main")}>
          {links.map((l) => (
            <Link
              key={l.key}
              to={l.to}
              hash={l.hash}
              className="rounded-full px-3.5 py-2 text-[0.82rem] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLangOpen((v) => !v);
              }}
              aria-expanded={langOpen}
              aria-haspopup="listbox"
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[0.78rem] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              {LANGUAGES.find((l) => l.code === lang)?.short}
            </button>
            {langOpen && (
              <ul
                role="listbox"
                className="absolute end-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-lg"
              >
                {LANGUAGES.map((l) => (
                  <li key={l.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={lang === l.code}
                      onClick={() => {
                        setLang(l.code);
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors hover:bg-secondary ${
                        lang === l.code ? "font-semibold text-primary" : "text-foreground"
                      }`}
                    >
                      {l.label}
                      <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                        {l.short}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => navigate({ to: "/dashboard" })}
              className="hidden items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[0.82rem] font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              {t("nav.dashboard")}
            </button>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden rounded-full px-3.5 py-2 text-[0.82rem] font-medium text-foreground transition-colors hover:bg-secondary sm:block"
              >
                {t("nav.login")}
              </Link>
              <Link
                to="/register"
                className="hidden rounded-full bg-primary px-4 py-2 text-[0.82rem] font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:block"
              >
                {t("nav.start")}
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-5 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col" aria-label={translateUI("Mobile")}>
            {links.map((l) => (
              <Link
                key={l.key}
                to={l.to}
                hash={l.hash}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
              >
                {t(l.key)}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                  lang === l.code
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground"
              >
                {t("nav.dashboard")}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full border border-border px-4 py-2.5 text-center text-sm font-semibold"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground"
                >
                  {t("nav.start")}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;