import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Heart, ChevronDown, Library } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { getHadiths } from "@/lib/server-fns";
import { PageHeader } from "@/components/app/PageHeader";
import { useLang } from "@/lib/i18n";
export const Route = createFileRoute("/_authed/_app/hadith/")({
    head: () => ({ meta: [{ title: translateUI("Hadith Library — AyahPath") }] }),
    component: HadithLibraryPage,
});
const asItems = (res) => res?.items ?? res ?? [];
function HadithLibraryPage() {
    const { lang } = useLang();
    const contentLang = lang === "fr" ? "fr" : "en";
    const [book, setBook] = useState("bukhari");
    const [section, setSection] = useState("");
    const [query, setQuery] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [favorites, setFavorites] = useState(new Set());
    useEffect(() => {
        appClient.entities.Favorite.filter({ kind: "hadith" }, { limit: 300 })
            .then((res) => setFavorites(new Set(asItems(res).map((f) => f.ref_id))))
            .catch(() => { });
    }, []);
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        getHadiths({
            data: {
                book,
                lang: contentLang,
                section: section ? Number(section) : undefined,
                query: searchTerm || undefined,
                page,
            },
        })
            .then((res) => {
            if (!active)
                return;
            setResult((prev) => {
                if (page === 1 || !prev || prev.book?.id !== res.book?.id)
                    return res;
                return { ...res, items: [...prev.items, ...res.items] };
            });
            setLoading(false);
        })
            .catch(() => {
            if (active) {
                setError(translateUI("The Hadith source could not be reached. Please try again."));
                setLoading(false);
            }
        });
        return () => {
            active = false;
        };
    }, [book, section, searchTerm, page, contentLang]);
    const toggleFavorite = async (hadith) => {
        const refId = `${book}:${hadith.number}`;
        try {
            if (favorites.has(refId)) {
                const list = await appClient.entities.Favorite.filter({ kind: "hadith", ref_id: refId }, { limit: 1 });
                const record = asItems(list)[0];
                if (record)
                    await appClient.entities.Favorite.delete(record.id);
                setFavorites((prev) => {
                    const next = new Set(prev);
                    next.delete(refId);
                    return next;
                });
            }
            else {
                await appClient.entities.Favorite.create({
                    kind: "hadith",
                    ref_id: refId,
                    title: `${result?.book?.name || book} · ${hadith.reference}`,
                    arabic: hadith.arabic?.slice(0, 400),
                    source: `${result?.book?.name || book} ${hadith.reference}`,
                });
                setFavorites((prev) => new Set(prev).add(refId));
                toast.success(translateUI("Saved to favourites."));
            }
        }
        catch {
            toast.error(translateUI("The favourite could not be updated."));
        }
    };
    return (<div>
      <PageHeader eyebrow={translateUI("Hadith Library")} title={translateUI("Explore authentic teachings and guidance")} description="Collections are loaded from a published Hadith dataset. Reference numbers are shown as the source provides them."/>

      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1.4fr]">
        <label className="block text-[0.78rem] font-medium"><Trans text="Collection"/><select value={book} onChange={(e) => {
            setBook(e.target.value);
            setSection("");
            setPage(1);
            setResult(null);
        }} className="mt-1.5 w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm">
            {(result?.books || []).map((b) => (<option key={b.id} value={b.id}>
                {b.name}
              </option>))}
            {!result?.books && <option value="bukhari"><Trans text="Sahih al-Bukhari"/></option>}
          </select>
        </label>

        <label className="block text-[0.78rem] font-medium"><Trans text="Chapter"/><select value={section} onChange={(e) => {
            setSection(e.target.value);
            setPage(1);
        }} className="mt-1.5 w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm">
            <option value=""><Trans text="All chapters"/></option>
            {(result?.sections || []).map((s) => (<option key={s.number} value={s.number}>
                {s.number}. {s.name}
              </option>))}
          </select>
        </label>

        <form onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearchTerm(query);
        }} className="relative self-end">
          <Search className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={translateUI("Search text in this collection")} aria-label={translateUI("Search hadith")} className="w-full rounded-xl border border-input bg-card py-2.5 pe-4 ps-10 text-[0.85rem]"/>
        </form>
      </div>

      {error && (<div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-6 text-center">
          <p className="text-[0.82rem] text-destructive">{error}</p>
          <button type="button" onClick={() => {
                setPage(1);
                setSearchTerm("");
            }} className="mt-3 rounded-full bg-primary px-4 py-2 text-[0.78rem] font-semibold text-primary-foreground"><Trans text="Reload the collection"/></button>
        </div>)}

      {!error && (<section className="mt-4 rounded-2xl border border-border/80 bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {result?.book?.name || "Collection"}
            </h2>
            <span className="text-[0.72rem] text-muted-foreground">
              {result ? `${result.total} hadith${result.total === 1 ? "" : "s"}` : ""}
            </span>
          </div>

          {loading && page === 1 ? (<div className="mt-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (<div key={i} className="h-32 animate-pulse rounded-xl bg-secondary"/>))}
            </div>) : result?.items?.length ? (<ul className="mt-3 space-y-3">
              {result.items.map((hadith) => {
                    const refId = `${book}:${hadith.number}`;
                    return (<li key={hadith.number} className="rounded-xl border border-border/80 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link to="/hadith/$book/$number" params={{ book, number: String(hadith.number) }} className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-gold hover:underline">
                        {result.book?.name} · {hadith.reference}
                      </Link>
                      <button type="button" onClick={() => toggleFavorite(hadith)} aria-pressed={favorites.has(refId)} aria-label={translateUI("Save hadith to favourites")} className={`flex h-8 w-8 items-center justify-center rounded-full border ${favorites.has(refId) ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
                        <Heart className="h-3.5 w-3.5" fill={favorites.has(refId) ? "currentColor" : "none"}/>
                      </button>
                    </div>

                    {hadith.arabic && (<p dir="rtl" lang="ar" className="font-arabic mt-3 text-xl leading-loose">
                        {hadith.arabic.length > 420 ? `${hadith.arabic.slice(0, 420)}…` : hadith.arabic}
                      </p>)}
                    <p className="mt-2 line-clamp-4 text-[0.85rem] leading-relaxed text-muted-foreground">
                      {hadith.text}
                    </p>
                    <Link to="/hadith/$book/$number" params={{ book, number: String(hadith.number) }} className="mt-3 inline-block text-[0.75rem] font-medium text-primary hover:underline"><Trans text="Read full hadith"/></Link>
                  </li>);
                })}
            </ul>) : (!loading && (<div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <Library className="h-6 w-6 text-muted-foreground" aria-hidden="true"/>
                <p className="mt-3 font-heading text-xl font-semibold"><Trans text="No hadith matches this search"/></p>
                <p className="mt-1 text-[0.8rem] text-muted-foreground"><Trans text="Try another word, chapter or collection."/></p>
              </div>))}

          {result && result.items?.length < result.total && (<button type="button" onClick={() => setPage((p) => p + 1)} disabled={loading} className="mx-auto mt-5 flex items-center gap-1.5 rounded-full border border-border px-5 py-2.5 text-[0.8rem] font-medium disabled:opacity-60">
              {loading ? "Loading…" : <Trans text="Load more"/>}
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true"/>
            </button>)}
        </section>)}
    </div>);
}
