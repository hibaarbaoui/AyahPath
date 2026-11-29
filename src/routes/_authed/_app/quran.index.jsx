import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, BookOpen, ArrowRight, SlidersHorizontal } from "lucide-react";
import { appClient } from "@/api/ayahpathClient";
import { getSurahList } from "@/lib/server-fns";
import { PageHeader } from "@/components/app/PageHeader";
import { SurahCard } from "@/components/quran/SurahCard";
export const Route = createFileRoute("/_authed/_app/quran/")({
    head: () => ({ meta: [{ title: translateUI("Quran Library — AyahPath") }] }),
    component: QuranLibraryPage,
});
const FILTERS = [
    { id: "all", label: "All surahs" },
    { id: "Meccan", label: "Meccan" },
    { id: "Medinan", label: "Medinan" },
];
export default function QuranLibraryPage() {
    const [surahs, setSurahs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");
    const [progress, setProgress] = useState(null);
    const load = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await getSurahList();
            setSurahs(data.surahs);
        }
        catch (e) {
            setError("We could not load the surah list from the Quran source. Please try again.");
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        load();
        appClient.entities.ReadingProgress.list({ sort: "-updated_date", limit: 1 })
            .then((page) => setProgress((page?.items ?? page ?? [])[0] || null))
            .catch(() => setProgress(null));
    }, []);
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return surahs.filter((s) => {
            const matchesFilter = filter === "all" || s.revelationType === filter;
            const matchesQuery = !q ||
                s.englishName.toLowerCase().includes(q) ||
                s.englishNameTranslation.toLowerCase().includes(q) ||
                s.name.includes(query.trim()) ||
                String(s.number) === q;
            return matchesFilter && matchesQuery;
        });
    }, [surahs, query, filter]);
    return (<div>
      <PageHeader eyebrow={translateUI("The Holy Quran")} title={translateUI("Explore and continue your journey")} description="All 114 surahs with Uthmani text, translations and recitation. Surah data is loaded from a verified Quran source."/>

      {progress && (<Link to="/quran/$surah" params={{ surah: String(progress.surah) }} search={{ ayah: progress.ayah }} className="mb-5 flex items-center justify-between gap-4 rounded-2xl bg-primary px-5 py-4 text-primary-foreground">
          <div className="min-w-0">
            <p className="text-[0.62rem] uppercase tracking-[0.2em] text-primary-foreground/60"><Trans text="Continue reading"/></p>
            <p className="mt-0.5 truncate font-heading text-xl font-semibold">
              {progress.surah_name || `Surah ${progress.surah}`}<Trans text="· ayah"/>{progress.ayah}
            </p>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 rtl:rotate-180" aria-hidden="true"/>
        </Link>)}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={translateUI("Search by name, translation or number")} aria-label={translateUI("Search surahs")} className="w-full rounded-full border border-input bg-card py-2.5 pe-4 ps-10 text-[0.85rem] outline-none focus-visible:ring-2 focus-visible:ring-ring"/>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-card p-1" role="group" aria-label={translateUI("Filter by revelation type")}>
          <SlidersHorizontal className="ms-2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true"/>
          {FILTERS.map((f) => (<button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className={`rounded-full px-3 py-1.5 text-[0.75rem] font-medium transition-colors ${filter === f.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {translateUI(f.label)}
            </button>))}
        </div>
      </div>

      <div className="mt-5">
        {loading && (<div className="grid gap-2.5 sm:grid-cols-2">
            {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="h-[74px] animate-pulse rounded-2xl bg-secondary"/>))}
          </div>)}

        {!loading && error && (<div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-8 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <button type="button" onClick={load} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"><Trans text="Try again"/></button>
          </div>)}

        {!loading && !error && filtered.length === 0 && (<div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
            <BookOpen className="h-6 w-6 text-muted-foreground" aria-hidden="true"/>
            <p className="mt-3 font-heading text-xl font-semibold"><Trans text="No surah matches your search"/></p>
            <p className="mt-1 text-[0.82rem] text-muted-foreground"><Trans text="Try a different name, translation or surah number."/></p>
          </div>)}

        {!loading && !error && filtered.length > 0 && (<div className="grid gap-2.5 sm:grid-cols-2">
            {filtered.map((s) => (<SurahCard key={s.number} surah={s}/>))}
          </div>)}
      </div>
    </div>);
}
