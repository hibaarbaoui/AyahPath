import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Headphones, Brain, CalendarCheck, Lightbulb, Sparkles, Library, ArrowRight, Flame, CheckCircle2, Circle, Route as RouteIcon, } from "lucide-react";
import { appClient } from "@/api/ayahpathClient";
import { useAuth } from "@/lib/AuthContext";
import { usePreferences } from "@/components/app/usePreferences";
import { useLang } from "@/lib/i18n";
import { ProgressRow } from "@/components/app/ProgressRow";
import { WeeklyChart } from "@/components/dashboard/WeeklyChart";
import { addDays, formatDate, todayISO } from "@/lib/quran-client";
export const Route = createFileRoute("/_authed/_app/dashboard")({
    head: () => ({ meta: [{ title: translateUI("Dashboard — AyahPath") }] }),
    component: DashboardPage,
});
const asItems = (res) => res?.items ?? res ?? [];
const MOTIVATION = [
    "A single ayah, read with attention, is a good beginning.",
    "Consistency matters more than speed. Take the next verse.",
    "Return to the page you left. It is still waiting for you.",
    "Small daily steps build a lasting relationship with the Quran.",
];
const QUICK = [
    { to: "/quran", label: "Quran Reader", icon: BookOpen },
    { to: "/listen", label: "Listen & Repeat", icon: Headphones },
    { to: "/memorize", label: "Memorization", icon: Brain },
    { to: "/revision", label: "Smart Revision", icon: CalendarCheck },
    { to: "/understand", label: "Understand", icon: Lightbulb },
    { to: "/adhkar", label: "Adhkar & Duas", icon: Sparkles },
    { to: "/hadith", label: "Hadith Library", icon: Library },
];
export default function DashboardPage() {
    const { user } = useAuth();
    const { prefs } = usePreferences();
    const { lang } = useLang();
    const [state, setState] = useState({
        loading: true,
        progress: null,
        today: { reading: 0, memorization: 0, revision: 0 },
        due: 0,
        overdue: 0,
        recent: [],
        week: [],
        streak: 0,
    });
    const [motivation, setMotivation] = useState(MOTIVATION[0]);
    useEffect(() => {
        setMotivation(MOTIVATION[new Date().getDate() % MOTIVATION.length]);
    }, []);
    useEffect(() => {
        let active = true;
        async function load() {
            const today = todayISO();
            const weekStart = addDays(today, -6);
            const [progressPage, todayActs, weekActs, dueItems, recentPage, allDates] = await Promise.all([
                appClient.entities.ReadingProgress.list({ sort: "-updated_date", limit: 1 }),
                appClient.entities.Activity.filter({ activity_date: today }, { limit: 100 }),
                appClient.entities.Activity.filter({ activity_date: { $gte: weekStart } }, { limit: 300 }),
                appClient.entities.Revision.filter({ status: "pending" }, { limit: 100 }),
                appClient.entities.Activity.list({ sort: "-created_date", limit: 6 }),
                appClient.entities.Activity.list({ sort: "-activity_date", limit: 120 }),
            ]);
            if (!active)
                return;
            const sums = { reading: 0, memorization: 0, revision: 0 };
            for (const a of asItems(todayActs)) {
                if (sums[a.type] !== undefined)
                    sums[a.type] += a.count || 1;
            }
            const days = [];
            for (let i = 6; i >= 0; i -= 1) {
                const iso = addDays(today, -i);
                days.push({
                    iso,
                    label: new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === "ar" ? "ar" : lang === "fr" ? "fr-FR" : "en-GB", { weekday: "short", timeZone: "UTC" }),
                    count: 0,
                });
            }
            for (const a of asItems(weekActs)) {
                const day = days.find((d) => d.iso === a.activity_date);
                if (day)
                    day.count += a.count || 1;
            }
            const dates = new Set(asItems(allDates).map((a) => a.activity_date).filter(Boolean));
            let streak = 0;
            let cursor = today;
            while (dates.has(cursor)) {
                streak += 1;
                cursor = addDays(cursor, -1);
            }
            const pending = asItems(dueItems);
            setState({
                loading: false,
                progress: asItems(progressPage)[0] || null,
                today: sums,
                due: pending.filter((r) => r.due_date <= today).length,
                overdue: pending.filter((r) => r.due_date < today).length,
                recent: asItems(recentPage),
                week: days,
                streak,
            });
        }
        load();
        return () => {
            active = false;
        };
    }, [lang]);
    const firstName = (user?.full_name || "").split(" ")[0] || "friend";
    const dateLabel = new Date().toLocaleDateString(lang === "ar" ? "ar" : lang === "fr" ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const readingTarget = prefs?.daily_reading_ayahs || 10;
    const memoTarget = prefs?.daily_memorization_ayahs || 3;
    const tasks = [
        { label: translateUI("Read your daily ayahs", lang), done: state.today.reading >= readingTarget, detail: `${state.today.reading} of ${readingTarget}` },
        { label: translateUI("Memorize new verses", lang), done: state.today.memorization >= memoTarget, detail: `${state.today.memorization} of ${memoTarget}` },
        { label: translateUI("Complete today's revisions", lang), done: state.due === 0, detail: state.due ? `${state.due} due` : "All clear" },
    ];
    return (<div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gold">
            {dateLabel}
          </p>
          <h1 className="mt-2 font-heading text-[2rem] font-medium leading-tight sm:text-[2.6rem]"><Trans text="Assalamu alaykum,"/> {firstName}
          </h1>
          <p className="mt-2 max-w-xl text-[0.88rem] leading-relaxed text-muted-foreground">
            {translateUI(motivation, lang)}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5">
          <Flame className="h-4 w-4 text-gold" aria-hidden="true"/>
          <span className="text-[0.8rem] font-semibold">{state.streak}</span>
          <span className="text-[0.72rem] text-muted-foreground"><Trans text="day streak"/></span>
        </div>
      </div>

      <div className="mt-7 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Continue learning"/></h2>
          {state.loading ? (<div className="mt-6 h-16 animate-pulse rounded-xl bg-secondary"/>) : state.progress ? (<>
              <p className="mt-4 font-heading text-3xl font-medium">
                {state.progress.surah_name || `Surah ${state.progress.surah}`}
              </p>
              <p className="mt-1 text-[0.82rem] text-muted-foreground"><Trans text="Ayah"/>{state.progress.ayah}
                {state.progress.surah_ayahs ? ` of ${state.progress.surah_ayahs}` : ""}<Trans text="· last opened"/>{" "}
                {formatDate(state.progress.updated_date, lang)}
              </p>
              <Link to="/quran/$surah" params={{ surah: String(state.progress.surah) }} search={{ ayah: state.progress.ayah }} className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"><Trans text="Continue reading"/><ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/>
              </Link>
            </>) : (<>
              <p className="mt-4 font-heading text-2xl font-medium"><Trans text="Start with Al-Fatihah"/></p>
              <p className="mt-1 text-[0.82rem] text-muted-foreground"><Trans text="Your reading position will be saved automatically once you open a surah."/></p>
              <Link to="/quran" className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"><Trans text="Open the Quran library"/><ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/>
              </Link>
            </>)}
        </section>

        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Daily goals"/></h2>
          <div className="mt-5 space-y-4">
            <ProgressRow label={translateUI("Reading")} value={state.today.reading} target={readingTarget} unit="ayahs"/>
            <ProgressRow label={translateUI("Memorization")} value={state.today.memorization} target={memoTarget} unit="ayahs"/>
            <ProgressRow label={translateUI("Revision")} value={state.today.revision} target={Math.max(state.due + state.today.revision, 1)} unit="reviews"/>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Today's tasks"/></h2>
          <ul className="mt-4 space-y-3">
            {tasks.map((task) => (<li key={translateUI(task.label)} className="flex items-start gap-3">
                {task.done ? (<CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true"/>) : (<Circle className="mt-0.5 h-4 w-4 shrink-0 text-border" aria-hidden="true"/>)}
                <div>
                  <p className={`text-[0.85rem] font-medium ${task.done ? "text-muted-foreground line-through" : ""}`}>
                    {translateUI(task.label)}
                  </p>
                  <p className="text-[0.72rem] text-muted-foreground">{task.detail}</p>
                </div>
              </li>))}
            <li className="flex items-start gap-3">
              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-border" aria-hidden="true"/>
              <div>
                <p className="text-[0.85rem] font-medium"><Trans text="Morning or evening adhkar"/></p>
                <Link to="/adhkar" className="text-[0.72rem] font-medium text-primary underline-offset-2 hover:underline"><Trans text="Open adhkar"/></Link>
              </div>
            </li>
          </ul>
          {state.overdue > 0 && (<p className="mt-5 rounded-xl bg-destructive/8 px-3 py-2 text-[0.75rem] text-destructive">
              {state.overdue}<Trans text="revision"/>{state.overdue > 1 ? "s" : ""}<Trans text="overdue."/></p>)}
        </section>

        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Weekly overview"/></h2>
            <Link to="/journey" className="text-[0.72rem] font-medium text-primary hover:underline"><Trans text="Full journey"/></Link>
          </div>
          <div className="mt-4">
            <WeeklyChart data={state.week}/>
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-border/80 bg-card p-6">
        <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Quick access"/></h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK.map(({ to, label, icon: Icon }) => (<Link key={to} to={to} className="group flex items-center gap-2.5 rounded-xl border border-border/80 px-3.5 py-3 text-[0.8rem] font-medium transition-colors hover:border-primary/30 hover:bg-secondary/50">
              <Icon className="h-4 w-4 text-primary" aria-hidden="true" strokeWidth={1.7}/>
              {translateUI(label, lang)}
            </Link>))}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-border/80 bg-card p-6">
        <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Recent activity"/></h2>
        {state.loading ? (<div className="mt-4 h-16 animate-pulse rounded-xl bg-secondary"/>) : state.recent.length === 0 ? (<div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-border px-4 py-6 text-[0.82rem] text-muted-foreground">
            <RouteIcon className="h-4 w-4" aria-hidden="true"/><Trans text="Nothing recorded yet. Your reading, listening and reviews will appear here."/></div>) : (<ul className="mt-3 divide-y divide-border">
            {state.recent.map((a) => (<li key={a.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[0.85rem] font-medium">{a.label || a.type}</p>
                  <p className="text-[0.72rem] capitalize text-muted-foreground">
                    {a.type} · {formatDate(a.activity_date || a.created_date, lang)}
                  </p>
                </div>
                <span className="shrink-0 text-[0.72rem] text-muted-foreground">
                  {a.count ? `×${a.count}` : ""}
                </span>
              </li>))}
          </ul>)}
      </section>
    </div>);
}
