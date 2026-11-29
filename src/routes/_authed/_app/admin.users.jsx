import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Trash2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { listAppUsers, updateAppUser, deleteAppUser } from "@/lib/server-fns";
import { PageHeader } from "@/components/app/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { formatDate } from "@/lib/quran-client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
export const Route = createFileRoute("/_authed/_app/admin/users")({
    head: () => ({ meta: [{ title: translateUI("User Management — AyahPath") }] }),
    component: AdminUsersPage,
});
const PAGE_SIZE = 10;
function AdminUsersPage() {
    const { user } = useAuth();
    const [query, setQuery] = useState("");
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [page, setPage] = useState(1);
    const [dialog, setDialog] = useState(null);
    const [busy, setBusy] = useState(false);
    const load = async (search = "") => {
        setLoading(true);
        setError("");
        try {
            const res = await listAppUsers({ data: { query: search || undefined } });
            setUsers(res.users);
            setPage(1);
        }
        catch {
            setError(translateUI("The user list could not be loaded. Administrator access is required."));
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        if (user && user.role === "admin")
            load();
        else
            setLoading(false);
    }, [user]);
    const audit = (action, target, detail) => {
        appClient.entities.AuditLog.create({ action, target, detail }).catch(() => { });
    };
    const changeRole = async (target, role) => {
        setBusy(true);
        try {
            await updateAppUser({ data: { id: target.id, role } });
            audit("role_changed", target.email, `Role set to ${role}`);
            await load(query);
            toast.success(translateUI("Role updated."));
        }
        catch {
            toast.error(translateUI("The role could not be updated."));
        }
        finally {
            setBusy(false);
        }
    };
    const remove = async (target) => {
        setBusy(true);
        try {
            await deleteAppUser({ data: { id: target.id } });
            audit("user_deleted", target.email, "Account deleted by administrator");
            setDialog(null);
            await load(query);
            toast.success(translateUI("Account deleted."));
        }
        catch (e) {
            toast.error(translateUI("This account could not be deleted."));
        }
        finally {
            setBusy(false);
        }
    };
    if (user && user.role !== "admin") {
        return (<div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <p className="font-heading text-2xl font-semibold"><Trans text="Administrator access required"/></p>
      </div>);
    }
    const pages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
    const visible = users.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return (<div>
      <PageHeader eyebrow={translateUI("User Management")} title={translateUI("Accounts on AyahPath")} description="Roles and account actions are enforced on the server. Passwords and tokens are never displayed."/>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={(e) => {
            e.preventDefault();
            load(query);
        }} className="relative flex-1">
          <Search className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={translateUI("Search by name or email")} aria-label={translateUI("Search users")} className="w-full rounded-full border border-input bg-card py-2.5 pe-4 ps-10 text-[0.85rem]"/>
        </form>
        <p className="text-[0.78rem] text-muted-foreground">{users.length}<Trans text="accounts"/></p>
      </div>

      {error && (<p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[0.8rem] text-destructive">
          {error}
        </p>)}

      <section className="mt-4 overflow-hidden rounded-2xl border border-border/80 bg-card">
        {loading ? (<div className="h-40 animate-pulse bg-secondary"/>) : users.length === 0 ? (<p className="px-5 py-12 text-center text-[0.85rem] text-muted-foreground"><Trans text="No accounts match this search."/></p>) : (<div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-start text-[0.82rem]">
              <thead className="bg-secondary/50 text-[0.66rem] uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold"><Trans text="Name"/></th>
                  <th className="px-4 py-3 text-start font-semibold"><Trans text="Email"/></th>
                  <th className="px-4 py-3 text-start font-semibold"><Trans text="Registered"/></th>
                  <th className="px-4 py-3 text-start font-semibold"><Trans text="Role"/></th>
                  <th className="px-4 py-3 text-end font-semibold"><Trans text="Actions"/></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((u) => (<tr key={u.id}>
                    <td className="px-4 py-3 font-medium">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(u.created_date)}</td>
                    <td className="px-4 py-3">
                      <select value={u.role || "user"} disabled={busy || u.id === user?.id} onChange={(e) => changeRole(u, e.target.value)} aria-label={`Role for ${u.email}`} className="rounded-full border border-border bg-background px-3 py-1.5 text-[0.74rem] disabled:opacity-50">
                        <option value="user"><Trans text="user"/></option>
                        <option value="admin"><Trans text="admin"/></option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button type="button" onClick={() => setDialog(u)} disabled={u.id === user?.id} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[0.72rem] font-medium text-muted-foreground hover:text-destructive disabled:opacity-40">
                        <Trash2 className="h-3 w-3" aria-hidden="true"/><Trans text="Delete"/></button>
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </section>

      {pages > 1 && (<div className="mt-4 flex items-center justify-center gap-2">
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="rounded-full border border-border px-4 py-2 text-[0.76rem] font-medium disabled:opacity-40"><Trans text="Previous"/></button>
          <span className="text-[0.76rem] text-muted-foreground"><Trans text="Page"/>{page}<Trans text="of"/>{pages}
          </span>
          <button type="button" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages} className="rounded-full border border-border px-4 py-2 text-[0.76rem] font-medium disabled:opacity-40"><Trans text="Next"/></button>
        </div>)}

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-secondary/50 px-4 py-3 text-[0.72rem] text-muted-foreground">
        <UserCog className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true"/><Trans text="Administrator actions are written to the audit log. Deleting an account removes the person's&#xA;        access; their learning records remain associated with the account identifier."/></p>

      <Dialog open={Boolean(dialog)} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle><Trans text="Delete"/>{dialog?.full_name || dialog?.email}?</DialogTitle>
            <DialogDescription><Trans text="This removes the account permanently. This action cannot be undone."/></DialogDescription>
          </DialogHeader>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setDialog(null)} className="flex-1 rounded-full border border-border px-4 py-2.5 text-[0.82rem] font-medium"><Trans text="Cancel"/></button>
            <button type="button" disabled={busy} onClick={() => remove(dialog)} className="flex-1 rounded-full bg-destructive px-4 py-2.5 text-[0.82rem] font-semibold text-destructive-foreground disabled:opacity-60">
              {busy ? "Deleting…" : <Trans text="Delete account"/>}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>);
}
