import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Route, BookOpen, Headphones, Brain, CalendarCheck, Lightbulb, Bookmark, Sparkles, Library, User, Settings, Bell, Menu, X, LogOut, } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n";
import { usePreferences } from "@/components/app/usePreferences";
const groups = [
    { title: "nav.learn", items: [
            { to: "/dashboard", label: "nav.dashboard", icon: LayoutDashboard },
            { to: "/quran", label: "nav.quranLibrary", icon: BookOpen },
            { to: "/listen", label: "nav.listen", icon: Headphones },
            { to: "/memorize", label: "nav.memorization", icon: Brain },
            { to: "/revision", label: "nav.revision", icon: CalendarCheck },
            { to: "/understand", label: "nav.understand", icon: Lightbulb },
        ] },
    { title: "nav.library", items: [
            { to: "/adhkar", label: "nav.adhkar", icon: Sparkles },
            { to: "/hadith", label: "nav.hadith", icon: Library },
            { to: "/bookmarks", label: "nav.bookmarks", icon: Bookmark },
            { to: "/journey", label: "nav.journey", icon: Route },
        ] },
    { title: "nav.account", items: [
            { to: "/profile", label: "nav.profile", icon: User },
            { to: "/settings", label: "nav.settings", icon: Settings },
            { to: "/notifications", label: "nav.reminders", icon: Bell },
        ] },
];
function NavList({ onNavigate, t }) {
    return (<nav className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overflow-x-hidden px-3 pb-6" aria-label={t("nav.dashboard")}>
      {groups.map((group) => (<div key={t(group.title)}>
          <p className="px-3 pb-2 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
            {t(group.title)}
          </p>
          <ul className="space-y-0.5">
            {group.items.map(({ to, label, icon: Icon }) => (<li key={to}>
                <Link to={to} onClick={onNavigate} activeProps={{ className: "bg-primary text-primary-foreground" }} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.83rem] font-medium text-foreground/75 transition-colors hover:bg-secondary hover:text-foreground">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" strokeWidth={1.7}/>
                  {t(label)}
                </Link>
              </li>))}
          </ul>
        </div>))}
    </nav>);
}
export function AppShell({ children }) {
    const [open, setOpen] = useState(false);
    const [ready, setReady] = useState(false);
    const { user, logout } = useAuth();
    const { t, dir, isRTL } = useLang();
    const { prefs } = usePreferences();
    const navigate = useNavigate();
    useEffect(() => {
        setReady(true);
    }, []);
    useEffect(() => {
        if (ready && prefs && prefs.onboarding_completed === false && window.location.pathname !== "/onboarding") {
            navigate({ to: "/onboarding" });
        }
    }, [ready, prefs, navigate]);
    useEffect(() => {
        if (!open)
            return undefined;
        const onKeyDown = (event) => {
            if (event.key === "Escape")
                setOpen(false);
        };
        const onResize = () => {
            if (window.innerWidth >= 1024)
                setOpen(false);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", onKeyDown);
        window.addEventListener("resize", onResize);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("resize", onResize);
        };
    }, [open]);
    return (<div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-border bg-card/70 backdrop-blur-sm lg:flex">
        <div className="px-5 py-5">
          <Logo />
        </div>
        <NavList t={t}/>
        <div className="border-t border-border p-3">
          <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
            <p className="truncate text-[0.8rem] font-semibold text-foreground">
              {user?.full_name || user?.email}
            </p>
            <button type="button" onClick={() => logout()} className="mt-1.5 inline-flex items-center gap-1.5 text-[0.72rem] font-medium text-muted-foreground transition-colors hover:text-foreground">
              <LogOut className="h-3 w-3" aria-hidden="true"/>
              {t("common.signOut")}
            </button>
          </div>
        </div>
      </aside>

      <header dir={dir} className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border" aria-label={t("common.openMenu")} aria-expanded={open} aria-controls="app-sidebar">
          <Menu className="h-4 w-4"/>
        </button>
        <Logo compact/>
        <span className="font-heading text-lg font-semibold"><Trans text="AyahPath"/></span>
      </header>

      <div className={`fixed inset-0 z-50 transition-all duration-300 lg:hidden ${open ? "visible" : "invisible"}`}>
        <button type="button" tabIndex={open ? 0 : -1} aria-label={t("common.closeMenu")} className={`absolute inset-0 bg-foreground/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)}/>
        <div id="app-sidebar" className={`absolute inset-y-0 start-0 flex w-[80%] max-w-xs flex-col overflow-hidden border-e border-border bg-card shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : isRTL ? "translate-x-full" : "-translate-x-full"}`} dir={dir}>
          <div className="flex items-center justify-between px-5 py-5">
            <Logo />
            <button type="button" onClick={() => setOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border" aria-label={t("common.closeMenu")}>
              <X className="h-4 w-4"/>
            </button>
          </div>
          <NavList t={t} onNavigate={() => setOpen(false)}/>
          <div className="border-t border-border p-3">
            <button type="button" onClick={() => logout()} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground">
              <LogOut className="h-4 w-4" aria-hidden="true"/>
              {t("common.signOut")}
            </button>
          </div>
        </div>
      </div>

      <main className="lg:ps-64">
        <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-7 sm:py-10">{children}</div>
      </main>
    </div>);
}
export default AppShell;
