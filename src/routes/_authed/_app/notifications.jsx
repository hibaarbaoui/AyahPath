import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, BellOff } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { formatDate, todayISO } from "@/lib/quran-client";
import { useLang } from "@/lib/i18n";
export const Route = createFileRoute("/_authed/_app/notifications")({
    head: () => ({ meta: [{ title: translateUI("Reminders — AyahPath") }] }),
    component: RemindersPage,
});
const KINDS = [
    { id: "reading", label: "Daily Quran reading", hint: "A nudge to open your daily reading." },
    { id: "memorization", label: "Memorization", hint: "A reminder for your memorization goal." },
    { id: "revision", label: "Smart revision", hint: "When verses are due for review." },
    { id: "adhkar", label: "Adhkar", hint: "Morning and evening remembrance." },
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const asItems = (res) => res?.items ?? res ?? [];
function RemindersPage() {
    const { lang } = useLang();
    const [reminders, setReminders] = useState([]);
    const [due, setDue] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        let active = true;
        Promise.all([
            appClient.entities.Reminder.list({ limit: 20 }),
            appClient.entities.Revision.filter({ status: "pending" }, { sort: "due_date", limit: 8 }),
        ]).then(([r, d]) => {
            if (!active)
                return;
            const existing = asItems(r);
            const merged = KINDS.map((k) => existing.find((x) => x.kind === k.id) || {
                kind: k.id,
                enabled: false,
                time: "07:00",
                days: [],
            });
            setReminders(merged);
            setDue(asItems(d).filter((x) => x.due_date <= todayISO()));
            setLoading(false);
        });
        return () => {
            active = false;
        };
    }, []);
    const persist = async (reminder, patch) => {
        const next = { ...reminder, ...patch };
        setReminders((prev) => prev.map((r) => (r.kind === reminder.kind ? next : r)));
        try {
            if (reminder.id) {
                await appClient.entities.Reminder.update(reminder.id, patch);
            }
            else {
                const created = await appClient.entities.Reminder.create({
                    kind: next.kind,
                    enabled: next.enabled,
                    time: next.time,
                    days: next.days,
                });
                setReminders((prev) => prev.map((r) => (r.kind === next.kind ? { ...next, id: created.id } : r)));
            }
        }
        catch {
            toast.error(translateUI("This reminder could not be saved."));
        }
    };
    const toggleDay = (reminder, day) => {
        const days = reminder.days?.includes(day)
            ? reminder.days.filter((d) => d !== day)
            : [...(reminder.days || []), day];
        persist(reminder, { days });
    };
    return (<div>
      <PageHeader eyebrow={translateUI("Notifications & Reminders")} title={translateUI("Set a gentle routine")} description="Reminders are saved to your account. AyahPath does not send push or email notifications yet, so these act as your personal schedule."/>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Reminder settings"/></h2>

          {loading ? (<div className="mt-4 h-40 animate-pulse rounded-xl bg-secondary"/>) : (<ul className="mt-3 divide-y divide-border">
              {reminders.map((reminder) => {
                const meta = KINDS.find((k) => k.id === reminder.kind);
                return (<li key={reminder.kind} className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[0.88rem] font-medium">{translateUI(meta?.label || "")}</p>
                        <p className="text-[0.72rem] text-muted-foreground">{meta?.hint}</p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input type="checkbox" checked={Boolean(reminder.enabled)} onChange={(e) => persist(reminder, { enabled: e.target.checked })} className="h-4 w-4 accent-[hsl(var(--primary))]" aria-label={`Enable ${meta?.label}`}/>
                        <span className="text-[0.72rem] text-muted-foreground">
                          {reminder.enabled ? "On" : "Off"}
                        </span>
                      </label>
                    </div>

                    {reminder.enabled && (<div className="mt-3 space-y-2">
                        <label className="block text-[0.72rem] font-medium text-muted-foreground"><Trans text="Preferred time"/><input type="time" value={reminder.time || "07:00"} onChange={(e) => persist(reminder, { time: e.target.value })} className="ms-2 rounded-lg border border-input bg-background px-2 py-1 text-[0.78rem] text-foreground"/>
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {DAYS.map((day) => (<button key={day} type="button" onClick={() => toggleDay(reminder, day)} aria-pressed={reminder.days?.includes(day)} className={`rounded-full border px-2.5 py-1 text-[0.68rem] font-medium ${reminder.days?.includes(day)
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border text-muted-foreground"}`}>
                              {day}
                            </button>))}
                        </div>
                      </div>)}
                  </li>);
            })}
            </ul>)}
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-border/80 bg-card p-5">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Upcoming activities"/></h2>
            {due.length === 0 ? (<p className="mt-3 text-[0.8rem] text-muted-foreground"><Trans text="Nothing is due today. Revisions you schedule will appear here."/></p>) : (<ul className="mt-3 divide-y divide-border">
                {due.map((r) => (<li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-[0.82rem]">
                      {r.surah_name || `Surah ${r.surah}`} · {r.ayah}
                    </span>
                    <span className="text-[0.7rem] text-muted-foreground">{formatDate(r.due_date, lang)}</span>
                  </li>))}
              </ul>)}
          </section>

          <section className="rounded-2xl border border-border/80 bg-card p-5">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Notification history"/></h2>
            <div className="mt-3">
              <EmptyState icon={BellOff} title={translateUI("No notifications sent")} description={translateUI("AyahPath has not generated any notifications. Nothing is simulated here.")}/>
            </div>
            <p className="mt-3 flex items-start gap-2 text-[0.72rem] text-muted-foreground">
              <Bell className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true"/><Trans text="Your reminder preferences are stored and will be used once notifications are enabled."/></p>
          </section>
        </div>
      </div>
    </div>);
}
