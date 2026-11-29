import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Flame, BookOpen, Brain, CalendarCheck, Route as RouteIcon } from "lucide-react";
import { appClient } from "@/api/ayahpathClient";
import { PageHeader } from "@/components/app/PageHeader";
import { StatCard } from "@/components/app/StatCard";
import { ProgressRow } from "@/components/app/ProgressRow";
import { EmptyState } from "@/components/app/EmptyState";
import { WeeklyChart } from "@/components/dashboard/WeeklyChart";
import { usePreferences } from "@/components/app/usePreferences";
import { useLang } from "@/lib/i18n";
import { addDays, formatDate, todayISO } from "@/lib/quran-client";
export const Route = createFileRoute("/_authed/_app/journey")({
    head: () => ({ meta: [{ title: translateUI("My Quran Journey — AyahPath") }] }),
    component: JourneyPage,
});
const asItems = (res) => res?.items ?? res ?? [];
function JourneyPage() {
    const { prefs } = usePreferences();
    const { lang } = useLang();
    const [state, setState] = useState({
        loading: true,
        activities: [],
        memorization: [],
        revisions: [],
        progress: null,
    });
    useEffect(() => {
        let active = true;
        Promise.all([
            appClient.entities.Activity.list({ sort: "-created_date", limit: 400 }),
            appClient.entities.Memorization.list({ limit: 300 }),
            appClient.entities.Revision.list({ limit: 400 }),
            appClient.entities.ReadingProgress.list({ sort: "-updated_date", limit: 1 }),
        ]).then(([a, m, r, p]) => {
            if (!active)
                return;
            setState({
                loading: false,
                activities: asItems(a),
                memorization: asItems(m),
                revisions: asItems(r),
                progress: asItems(p)[0] || null,
            });
        });
        return () => {
            active = false;
        };
    }, []);
    const today = todayISO();
    const stats = useMemo(() => {
        const readingSessions = state.activities.filter((a) => a.type === "reading").length;
        const surahsVisited = new Set(state.activities.filter((a) => a.surah).map((a) => a.surah)).size;
        const memorized = state.memorization.filter((m) => m.status === "memorized").length;
        const revisionsCompleted = state.revisions.filter((r) => r.status === "completed").length;
        const dates = new Set(state.activities.map((a) => a.activity_date).filter(Boolean));
        let streak = 0;
        let cursor = today;
        while (dates.has(cursor)) {
            streak += 1;
            cursor = addDays(cursor, -1);
        }
        const week = [];
        for (let i = 6; i >= 0; i -= 1) {
            const iso = addDays(today, -i);
            week.push({
                iso,
                label: new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === "ar" ? "ar" : lang === "fr" ? "fr-FR" : "en-GB", { weekday: "short", timeZone: "UTC" }),
                count: state.activities
                    .filter((a) => a.activity_date === iso)
                    .reduce((sum, a) => sum + (a.count || 1), 0),
            });
        }
        const todayActs = state.activities.filter((a) => a.activity_date === today);
        const todayReading = todayActs.filter((a) => a.type === "reading").reduce((s, a) => s + (a.count || 1), 0);
        const todayMemo = todayActs.filter((a) => a.type === "memorization").reduce((s, a) => s + (a.count || 1), 0);
        const weekTotal = week.reduce((s, d) => s + d.count, 0);
        return {
            readingSessions,
            surahsVisited,
            memorized,
            revisionsCompleted,
            streak,
            week,
            todayReading,
            todayMemo,
            weekTotal,
            pending: state.revisions.filter((r) => r.status === "pending").length,
            overdue: state.revisions.filter((r) => r.status === "pending" && r.due_date < today).length,
        };
    }, [state, lang, today]);
    const memorizationCounts = useMemo(() => ({
        learning: state.memorization.filter((m) => m.status === "learning").length,
        in_progress: state.memorization.filter((m) => m.status === "in_progress").length,
        memorized: state.memorization.filter((m) => m.status === "memorized").length,
    }), [state.memorization]);
    const timeline = state.activities.slice(0, 10);
    return (<div>
      <PageHeader eyebrow={translateUI("My Quran Journey")} title={translateUI("Everything you have built so far")} description="Every number here comes from your saved activity. Nothing is estimated or filled in."/>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label={translateUI("Reading sessions")} value={stats.readingSessions} icon={BookOpen}/>
        <StatCard label={translateUI("Surahs visited")} value={stats.surahsVisited} icon={RouteIcon}/>
        <StatCard label={translateUI("Verses memorized")} value={stats.memorized} icon={Brain}/>
        <StatCard label={translateUI("Revisions completed")} value={stats.revisionsCompleted} icon={CalendarCheck}/>
        <StatCard label={translateUI("Current streak")} value={`${stats.streak} days`} icon={Flame}/>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Reading progress"/></h2>
          {state.loading ? (<div className="mt-4 h-24 animate-pulse rounded-xl bg-secondary"/>) : (<>
              <div className="mt-4 space-y-4">
                <ProgressRow label=<Trans text="Today's reading"/> value={stats.todayReading} target={prefs?.daily_reading_ayahs || 10} unit="ayahs"/>
                <ProgressRow label=<Trans text="Today's memorization"/> value={stats.todayMemo} target={prefs?.daily_memorization_ayahs || 3} unit="ayahs"/>
                <ProgressRow label=<Trans text="Actions this week"/> value={stats.weekTotal} target={0}/>
              </div>
              <p className="mt-4 rounded-xl bg-secondary/60 px-3 py-2.5 text-[0.76rem] text-muted-foreground">
                {state.progress
                ? `Last position: ${state.progress.surah_name || `Surah ${state.progress.surah}`}, ayah ${state.progress.ayah} (${formatDate(state.progress.updated_date, lang)}).`
                : <Trans text="No reading position saved yet."/>}
              </p>
            </>)}
        </section>

        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Weekly activity"/></h2>
          <div className="mt-4">
            <WeeklyChart data={stats.week}/>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Memorization progress"/></h2>
          <div className="mt-4 space-y-4">
            <ProgressRow label="Learning" value={memorizationCounts.learning} target={state.memorization.length || 1}/>
            <ProgressRow label={translateUI("In progress")} value={memorizationCounts.in_progress} target={state.memorization.length || 1}/>
            <ProgressRow label="Memorized" value={memorizationCounts.memorized} target={state.memorization.length || 1}/>
          </div>
        </section>

        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Revision progress"/></h2>
          <dl className="mt-4 divide-y divide-border text-[0.85rem]">
            {[
            ["Completed", stats.revisionsCompleted],
            ["Pending", stats.pending],
            ["Overdue", stats.overdue],
        ].map(([label, value]) => (<div key={label} className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">{translateUI(label)}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>))}
          </dl>
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-border/80 bg-card p-5">
        <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Learning timeline"/></h2>
        {state.loading ? (<div className="mt-4 h-24 animate-pulse rounded-xl bg-secondary"/>) : timeline.length === 0 ? (<div className="mt-4">
            <EmptyState icon={RouteIcon} title=<Trans text="Your timeline is empty"/> description=<Trans text="Read, listen, memorize or revise and each milestone will appear here."/> action={{ label: "Start reading", to: "/quran" }}/>
          </div>) : (<ol className="mt-4 space-y-3 border-s border-border ps-5">
            {timeline.map((item) => (<li key={item.id} className="relative">
                <span className="absolute -start-[1.65rem] top-1.5 h-2 w-2 rounded-full bg-primary" aria-hidden="true"/>
                <p className="text-[0.85rem] font-medium">{item.label || item.type}</p>
                <p className="text-[0.7rem] capitalize text-muted-foreground">
                  {item.type} · {formatDate(item.activity_date || item.created_date, lang)}
                </p>
              </li>))}
          </ol>)}
      </section>
    </div>);
}
