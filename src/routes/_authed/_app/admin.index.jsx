import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, Activity as ActivityIcon, Brain, CalendarCheck, Sparkles, Heart } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { getAdminOverview } from "@/lib/server-fns";
import { PageHeader } from "@/components/app/PageHeader";
import { StatCard } from "@/components/app/StatCard";
import { useAuth } from "@/lib/AuthContext";
export const Route = createFileRoute("/_authed/_app/admin/")({
    head: () => ({ meta: [{ title: translateUI("Admin Dashboard — AyahPath") }] }),
    component: AdminDashboardPage,
});
function AdminDashboardPage() {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        if (user && user.role !== "admin")
            return;
        getAdminOverview()
            .then(setData)
            .catch(() => setError(translateUI("Administrator statistics could not be loaded.")));
    }, [user]);
    if (user && user.role !== "admin") {
        return (<div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <p className="font-heading text-2xl font-semibold"><Trans text="Administrator access required"/></p>
        <p className="mt-2 text-[0.85rem] text-muted-foreground"><Trans text="This area is restricted to administrators."/></p>
      </div>);
    }
    return (<div>
      <PageHeader eyebrow="Administration" title={translateUI("Platform overview")} description={translateUI("Every figure below is counted from the live database.")} actions={<>
            <Link to="/admin/users" className="rounded-full border border-border px-4 py-2.5 text-[0.78rem] font-medium"><Trans text="Manage users"/></Link>
            <Link to="/admin/content" className="rounded-full bg-primary px-4 py-2.5 text-[0.78rem] font-semibold text-primary-foreground"><Trans text="Manage content"/></Link>
          </>}/>

      {error && (<p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[0.8rem] text-destructive">
          {error}
        </p>)}

      {!data && !error && <div className="h-40 animate-pulse rounded-2xl bg-secondary"/>}

      {data && (<>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label={translateUI("Registered users")} value={data.totals.users} icon={Users}/>
            <StatCard label={translateUI("Active this week")} value={data.totals.activeUsers} hint="Users with saved activity in the last 7 days" icon={ActivityIcon}/>
            <StatCard label={translateUI("Onboarded accounts")} value={data.totals.onboarded} icon={Sparkles}/>
            <StatCard label={translateUI("Memorization records")} value={data.totals.memorization} icon={Brain}/>
            <StatCard label={translateUI("Revision activities")} value={data.totals.revisions} icon={CalendarCheck}/>
            <StatCard label={translateUI("Adhkar records")} value={data.totals.adhkar} icon={Heart}/>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-border/80 bg-card p-5">
              <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="User registrations (6 months)"/></h2>
              <div className="mt-4 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.registrations} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false}/>
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false}/>
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", background: "hsl(var(--popover))", fontSize: 12 }}/>
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} maxBarSize={30}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-border/80 bg-card p-5">
              <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Learning activity (last 14 days)"/></h2>
              <div className="mt-4 h-52">
                {data.activityTrend.length === 0 ? (<div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-[0.8rem] text-muted-foreground"><Trans text="No activity recorded yet."/></div>) : (<ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.activityTrend} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false}/>
                      <XAxis dataKey="day" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false}/>
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false}/>
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", background: "hsl(var(--popover))", fontSize: 12 }}/>
                      <Bar dataKey="count" fill="hsl(var(--gold))" radius={[6, 6, 0, 0]} maxBarSize={22}/>
                    </BarChart>
                  </ResponsiveContainer>)}
              </div>
            </section>
          </div>

          <section className="mt-4 rounded-2xl border border-border/80 bg-card p-5">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Recent platform activity"/></h2>
            {data.recentActivity.length === 0 ? (<p className="mt-3 text-[0.82rem] text-muted-foreground"><Trans text="No activity recorded yet."/></p>) : (<ul className="mt-3 divide-y divide-border">
                {data.recentActivity.map((item) => (<li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="truncate text-[0.82rem]">{item.label || item.type}</span>
                    <span className="shrink-0 text-[0.7rem] capitalize text-muted-foreground">{item.type}</span>
                  </li>))}
              </ul>)}
            <p className="mt-3 text-[0.7rem] text-muted-foreground"><Trans text="Activity entries never include passwords, tokens or private verse notes."/></p>
          </section>
        </>)}
    </div>);
}
