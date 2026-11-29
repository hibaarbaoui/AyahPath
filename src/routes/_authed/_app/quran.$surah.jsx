import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Bookmark, Brain, Minus, Plus, Info, Pause, Play, Repeat, Type, } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { getSurah, getAyahStudy } from "@/lib/server-fns";
import { pickAyahAudio, TRANSLATIONS, RECITERS, todayISO } from "@/lib/quran-client";
import { usePreferences } from "@/components/app/usePreferences";
import { useLang } from "@/lib/i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
export const Route = createFileRoute("/_authed/_app/quran/$surah")({
    validateSearch: (search) => ({
        ayah: search.ayah ? Number(search.ayah) : undefined,
    }),
    head: () => ({ meta: [{ title: translateUI("Quran Reader — AyahPath") }] }),
    component: QuranReaderPage,
});
const STATUSES = [
    { id: "learning", label: "Learning" },
    { id: "in_progress", label: "In progress" },
    { id: "memorized", label: "Memorized" },
];
function QuranReaderPage() {
    const { surah } = Route.useParams();
    const { ayah: startAyah } = Route.useSearch();
    const { prefs, save } = usePreferences();
    const { t } = useLang();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [translation, setTranslation] = useState("en.sahih");
    const [fontSize, setFontSize] = useState(32);
    const [showTranslation, setShowTranslation] = useState(true);
    const [playing, setPlaying] = useState(null);
    const [repeat, setRepeat] = useState(false);
    const [bookmarked, setBookmarked] = useState(new Set());
    const [collections, setCollections] = useState([]);
    const [dialog, setDialog] = useState(null);
    const [details, setDetails] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const audioRef = useRef(null);
    const repeatRef = useRef(false);
    const progressId = useRef(null);
    const lastAyah = useRef(null);
    const logged = useRef(false);
    useEffect(() => {
        if (prefs?.translation_edition)
            setTranslation(prefs.translation_edition);
        if (prefs?.arabic_font_size)
            setFontSize(prefs.arabic_font_size);
    }, [prefs?.translation_edition, prefs?.arabic_font_size]);
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        getSurah({ data: { surah: Number(surah), translation, reciter: prefs?.reciter } })
            .then((result) => {
            if (active) {
                setData(result);
                setLoading(false);
            }
        })
            .catch(() => {
            if (active) {
                setError(translateUI("This surah could not be loaded from the Quran source. Please try again."));
                setLoading(false);
            }
        });
        return () => {
            active = false;
        };
    }, [surah, translation, prefs?.reciter]);
    useEffect(() => {
        repeatRef.current = repeat;
    }, [repeat]);
    const savePosition = useCallback(async (ayahNumber) => {
        if (!data || !ayahNumber)
            return;
        const payload = {
            surah: data.surah.number,
            surah_name: data.surah.englishName,
            ayah: ayahNumber,
            surah_ayahs: data.surah.numberOfAyahs,
        };
        try {
            if (progressId.current) {
                await appClient.entities.ReadingProgress.update(progressId.current, payload);
            }
            else {
                const record = await appClient.entities.ReadingProgress.create(payload);
                progressId.current = record.id;
            }
        }
        catch {
            /* position saving is best effort */
        }
    }, [data]);
    useEffect(() => {
        if (!data)
            return;
        let cancelled = false;
        appClient.entities.ReadingProgress.list({ sort: "-updated_date", limit: 1 }).then((page) => {
            const existing = (page?.items ?? page ?? [])[0];
            if (!cancelled && existing)
                progressId.current = existing.id;
        });
        appClient.entities.Bookmark.filter({ surah: data.surah.number }, { limit: 500 }).then((page) => {
            const items = page?.items ?? page ?? [];
            if (!cancelled)
                setBookmarked(new Set(items.map((b) => b.ayah)));
        });
        appClient.entities.Collection.list({ sort: "-created_date", limit: 100 }).then((page) => {
            if (!cancelled)
                setCollections(page?.items ?? page ?? []);
        });
        if (!logged.current) {
            logged.current = true;
            appClient.entities.Activity.create({
                type: "reading",
                label: `Opened ${data.surah.englishName}`,
                surah: data.surah.number,
                ayah: startAyah || 1,
                count: 1,
                activity_date: todayISO(),
            }).catch(() => { });
        }
        lastAyah.current = startAyah || 1;
        savePosition(startAyah || 1);
        const elements = document.querySelectorAll("[data-ayah]");
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting)
                    lastAyah.current = Number(entry.target.dataset.ayah);
            });
        }, { rootMargin: "-45% 0px -45% 0px" });
        elements.forEach((el) => observer.observe(el));
        const timer = window.setInterval(() => savePosition(lastAyah.current), 12000);
        return () => {
            cancelled = true;
            observer.disconnect();
            window.clearInterval(timer);
        };
    }, [data, startAyah, savePosition]);
    useEffect(() => {
        if (!data || !startAyah)
            return;
        const el = document.querySelector(`[data-ayah="${startAyah}"]`);
        if (el)
            el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, [data, startAyah]);
    const togglePlay = (ayah) => {
        if (!audioRef.current)
            audioRef.current = new Audio();
        const el = audioRef.current;
        if (playing === ayah.number) {
            el.pause();
            setPlaying(null);
            return;
        }
        el.src = pickAyahAudio(ayah, prefs?.reciter || "ar.alafasy");
        el.onended = () => {
            if (repeatRef.current) {
                el.currentTime = 0;
                el.play().catch(() => setPlaying(null));
            }
            else {
                setPlaying(null);
            }
        };
        el.play()
            .then(() => setPlaying(ayah.number))
            .catch(() => {
            setPlaying(null);
            toast.error(translateUI("Recitation could not be played. Check your connection and try again."));
        });
    };
    const addBookmark = async (ayah, collectionId) => {
        try {
            await appClient.entities.Bookmark.create({
                surah: data.surah.number,
                surah_name: data.surah.englishName,
                ayah: ayah.numberInSurah,
                text_preview: ayah.translation?.slice(0, 160) || "",
                collection_id: collectionId || "",
            });
            setBookmarked((prev) => new Set(prev).add(ayah.numberInSurah));
            setDialog(null);
            toast.success(translateUI("Verse saved to your bookmarks."));
        }
        catch {
            toast.error(translateUI("The bookmark could not be saved."));
        }
    };
    const setMemorization = async (ayah, status) => {
        try {
            const existing = await appClient.entities.Memorization.filter({ surah: data.surah.number, ayah: ayah.numberInSurah }, { limit: 1 });
            const record = (existing?.items ?? existing ?? [])[0];
            const payload = {
                surah: data.surah.number,
                surah_name: data.surah.englishName,
                ayah: ayah.numberInSurah,
                arabic: ayah.text,
                translation: ayah.translation,
                status,
                updated_on: todayISO(),
            };
            if (record)
                await appClient.entities.Memorization.update(record.id, payload);
            else
                await appClient.entities.Memorization.create(payload);
            setDialog(null);
            toast.success(`Verse marked as ${STATUSES.find((s) => s.id === status)?.label.toLowerCase()}.`);
        }
        catch {
            toast.error(translateUI("Your memorization status could not be saved."));
        }
    };
    const openDetails = async (ayah) => {
        setDialog({ type: "details", ayah });
        setDetailsLoading(true);
        setDetails(null);
        try {
            const result = await getAyahStudy({
                data: { surah: data.surah.number, ayah: ayah.numberInSurah, translation },
            });
            setDetails(result);
        }
        catch {
            setDetails(null);
        }
        finally {
            setDetailsLoading(false);
        }
    };
    const changeFontSize = (delta) => {
        const next = Math.min(64, Math.max(22, fontSize + delta));
        setFontSize(next);
        save({ arabic_font_size: next }).catch(() => { });
    };
    if (loading) {
        return (<div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (<div key={i} className="h-28 animate-pulse rounded-2xl bg-secondary"/>))}
      </div>);
    }
    if (error || !data) {
        return (<div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
        <p className="text-sm text-destructive">{error || "This surah is unavailable."}</p>
        <Link to="/quran" className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"><Trans text="Back to the library"/></Link>
      </div>);
    }
    return (<div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link to="/quran" className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/><Trans text="Quran library"/></Link>
        <div className="flex items-center gap-1.5">
          {data.surah.number > 1 && (<Link to="/quran/$surah" params={{ surah: String(data.surah.number - 1) }} className="rounded-full border border-border px-3 py-1.5 text-[0.75rem] font-medium"><Trans text="Previous"/></Link>)}
          {data.surah.number < 114 && (<Link to="/quran/$surah" params={{ surah: String(data.surah.number + 1) }} className="rounded-full border border-border px-3 py-1.5 text-[0.75rem] font-medium"><Trans text="Next"/></Link>)}
        </div>
      </div>

      <header className="rounded-2xl border border-border/80 bg-card p-6 text-center">
        <p className="text-[0.65rem] uppercase tracking-[0.24em] text-muted-foreground"><Trans text="Surah"/>{data.surah.number} · {data.surah.revelationType} · {data.surah.numberOfAyahs}<Trans text="ayahs"/></p>
        <h1 dir="rtl" lang="ar" className="font-arabic mt-3 text-4xl leading-snug">
          {data.surah.name}
        </h1>
        <p className="mt-2 font-heading text-xl font-medium">{data.surah.englishName}</p>
        <p className="text-[0.8rem] text-muted-foreground">{data.surah.englishNameTranslation}</p>
      </header>

      <div className="sticky top-0 z-20 -mx-1 mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-border/80 bg-background/95 px-3 py-2.5 backdrop-blur">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => changeFontSize(-2)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border" aria-label={translateUI("Decrease Arabic text size")}>
            <Minus className="h-3.5 w-3.5"/>
          </button>
          <span className="w-9 text-center text-[0.7rem] tabular-nums text-muted-foreground">
            <Type className="mx-auto h-3.5 w-3.5" aria-hidden="true"/>
          </span>
          <button type="button" onClick={() => changeFontSize(2)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border" aria-label={translateUI("Increase Arabic text size")}>
            <Plus className="h-3.5 w-3.5"/>
          </button>
        </div>

        <select value={translation} onChange={(e) => {
            setTranslation(e.target.value);
            save({ translation_edition: e.target.value }).catch(() => { });
        }} aria-label={translateUI("Translation")} className="rounded-full border border-border bg-card px-3 py-1.5 text-[0.75rem]">
          {TRANSLATIONS.map((tr) => (<option key={tr.id} value={tr.id}>
              {tr.language.toUpperCase()} — {tr.label}
            </option>))}
        </select>

        <button type="button" onClick={() => setShowTranslation((v) => !v)} aria-pressed={showTranslation} className={`rounded-full border px-3 py-1.5 text-[0.75rem] font-medium ${showTranslation ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}><Trans text="Translation"/></button>

        <button type="button" onClick={() => setRepeat((v) => !v)} aria-pressed={repeat} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.75rem] font-medium ${repeat ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
          <Repeat className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Repeat verse"/></button>

        <span className="ms-auto hidden text-[0.7rem] text-muted-foreground sm:block"><Trans text="Reciter:"/>{RECITERS.find((r) => r.id === (prefs?.reciter || "ar.alafasy"))?.label}
        </span>
      </div>

      <ol className="mt-4 space-y-3">
        {data.ayahs.map((ayah) => (<li key={ayah.number} data-ayah={ayah.numberInSurah} className={`rounded-2xl border bg-card px-5 py-5 transition-colors ${playing === ayah.number ? "border-primary/40 bg-primary/[0.04]" : "border-border/80"}`}>
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-secondary px-2 text-[0.7rem] font-semibold tabular-nums text-primary">
                {ayah.numberInSurah}
              </span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => togglePlay(ayah)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border transition-colors hover:bg-secondary" aria-label={playing === ayah.number ? `Pause ayah ${ayah.numberInSurah}` : `Play ayah ${ayah.numberInSurah}`}>
                  {playing === ayah.number ? (<Pause className="h-3.5 w-3.5"/>) : (<Play className="h-3.5 w-3.5"/>)}
                </button>
                <button type="button" onClick={() => setDialog({ type: "bookmark", ayah })} className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors hover:bg-secondary ${bookmarked.has(ayah.numberInSurah) ? "border-primary text-primary" : "border-border"}`} aria-label={`Bookmark ayah ${ayah.numberInSurah}`}>
                  <Bookmark className="h-3.5 w-3.5" fill={bookmarked.has(ayah.numberInSurah) ? "currentColor" : "none"}/>
                </button>
                <button type="button" onClick={() => setDialog({ type: "memorize", ayah })} className="flex h-8 w-8 items-center justify-center rounded-full border border-border transition-colors hover:bg-secondary" aria-label={`Mark ayah ${ayah.numberInSurah} for memorization`}>
                  <Brain className="h-3.5 w-3.5"/>
                </button>
                <button type="button" onClick={() => openDetails(ayah)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border transition-colors hover:bg-secondary" aria-label={`Verse details for ayah ${ayah.numberInSurah}`}>
                  <Info className="h-3.5 w-3.5"/>
                </button>
              </div>
            </div>

            <p dir="rtl" lang="ar" className="font-arabic mt-4 text-end leading-[2.1]" style={{ fontSize: `${fontSize}px` }}>
              {ayah.text}
            </p>

            {showTranslation && ayah.translation && (<p className="mt-3 text-[0.88rem] leading-relaxed text-muted-foreground">
                {ayah.translation}
              </p>)}
          </li>))}
      </ol>

      <div className="mt-6 flex items-center justify-between">
        {data.surah.number > 1 ? (<Link to="/quran/$surah" params={{ surah: String(data.surah.number - 1) }} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-[0.8rem] font-medium">
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/><Trans text="Previous surah"/></Link>) : (<span />)}
        {data.surah.number < 114 && (<Link to="/quran/$surah" params={{ surah: String(data.surah.number + 1) }} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"><Trans text="Next surah"/><ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/>
          </Link>)}
      </div>

      <Dialog open={Boolean(dialog)} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-w-lg">
          {dialog?.type === "bookmark" && (<>
              <DialogHeader>
                <DialogTitle><Trans text="Save this verse"/></DialogTitle>
                <DialogDescription>
                  {data.surah.englishName}<Trans text="· ayah"/>{dialog.ayah.numberInSurah}
                </DialogDescription>
              </DialogHeader>
              <form className="mt-2 space-y-3" onSubmit={(e) => {
                e.preventDefault();
                const value = new FormData(e.currentTarget).get("collection");
                addBookmark(dialog.ayah, value);
            }}>
                <label className="block text-[0.8rem] font-medium"><Trans text="Collection"/><select name="collection" className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
                    <option value=""><Trans text="No collection"/></option>
                    {collections.map((c) => (<option key={c.id} value={c.id}>
                        {c.name}
                      </option>))}
                  </select>
                </label>
                <p className="text-[0.72rem] text-muted-foreground"><Trans text="Collections can be created from the Bookmarks page."/></p>
                <button type="submit" className="w-full rounded-full bg-primary px-5 py-2.5 text-[0.82rem] font-semibold text-primary-foreground"><Trans text="Save bookmark"/></button>
              </form>
            </>)}

          {dialog?.type === "memorize" && (<>
              <DialogHeader>
                <DialogTitle><Trans text="Memorization status"/></DialogTitle>
                <DialogDescription>
                  {data.surah.englishName}<Trans text="· ayah"/>{dialog.ayah.numberInSurah}
                </DialogDescription>
              </DialogHeader>
              <div className="mt-2 grid gap-2">
                {STATUSES.map((s) => (<button key={s.id} type="button" onClick={() => setMemorization(dialog.ayah, s.id)} className="rounded-xl border border-border px-4 py-3 text-start text-[0.85rem] font-medium transition-colors hover:bg-secondary">
                    {translateUI(s.label)}
                  </button>))}
              </div>
              <p className="mt-3 text-[0.72rem] text-muted-foreground"><Trans text="This is your own assessment. AyahPath does not verify memorization automatically."/></p>
            </>)}

          {dialog?.type === "details" && (<>
              <DialogHeader>
                <DialogTitle><Trans text="Verse details"/></DialogTitle>
                <DialogDescription>
                  {data.surah.englishName}<Trans text="· ayah"/>{dialog.ayah.numberInSurah}
                </DialogDescription>
              </DialogHeader>
              {detailsLoading ? (<div className="mt-2 h-24 animate-pulse rounded-xl bg-secondary"/>) : (<div className="mt-2 space-y-4">
                  <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-loose">
                    {dialog.ayah.text}
                  </p>
                  <p className="text-[0.85rem] leading-relaxed text-muted-foreground">
                    {dialog.ayah.translation}
                  </p>
                  {details?.tafsir ? (<div className="rounded-xl bg-secondary/60 p-4">
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"><Trans text="Tafsir ·"/>{details.tafsir.source}
                      </p>
                      <p dir="rtl" lang="ar" className="font-arabic mt-2 text-lg leading-loose">
                        {details.tafsir.text}
                      </p>
                    </div>) : (<p className="rounded-xl border border-dashed border-border px-4 py-3 text-[0.75rem] text-muted-foreground"><Trans text="No tafsir is available for this verse from the connected source."/></p>)}
                </div>)}
            </>)}
        </DialogContent>
      </Dialog>
    </div>);
}
