import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, Mail, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { useAuth } from "@/lib/AuthContext";
import { usePreferences } from "@/components/app/usePreferences";
import { useLang, LANGUAGES } from "@/lib/i18n";
import { PageHeader } from "@/components/app/PageHeader";
import { formatDate } from "@/lib/quran-client";
export const Route = createFileRoute("/_authed/_app/profile")({
    head: () => ({ meta: [{ title: translateUI("Your profile — AyahPath") }] }),
    component: ProfilePage,
});
const asItems = (res) => res?.items ?? res ?? [];
function ProfilePage() {
    const { user, refresh, logout } = useAuth();
    const { prefs, save } = usePreferences();
    const { lang } = useLang();
    const [fullName, setFullName] = useState("");
    const [saving, setSaving] = useState(false);
    const [stats, setStats] = useState({ memorized: 0, revisions: 0, sessions: 0 });
    useEffect(() => {
        if (user?.full_name)
            setFullName(user.full_name);
    }, [user?.full_name]);
    useEffect(() => {
        Promise.all([
            appClient.entities.Memorization.list({ limit: 300 }),
            appClient.entities.Revision.list({ limit: 300 }),
            appClient.entities.Activity.list({ limit: 300 }),
        ]).then(([m, r, a]) => {
            const memos = asItems(m);
            const revs = asItems(r);
            setStats({
                memorized: memos.filter((x) => x.status === "memorized").length,
                revisions: revs.filter((x) => x.status === "completed").length,
                sessions: asItems(a).filter((x) => x.type === "reading").length,
            });
        });
    }, []);
    const saveName = async (e) => {
        e.preventDefault();
        if (!fullName.trim()) {
            toast.error(translateUI("Please enter your name."));
            return;
        }
        setSaving(true);
        try {
            await appClient.auth.updateMe({ full_name: fullName.trim() });
            await refresh();
            toast.success(translateUI("Your profile has been updated."));
        }
        catch {
            toast.error(translateUI("Your profile could not be updated."));
        }
        finally {
            setSaving(false);
        }
    };
    const changePassword = async () => {
        if (!user?.email)
            return;
        try {
            await appClient.auth.resetPasswordRequest(user.email);
            toast.success(translateUI("A password reset link has been sent to your email address."));
        }
        catch {
            toast.error(translateUI("The reset request could not be sent."));
        }
    };
    return (<div>
      <PageHeader eyebrow="Profile" title={translateUI("Your account")} description={translateUI("Your learning data stays attached to this account only.")}/>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary font-heading text-xl font-semibold text-primary">
              {(user?.full_name || user?.email || "A").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-xl font-semibold">
                {user?.full_name || "AyahPath member"}
              </p>
              <p className="flex items-center gap-1.5 truncate text-[0.8rem] text-muted-foreground">
                <Mail className="h-3 w-3" aria-hidden="true"/>
                {user?.email}
              </p>
            </div>
          </div>

          <form onSubmit={saveName} className="mt-6 space-y-4">
            <label className="block text-[0.78rem] font-medium"><Trans text="Full name"/><input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"/>
            </label>

            <label className="block text-[0.78rem] font-medium"><Trans text="Preferred language"/><select value={prefs?.language || "en"} onChange={(e) => save({ language: e.target.value })} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
                {LANGUAGES.map((l) => (<option key={l.code} value={l.code}>
                    {l.label}
                  </option>))}
              </select>
            </label>

            <p className="rounded-xl bg-secondary/60 px-3 py-2.5 text-[0.74rem] text-muted-foreground">
              <User className="mb-0.5 inline h-3 w-3" aria-hidden="true"/><Trans text="Member since"/>{" "}
              {formatDate(user?.created_date, lang) || "—"}<Trans text=". Role:"/>{user?.role || "user"}<Trans text=". Only an&#xA;              administrator can change account roles."/></p>

            <button type="submit" disabled={saving} className="rounded-full bg-primary px-5 py-2.5 text-[0.82rem] font-semibold text-primary-foreground disabled:opacity-60">
              {saving ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-border/80 bg-card p-6">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Account overview"/></h2>
            <dl className="mt-4 divide-y divide-border text-[0.85rem]">
              {[
            ["Reading sessions", stats.sessions],
            ["Verses memorized", stats.memorized],
            ["Revisions completed", stats.revisions],
            ["Daily reading goal", `${prefs?.daily_reading_ayahs || 10} ayahs`],
            ["Daily memorization goal", `${prefs?.daily_memorization_ayahs || 3} ayahs`],
            [
                "Learning priorities",
                prefs?.goals?.length ? prefs.goals.join(", ") : "Not set",
            ],
        ].map(([label, value]) => (<div key={label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-end font-medium capitalize">{value}</dd>
                </div>))}
            </dl>
            <Link to="/settings" className="mt-4 inline-block text-[0.78rem] font-medium text-primary hover:underline"><Trans text="Adjust your goals in settings"/></Link>
          </section>

          <section className="rounded-2xl border border-border/80 bg-card p-6">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Security"/></h2>
            <button type="button" onClick={changePassword} className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-[0.78rem] font-medium">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Send password reset link"/></button>
            <p className="mt-2 text-[0.72rem] text-muted-foreground"><Trans text="A single-use link is emailed to"/>{user?.email}<Trans text=". AyahPath never stores your password in&#xA;              readable form."/></p>
            <button type="button" onClick={() => logout()} className="mt-4 inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-muted-foreground hover:text-foreground">
              <LogOut className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Sign out"/></button>
          </section>
        </div>
      </div>
    </div>);
}
