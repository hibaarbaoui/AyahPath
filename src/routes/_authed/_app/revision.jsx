import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck, Plus, CheckCircle2, AlertTriangle, Clock, Flame, Target, ShieldCheck, } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { formatDate, todayISO } from "@/lib/quran-client";
import { PageHeader } from "@/components/app/PageHeader";
import { StatCard } from "@/components/app/StatCard";
import { EmptyState } from "@/components/app/EmptyState";
import { ReviewDialog } from "@/components/revision/ReviewDialog";
import { RevisionForecast } from "@/components/revision/RevisionForecast";
import { useLang } from "@/lib/i18n";
import { buildForecast, masteryOf, newRevision, planReview, revisionStreak, } from "@/lib/revision-scheduler";
export const Route = createFileRoute("/_authed/_app/revision")({
    head: () => ({ meta: [{ title: translateUI("Smart Revision — AyahPath") }] }),
    component: RevisionPage,
});
function RevisionPage() {
    const { lang } = useLang();
    const [revisions, setRevisions] = useState([]);
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [scheduling, setScheduling] = useState(false);
    const [session, setSession] = useState(null);
    const [busy, setBusy] = useState(false);
    const today = todayISO();
    const load = async () => {
        setLoading(true);
        try {
            const [revisionPage, activityPage] = await Promise.all([
                appClient.entities.Revision.list({ sort: "due_date", limit: 300 }),
                appClient.entities.Activity.filter({ type: "revision" }, { sort: "-created_date", limit: 400 }),
            ]);
            setRevisions(revisionPage?.items ?? revisionPage ?? []);
            setActivities(activityPage?.items ?? activityPage ?? []);
        }
        catch {
            setRevisions([]);
            setActivities([]);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        load();
    }, []);
    const { dueToday, overdue, upcoming, completed, forecast, reviewedToday, streak, strong } = useMemo(() => {
        const pending = revisions.filter((r) => r.status === "pending");
        const dates = activities.map((a) => a.activity_date || String(a.created_date || "").slice(0, 10));
        return {
            dueToday: pending.filter((r) => r.due_date === today),
            overdue: pending.filter((r) => r.due_date && r.due_date < today),
            upcoming: pending.filter((r) => r.due_date > today),
            completed: revisions.filter((r) => r.status === "completed"),
            forecast: buildForecast(revisions, today),
            reviewedToday: dates.filter((date) => date === today).length,
            streak: revisionStreak(dates, today),
            strong: pending.filter((r) => (r.interval_days || 0) >= 60).length,
        };
    }, [revisions, activities, today]);
    const dueList = [...overdue, ...dueToday];
    const scheduleFromMemorization = async () => {
        setScheduling(true);
        try {
            const [memoPage, revisionPage] = await Promise.all([
                appClient.entities.Memorization.filter({ status: { $in: ["memorized", "in_progress"] } }, { limit: 200 }),
                appClient.entities.Revision.list({ limit: 500 }),
            ]);
            const memorized = memoPage?.items ?? memoPage ?? [];
            const existing = revisionPage?.items ?? revisionPage ?? [];
            const existingKeys = new Set(existing.map((r) => `${r.surah}:${r.ayah}`));
            const toCreate = memorized
                .filter((m) => !existingKeys.has(`${m.surah}:${m.ayah}`))
                .map((m) => newRevision(m, today));
            if (toCreate.length === 0) {
                toast.info(translateUI("Every memorized verse already has a revision scheduled."));
            }
            else {
                await appClient.entities.Revision.bulkCreate(toCreate);
                toast.success(`${toCreate.length} verse${toCreate.length > 1 ? "s" : ""} added to your revision schedule.`);
                load();
            }
        }
        catch {
            toast.error(translateUI("The revision schedule could not be created."));
        }
        finally {
            setScheduling(false);
        }
    };
    const complete = async (assessment) => {
        if (!session)
            return;
        setBusy(true);
        try {
            const next = planReview(session, assessment, today);
            await appClient.entities.Revision.update(session.id, next);
            await appClient.entities.Activity.create({
                type: "revision",
                label: `Revised ${session.surah_name || `Surah ${session.surah}`} ${session.ayah}`,
                surah: session.surah,
                ayah: session.ayah,
                count: 1,
                activity_date: today,
            }).catch(() => { });
            toast.success(`Review recorded. Next review in ${next.interval_days} day${next.interval_days > 1 ? "s" : ""}.`);
            setSession(null);
            load();
        }
        catch {
            toast.error(translateUI("The review could not be saved."));
        }
        finally {
            setBusy(false);
        }
    };
    const markComplete = async (revision) => {
        try {
            await appClient.entities.Revision.update(revision.id, {
                status: "completed",
                last_reviewed: today,
            });
            toast.success(translateUI("Removed from the revision rotation."));
            load();
        }
        catch {
            toast.error(translateUI("The update failed."));
        }
    };
    return (<div>
      <PageHeader eyebrow={translateUI("Smart Revision")} title={translateUI("Keep what you have memorized")} description="Each review moves a verse along a 1, 3, 7, 14, 30, 60, 120 and 240 day schedule. These intervals are a study heuristic, not a guarantee." actions={<button type="button" onClick={scheduleFromMemorization} disabled={scheduling} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[0.8rem] font-semibold text-primary-foreground disabled:opacity-60">
            <Plus className="h-3.5 w-3.5" aria-hidden="true"/>
            {scheduling ? "Scheduling…" : <Trans text="Schedule my verses"/>}
          </button>}/>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={translateUI("Due now")} value={dueList.length} icon={CalendarCheck} hint={overdue.length ? `${overdue.length} overdue` : undefined}/>
        <StatCard label={translateUI("Reviewed today")} value={reviewedToday} icon={Target}/>
        <StatCard label={translateUI("Day streak")} value={streak} icon={Flame}/>
        <StatCard label={translateUI("Strong verses")} value={strong} icon={ShieldCheck} hint="60+ day interval"/>
      </div>

      <div className="mt-4">
        <RevisionForecast days={forecast}/>
      </div>

      <section className="mt-4 rounded-2xl border border-border/80 bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Today's revision list"/></h2>
          {overdue.length > 0 && (<p className="inline-flex items-center gap-1.5 text-[0.72rem] text-destructive">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true"/>
              {overdue.length}<Trans text="review"/>{overdue.length > 1 ? "s" : ""}<Trans text="carried over"/></p>)}
        </div>

        {loading ? (<div className="mt-4 h-24 animate-pulse rounded-xl bg-secondary"/>) : dueList.length === 0 ? (<div className="mt-4">
            <EmptyState icon={CheckCircle2} title=<Trans text="Nothing due today"/> description="Your schedule is clear. Memorized verses join the plan automatically, or you can schedule them here." action={{ label: "Open memorization", to: "/memorize" }}/>
          </div>) : (<ul className="mt-3 divide-y divide-border">
            {dueList.map((revision) => {
                const mastery = masteryOf(revision.interval_days);
                return (<li key={revision.id} className="flex flex-wrap items-center gap-3 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[0.88rem] font-medium">
                      {revision.surah_name || `Surah ${revision.surah}`}<Trans text="· ayah"/>{revision.ayah}
                      <span className={`rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${mastery.chip}`}>
                        {translateUI(mastery.label)}
                      </span>
                    </p>
                    <p className="text-[0.72rem] text-muted-foreground"><Trans text="Scheduled"/>{formatDate(revision.due_date, lang)}
                      {revision.last_reviewed
                        ? ` · last reviewed ${formatDate(revision.last_reviewed, lang)}`
                        : ""}
                      {revision.due_date < today ? " · overdue" : ""}
                    </p>
                  </div>
                  <button type="button" onClick={() => setSession(revision)} className="rounded-full bg-primary px-4 py-2 text-[0.75rem] font-semibold text-primary-foreground"><Trans text="Review"/></button>
                  <button type="button" onClick={() => markComplete(revision)} className="rounded-full border border-border px-4 py-2 text-[0.75rem] font-medium"><Trans text="Mark done"/></button>
                </li>);
            })}
          </ul>)}
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Upcoming reviews"/></h2>
          {upcoming.length === 0 ? (<p className="mt-4 text-[0.82rem] text-muted-foreground"><Trans text="No future reviews scheduled yet."/></p>) : (<ul className="mt-3 divide-y divide-border">
              {upcoming.slice(0, 6).map((revision) => (<li key={revision.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-[0.82rem]">
                    {revision.surah_name || `Surah ${revision.surah}`} · {revision.ayah}
                  </span>
                  <span className="text-[0.72rem] text-muted-foreground">
                    {formatDate(revision.due_date, lang)}
                  </span>
                </li>))}
            </ul>)}
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Retired from rotation"/></h2>
          {completed.length === 0 ? (<p className="mt-4 text-[0.82rem] text-muted-foreground"><Trans text="Verses you mark as done will be listed here."/></p>) : (<ul className="mt-3 divide-y divide-border">
              {completed.slice(0, 6).map((revision) => (<li key={revision.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-[0.82rem]">
                    {revision.surah_name || `Surah ${revision.surah}`} · {revision.ayah}
                  </span>
                  <span className="text-[0.72rem] text-muted-foreground">
                    {formatDate(revision.last_reviewed || revision.due_date, lang)}
                  </span>
                </li>))}
            </ul>)}
        </div>
      </section>

      <p className="mt-4 inline-flex items-center gap-1.5 text-[0.72rem] text-muted-foreground">
        <Clock className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="A verse reported as difficult restarts at one day, so weak verses return sooner."/></p>

      <ReviewDialog session={session} onClose={() => setSession(null)} onAssess={complete} busy={busy}/>
    </div>);
}
