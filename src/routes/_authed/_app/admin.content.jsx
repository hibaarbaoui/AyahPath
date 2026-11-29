import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Trash2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { ADHKAR_CATEGORIES } from "@/lib/adhkar";
import { PageHeader } from "@/components/app/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { formatDate } from "@/lib/quran-client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
export const Route = createFileRoute("/_authed/_app/admin/content")({
    head: () => ({ meta: [{ title: translateUI("Content Management — AyahPath") }] }),
    component: AdminContentPage,
});
const asItems = (res) => res?.items ?? res ?? [];
const EMPTY = {
    category: "morning",
    title: "",
    arabic: "",
    translation_en: "",
    translation_fr: "",
    transliteration: "",
    reference: "",
    repeat_count: 1,
    sort_order: 0,
    published: true,
};
const TABS = [
    { id: "adhkar", label: "Adhkar" },
    { id: "hadith", label: "Hadith" },
    { id: "audit", label: "Audit log" },
];
function AdminContentPage() {
    const { user } = useAuth();
    const [tab, setTab] = useState("adhkar");
    const [items, setItems] = useState([]);
    const [audit, setAudit] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialog, setDialog] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [busy, setBusy] = useState(false);
    const load = async () => {
        setLoading(true);
        const [a, l] = await Promise.all([
            appClient.entities.AdhkarItem.list({ sort: "sort_order", limit: 300 }),
            appClient.entities.AuditLog.list({ sort: "-created_date", limit: 100 }),
        ]);
        setItems(asItems(a));
        setAudit(asItems(l));
        setLoading(false);
    };
    useEffect(() => {
        if (user?.role === "admin")
            load().catch(() => setLoading(false));
        else
            setLoading(false);
    }, [user]);
    const log = (action, target, detail) => {
        appClient.entities.AuditLog.create({ action, target, detail }).catch(() => { });
    };
    const openNew = () => {
        setForm(EMPTY);
        setDialog({ type: "edit", item: null });
    };
    const openEdit = (item) => {
        setForm({ ...EMPTY, ...item });
        setDialog({ type: "edit", item });
    };
    const save = async (e) => {
        e.preventDefault();
        if (!form.arabic.trim() || !form.category) {
            toast.error(translateUI("Arabic text and category are required."));
            return;
        }
        setBusy(true);
        try {
            const payload = {
                category: form.category,
                title: form.title,
                arabic: form.arabic,
                translation_en: form.translation_en,
                translation_fr: form.translation_fr,
                transliteration: form.transliteration,
                reference: form.reference,
                repeat_count: Number(form.repeat_count) || 0,
                sort_order: Number(form.sort_order) || 0,
                published: Boolean(form.published),
            };
            if (dialog.item) {
                await appClient.entities.AdhkarItem.update(dialog.item.id, payload);
                log("adhkar_updated", form.title || form.category, "Adhkar entry updated");
            }
            else {
                await appClient.entities.AdhkarItem.create(payload);
                log("adhkar_created", form.title || form.category, "Adhkar entry created");
            }
            setDialog(null);
            await load();
            toast.success(translateUI("Content saved."));
        }
        catch {
            toast.error(translateUI("The content could not be saved."));
        }
        finally {
            setBusy(false);
        }
    };
    const togglePublished = async (item) => {
        try {
            await appClient.entities.AdhkarItem.update(item.id, { published: !item.published });
            log("adhkar_visibility", item.title || item.category, `Published: ${!item.published}`);
            await load();
        }
        catch {
            toast.error(translateUI("The visibility could not be changed."));
        }
    };
    const remove = async (item) => {
        setBusy(true);
        try {
            await appClient.entities.AdhkarItem.delete(item.id);
            log("adhkar_deleted", item.title || item.category, "Adhkar entry deleted");
            setDialog(null);
            await load();
            toast.success(translateUI("Entry deleted."));
        }
        catch {
            toast.error(translateUI("The entry could not be deleted."));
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
    return (<div>
      <PageHeader eyebrow={translateUI("Content Management")} title={translateUI("Curated Islamic content")} description="Every entry keeps its source reference. Nothing is published without one where the source provides it." actions={tab === "adhkar" ? (<button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[0.78rem] font-semibold text-primary-foreground">
              <Plus className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="New adhkar"/></button>) : null}/>

      <div className="mb-4 flex gap-1.5 rounded-full border border-border bg-card p-1">
        {TABS.map((t) => (<button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={`rounded-full px-4 py-1.5 text-[0.78rem] font-medium transition-colors ${tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {translateUI(t.label)}
          </button>))}
      </div>

      {loading ? (<div className="h-48 animate-pulse rounded-2xl bg-secondary"/>) : tab === "adhkar" ? (<section className="overflow-hidden rounded-2xl border border-border/80 bg-card">
          {items.length === 0 ? (<p className="px-5 py-12 text-center text-[0.85rem] text-muted-foreground"><Trans text="No adhkar entries yet. Create the first one."/></p>) : (<div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-[0.82rem]">
                <thead className="bg-secondary/50 text-[0.66rem] uppercase tracking-[0.12em] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold"><Trans text="Title"/></th>
                    <th className="px-4 py-3 text-start font-semibold"><Trans text="Category"/></th>
                    <th className="px-4 py-3 text-start font-semibold"><Trans text="Reference"/></th>
                    <th className="px-4 py-3 text-start font-semibold"><Trans text="Status"/></th>
                    <th className="px-4 py-3 text-end font-semibold"><Trans text="Actions"/></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => (<tr key={item.id}>
                      <td className="px-4 py-3 font-medium">{item.title || "—"}</td>
                      <td className="px-4 py-3 capitalize text-muted-foreground">{item.category}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.reference || "—"}</td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => togglePublished(item)} className={`rounded-full px-2.5 py-1 text-[0.68rem] font-semibold ${item.published
                        ? "bg-primary/10 text-primary"
                        : "bg-secondary text-muted-foreground"}`}>
                          {item.published ? <Trans text="Published"/> : "Draft"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => openEdit(item)} className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground" aria-label={translateUI("Edit entry")}>
                            <Pencil className="h-3 w-3"/>
                          </button>
                          <button type="button" onClick={() => setDialog({ type: "delete", item })} className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-destructive" aria-label={translateUI("Delete entry")}>
                            <Trash2 className="h-3 w-3"/>
                          </button>
                        </div>
                      </td>
                    </tr>))}
                </tbody>
              </table>
            </div>)}
        </section>) : tab === "hadith" ? (<section className="rounded-2xl border border-border/80 bg-card p-6">
          <h2 className="font-heading text-xl font-semibold"><Trans text="Hadith content"/></h2>
          <p className="mt-2 max-w-2xl text-[0.85rem] leading-relaxed text-muted-foreground"><Trans text="Hadith text, numbering and grading are read directly from the connected Hadith dataset and&#xA;            are not edited inside AyahPath. This keeps every reference exactly as its source published&#xA;            it. To change which collections are offered, the dataset connection itself is updated."/></p>
          <p className="mt-4 rounded-xl bg-secondary/60 px-4 py-3 text-[0.76rem] text-muted-foreground"><Trans text="Vocabulary and quiz content: the quiz uses real verses from the Quran source, and the&#xA;            vocabulary module stays hidden until a verified vocabulary dataset is connected."/></p>
        </section>) : (<section className="rounded-2xl border border-border/80 bg-card p-6">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Administrator actions"/></h2>
          {audit.length === 0 ? (<p className="mt-3 text-[0.82rem] text-muted-foreground"><Trans text="No administrative actions recorded yet."/></p>) : (<ul className="mt-3 divide-y divide-border">
              {audit.map((entry) => (<li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <p className="text-[0.82rem] font-medium">{entry.action.replace(/_/g, " ")}</p>
                    <p className="text-[0.72rem] text-muted-foreground">
                      {entry.target} · {entry.detail}
                    </p>
                  </div>
                  <span className="shrink-0 text-[0.7rem] text-muted-foreground">
                    {formatDate(entry.created_date)}
                  </span>
                </li>))}
            </ul>)}
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-secondary/50 px-4 py-3 text-[0.72rem] text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true"/><Trans text="The audit log records content and account changes. It never contains passwords or tokens."/></p>
        </section>)}

      <Dialog open={Boolean(dialog)} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          {dialog?.type === "edit" && (<>
              <DialogHeader>
                <DialogTitle>{dialog.item ? <Trans text="Edit adhkar entry"/> : <Trans text="New adhkar entry"/>}</DialogTitle>
                <DialogDescription><Trans text="Keep the Arabic text exactly as the source provides it, with its reference."/></DialogDescription>
              </DialogHeader>
              <form onSubmit={save} className="mt-2 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-[0.76rem] font-medium"><Trans text="Category"/><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
                      {ADHKAR_CATEGORIES.map((c) => (<option key={c.id} value={c.id}>
                          {translateUI(c.label)}
                        </option>))}
                    </select>
                  </label>
                  <label className="block text-[0.76rem] font-medium"><Trans text="Title"/><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"/>
                  </label>
                </div>

                <label className="block text-[0.76rem] font-medium"><Trans text="Arabic text"/><textarea dir="rtl" lang="ar" rows={3} value={form.arabic} onChange={(e) => setForm({ ...form, arabic: e.target.value })} className="font-arabic mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-lg"/>
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-[0.76rem] font-medium"><Trans text="English translation"/><textarea rows={3} value={form.translation_en} onChange={(e) => setForm({ ...form, translation_en: e.target.value })} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"/>
                  </label>
                  <label className="block text-[0.76rem] font-medium"><Trans text="French translation"/><textarea rows={3} value={form.translation_fr} onChange={(e) => setForm({ ...form, translation_fr: e.target.value })} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"/>
                  </label>
                </div>

                <label className="block text-[0.76rem] font-medium"><Trans text="Transliteration"/><input value={form.transliteration} onChange={(e) => setForm({ ...form, transliteration: e.target.value })} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"/>
                </label>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block text-[0.76rem] font-medium sm:col-span-2"><Trans text="Reference"/><input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder={translateUI("e.g. Sahih al-Bukhari 6306")} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"/>
                  </label>
                  <label className="block text-[0.76rem] font-medium"><Trans text="Repetitions"/><input type="number" min={0} value={form.repeat_count} onChange={(e) => setForm({ ...form, repeat_count: e.target.value })} className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"/>
                  </label>
                </div>

                <label className="flex items-center gap-2 text-[0.78rem] font-medium">
                  <input type="checkbox" checked={Boolean(form.published)} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="h-4 w-4 accent-[hsl(var(--primary))]"/><Trans text="Published"/></label>

                <button type="submit" disabled={busy} className="w-full rounded-full bg-primary px-5 py-2.5 text-[0.82rem] font-semibold text-primary-foreground disabled:opacity-60">
                  {busy ? "Saving…" : <Trans text="Save entry"/>}
                </button>
              </form>
            </>)}

          {dialog?.type === "delete" && (<>
              <DialogHeader>
                <DialogTitle><Trans text="Delete this entry?"/></DialogTitle>
                <DialogDescription>
                  "{dialog.item?.title || dialog.item?.category}<Trans text="&quot; will be removed from the library."/></DialogDescription>
              </DialogHeader>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setDialog(null)} className="flex-1 rounded-full border border-border px-4 py-2.5 text-[0.82rem] font-medium"><Trans text="Cancel"/></button>
                <button type="button" disabled={busy} onClick={() => remove(dialog.item)} className="flex-1 rounded-full bg-destructive px-4 py-2.5 text-[0.82rem] font-semibold text-destructive-foreground disabled:opacity-60"><Trans text="Delete"/></button>
              </div>
            </>)}
        </DialogContent>
      </Dialog>
    </div>);
}
