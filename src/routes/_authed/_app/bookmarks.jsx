import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, FolderPlus, Trash2, Pencil, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { formatDate } from "@/lib/quran-client";
import { useLang } from "@/lib/i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
export const Route = createFileRoute("/_authed/_app/bookmarks")({
    head: () => ({ meta: [{ title: translateUI("Bookmarks & Collections — AyahPath") }] }),
    component: BookmarksPage,
});
function BookmarksPage() {
    const { lang } = useLang();
    const [bookmarks, setBookmarks] = useState([]);
    const [collections, setCollections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeCollection, setActiveCollection] = useState("all");
    const [newName, setNewName] = useState("");
    const [dialog, setDialog] = useState(null);
    const [renameValue, setRenameValue] = useState("");
    const load = async () => {
        setLoading(true);
        const [bPage, cPage] = await Promise.all([
            appClient.entities.Bookmark.list({ sort: "-created_date", limit: 300 }),
            appClient.entities.Collection.list({ sort: "name", limit: 100 }),
        ]);
        setBookmarks(bPage?.items ?? bPage ?? []);
        setCollections(cPage?.items ?? cPage ?? []);
        setLoading(false);
    };
    useEffect(() => {
        load().catch(() => setLoading(false));
    }, []);
    const filtered = useMemo(() => {
        if (activeCollection === "all")
            return bookmarks;
        if (activeCollection === "none")
            return bookmarks.filter((b) => !b.collection_id);
        return bookmarks.filter((b) => b.collection_id === activeCollection);
    }, [bookmarks, activeCollection]);
    const createCollection = async (e) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name)
            return;
        try {
            await appClient.entities.Collection.create({ name });
            setNewName("");
            await load();
            toast.success(translateUI("Collection created."));
        }
        catch {
            toast.error(translateUI("The collection could not be created."));
        }
    };
    const renameCollection = async () => {
        const name = renameValue.trim();
        if (!name || !dialog?.collection)
            return;
        try {
            await appClient.entities.Collection.update(dialog.collection.id, { name });
            setDialog(null);
            await load();
            toast.success(translateUI("Collection renamed."));
        }
        catch {
            toast.error(translateUI("The rename failed."));
        }
    };
    const deleteCollection = async (collection) => {
        try {
            await appClient.entities.Collection.delete(collection.id);
            const children = bookmarks.filter((b) => b.collection_id === collection.id);
            await Promise.all(children.map((b) => appClient.entities.Bookmark.update(b.id, { collection_id: "" })));
            setDialog(null);
            if (activeCollection === collection.id)
                setActiveCollection("all");
            await load();
            toast.success(translateUI("Collection deleted. Its verses are still saved."));
        }
        catch {
            toast.error(translateUI("The collection could not be deleted."));
        }
    };
    const deleteBookmark = async (bookmark) => {
        try {
            await appClient.entities.Bookmark.delete(bookmark.id);
            await load();
            toast.success(translateUI("Bookmark removed."));
        }
        catch {
            toast.error(translateUI("The bookmark could not be removed."));
        }
    };
    return (<div>
      <PageHeader eyebrow={translateUI("Bookmarks & Collections")} title={translateUI("Verses you want to return to")} description="Everything here is private to your account. Organise verses into collections for memorization, revision or reflection."/>

      <div className="grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
        <aside className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Collections"/></h2>

          <div className="mt-3 space-y-1">
            <button type="button" onClick={() => setActiveCollection("all")} className={`w-full rounded-xl px-3 py-2 text-start text-[0.82rem] font-medium ${activeCollection === "all" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}><Trans text="All bookmarks ·"/>{bookmarks.length}
            </button>
            <button type="button" onClick={() => setActiveCollection("none")} className={`w-full rounded-xl px-3 py-2 text-start text-[0.82rem] font-medium ${activeCollection === "none" ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}><Trans text="Unfiled ·"/>{bookmarks.filter((b) => !b.collection_id).length}
            </button>
            {collections.map((c) => (<div key={c.id} className="group flex items-center gap-1">
                <button type="button" onClick={() => setActiveCollection(c.id)} className={`flex-1 rounded-xl px-3 py-2 text-start text-[0.82rem] font-medium ${activeCollection === c.id ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
                  {c.name} · {bookmarks.filter((b) => b.collection_id === c.id).length}
                </button>
                <button type="button" onClick={() => {
                setRenameValue(c.name);
                setDialog({ type: "rename", collection: c });
            }} className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:text-foreground" aria-label={`Rename ${c.name}`}>
                  <Pencil className="h-3 w-3"/>
                </button>
                <button type="button" onClick={() => setDialog({ type: "delete", collection: c })} className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:text-destructive" aria-label={`Delete ${c.name}`}>
                  <Trash2 className="h-3 w-3"/>
                </button>
              </div>))}
          </div>

          <form onSubmit={createCollection} className="mt-4 flex gap-2">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={translateUI("New collection")} aria-label={translateUI("New collection name")} className="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2 text-[0.8rem]"/>
            <button type="submit" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground" aria-label={translateUI("Create collection")}>
              <FolderPlus className="h-4 w-4"/>
            </button>
          </form>
        </aside>

        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Saved verses"/></h2>

          {loading ? (<div className="mt-4 h-32 animate-pulse rounded-xl bg-secondary"/>) : filtered.length === 0 ? (<div className="mt-4">
              <EmptyState icon={Bookmark} title=<Trans text="No verses saved here yet"/> description=<Trans text="Open the Quran reader and use the bookmark action on any verse."/> action={{ label: "Open the Quran", to: "/quran" }}/>
            </div>) : (<ul className="mt-3 divide-y divide-border">
              {filtered.map((b) => (<li key={b.id} className="flex items-start gap-3 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.85rem] font-medium">
                      {b.surah_name || `Surah ${b.surah}`}<Trans text="· ayah"/>{b.ayah}
                    </p>
                    {b.text_preview && (<p className="mt-0.5 line-clamp-2 text-[0.76rem] text-muted-foreground">
                        {b.text_preview}
                      </p>)}
                    <p className="mt-1 text-[0.68rem] text-muted-foreground"><Trans text="Saved"/>{formatDate(b.created_date, lang)}
                      {b.collection_id
                    ? ` · ${collections.find((c) => c.id === b.collection_id)?.name || "Collection"}`
                    : ""}
                    </p>
                  </div>
                  <Link to="/quran/$surah" params={{ surah: String(b.surah) }} search={{ ayah: b.ayah }} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[0.72rem] font-medium"><Trans text="Open"/><ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true"/>
                  </Link>
                  <button type="button" onClick={() => deleteBookmark(b)} className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-destructive" aria-label={translateUI("Remove bookmark")}>
                    <Trash2 className="h-3.5 w-3.5"/>
                  </button>
                </li>))}
            </ul>)}
        </section>
      </div>

      <Dialog open={Boolean(dialog)} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-w-md">
          {dialog?.type === "rename" && (<>
              <DialogHeader>
                <DialogTitle><Trans text="Rename collection"/></DialogTitle>
                <DialogDescription><Trans text="Give this collection a clearer name."/></DialogDescription>
              </DialogHeader>
              <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm" aria-label={translateUI("Collection name")}/>
              <button type="button" onClick={renameCollection} className="mt-3 w-full rounded-full bg-primary px-5 py-2.5 text-[0.82rem] font-semibold text-primary-foreground"><Trans text="Save name"/></button>
            </>)}
          {dialog?.type === "delete" && (<>
              <DialogHeader>
                <DialogTitle><Trans text="Delete &quot;"/>{dialog.collection?.name}"?</DialogTitle>
                <DialogDescription><Trans text="The collection will be removed. The verses inside it stay in your bookmarks, unfiled."/></DialogDescription>
              </DialogHeader>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setDialog(null)} className="flex-1 rounded-full border border-border px-4 py-2.5 text-[0.82rem] font-medium"><Trans text="Cancel"/></button>
                <button type="button" onClick={() => deleteCollection(dialog.collection)} className="flex-1 rounded-full bg-destructive px-4 py-2.5 text-[0.82rem] font-semibold text-destructive-foreground"><Trans text="Delete"/></button>
              </div>
            </>)}
        </DialogContent>
      </Dialog>
    </div>);
}
