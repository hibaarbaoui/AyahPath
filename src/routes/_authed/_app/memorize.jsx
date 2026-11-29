import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, EyeOff, Play, RotateCcw, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { getSurahList, getSurah } from "@/lib/server-fns";
import { pickAyahAudio, todayISO } from "@/lib/quran-client";
import { ensureRevisionForVerse } from "@/lib/revision-scheduler";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { usePreferences } from "@/components/app/usePreferences";
export const Route = createFileRoute("/_authed/_app/memorize")({
    head: () => ({ meta: [{ title: translateUI("Memorization Center — AyahPath") }] }),
    component: MemorizePage,
});
const STATUSES = [
    { id: "learning", label: "Learning" },
    { id: "in_progress", label: "In progress" },
    { id: "memorized", label: "Memorized" },
];
function MemorizePage() {
    const { prefs } = usePreferences();
    const [surahs, setSurahs] = useState([]);
    const [surahNumber, setSurahNumber] = useState(1);
    const [data, setData] = useState(null);
    const [range, setRange] = useState({ start: 1, end: 5 });
    const [active, setActive] = useState(0);
    const [revealed, setRevealed] = useState(new Set());
    const [records, setRecords] = useState([]);
    const [saving, setSaving] = useState(false);
    const audioRef = useRef(null);
    useEffect(() => {
        getSurahList().then((res) => setSurahs(res.surahs)).catch(() => { });
    }, []);
    const loadRecords = () => {
        appClient.entities.Memorization.list({ sort: "-updated_date", limit: 200 })
            .then((page) => setRecords(page?.items ?? page ?? []))
            .catch(() => setRecords([]));
    };
    useEffect(() => {
        loadRecords();
    }, []);
    useEffect(() => {
        getSurah({
            data: { surah: surahNumber, translation: prefs?.translation_edition, reciter: prefs?.reciter },
        })
            .then((res) => {
            setData(res);
            setRange({ start: 1, end: Math.min(5, res.surah.numberOfAyahs) });
            setActive(0);
            setRevealed(new Set());
        })
            .catch(() => {
            setData(null);
            toast.error(translateUI("This surah could not be loaded."));
        });
    }, [surahNumber, prefs?.translation_edition, prefs?.reciter]);
    const verses = data
        ? data.ayahs.filter((a) => a.numberInSurah >= range.start && a.numberInSurah <= range.end)
        : [];
    const current = verses[active] || null;
    const toggleReveal = (numberInSurah) => {
        setRevealed((prev) => {
            const next = new Set(prev);
            if (next.has(numberInSurah))
                next.delete(numberInSurah);
            else
                next.add(numberInSurah);
            return next;
        });
    };
    const playCurrent = () => {
        if (!current)
            return;
        if (!audioRef.current)
            audioRef.current = new Audio();
        audioRef.current.src = pickAyahAudio(current, prefs?.reciter || "ar.alafasy");
        audioRef.current.play().catch(() => toast.error(translateUI("Recitation could not be played.")));
    };
    const assess = async (verse, status) => {
        if (!data)
            return;
        setSaving(true);
        try {
            const existing = await appClient.entities.Memorization.filter({ surah: data.surah.number, ayah: verse.numberInSurah }, { limit: 1 });
            const record = (existing?.items ?? existing ?? [])[0];
            const payload = {
                surah: data.surah.number,
                surah_name: data.surah.englishName,
                ayah: verse.numberInSurah,
                arabic: verse.text,
                translation: verse.translation,
                status,
                updated_on: todayISO(),
            };
            if (record)
                await appClient.entities.Memorization.update(record.id, payload);
            else
                await appClient.entities.Memorization.create(payload);
            if (status === "memorized") {
                await ensureRevisionForVerse({
                    surah: data.surah.number,
                    surah_name: data.surah.englishName,
                    ayah: verse.numberInSurah,
                    arabic: verse.text,
                }).catch(() => { });
            }
            await appClient.entities.Activity.create({
                type: "memorization",
                label: `Memorization · ${data.surah.englishName} ${verse.numberInSurah}`,
                surah: data.surah.number,
                ayah: verse.numberInSurah,
                count: 1,
                activity_date: todayISO(),
            }).catch(() => { });
            loadRecords();
            toast.success(status === "memorized"
                ? "Memorized. First review scheduled for tomorrow."
                : "Memorization status saved.");
            if (active + 1 < verses.length) {
                setActive(active + 1);
                setRevealed((prev) => {
                    const next = new Set(prev);
                    next.delete(verses[active + 1].numberInSurah);
                    return next;
                });
            }
        }
        catch {
            toast.error(translateUI("Your status could not be saved."));
        }
        finally {
            setSaving(false);
        }
    };
    const updateRecord = async (record, status) => {
        try {
            await appClient.entities.Memorization.update(record.id, { status, updated_on: todayISO() });
            loadRecords();
            toast.success(translateUI("Status updated."));
        }
        catch {
            toast.error(translateUI("The update failed."));
        }
    };
    const removeRecord = async (record) => {
        try {
            await appClient.entities.Memorization.delete(record.id);
            loadRecords();
            toast.success(translateUI("Removed from memorization."));
        }
        catch {
            toast.error(translateUI("The record could not be removed."));
        }
    };
    return (<div>
      <PageHeader eyebrow={translateUI("Memorization Center")} title={translateUI("Test yourself, verse by verse")} description="Hide the text, recite from memory, then record your own assessment. A verse marked memorized is added to your revision schedule for the next day. AyahPath does not verify memorization automatically."/>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Selection"/></h2>
          <label className="mt-4 block text-[0.78rem] font-medium"><Trans text="Surah"/><select value={surahNumber} onChange={(e) => setSurahNumber(Number(e.target.value))} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
              {surahs.map((s) => (<option key={s.number} value={s.number}>
                  {s.number}. {s.englishName}
                </option>))}
            </select>
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block text-[0.78rem] font-medium"><Trans text="From"/><input type="number" min={1} max={data?.surah.numberOfAyahs || 1} value={range.start} onChange={(e) => {
            const start = Number(e.target.value);
            setRange((r) => ({ ...r, start, end: Math.max(start, r.end) }));
            setActive(0);
        }} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"/>
            </label>
            <label className="block text-[0.78rem] font-medium"><Trans text="To"/><input type="number" min={range.start} max={data?.surah.numberOfAyahs || 1} value={range.end} onChange={(e) => {
            const end = Number(e.target.value);
            setRange((r) => ({ ...r, end, start: Math.min(r.start, end) }));
        }} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"/>
            </label>
          </div>

          <div className="mt-4 grid gap-2">
            <button type="button" onClick={() => setRevealed(new Set())} className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-[0.8rem] font-medium">
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Hide all verses"/></button>
            <button type="button" onClick={() => setRevealed(new Set(verses.map((v) => v.numberInSurah)))} className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-[0.8rem] font-medium">
              <Eye className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Reveal all verses"/></button>
            <button type="button" onClick={() => {
            setActive(0);
            setRevealed(new Set());
        }} className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-[0.8rem] font-medium">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Reset practice"/></button>
          </div>
        </section>

        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Practice"/></h2>
            <span className="text-[0.72rem] text-muted-foreground">
              {verses.length ? `${active + 1} / ${verses.length}` : "0 / 0"}
            </span>
          </div>

          {!current ? (<div className="mt-4 h-32 animate-pulse rounded-xl bg-secondary"/>) : (<>
              <div className="mt-4 rounded-xl border border-border bg-secondary/30 px-5 py-8 text-center">
                <p className="text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Ayah"/>{current.numberInSurah}
                </p>
                {revealed.has(current.numberInSurah) ? (<p dir="rtl" lang="ar" className="font-arabic mt-3 text-2xl leading-loose">
                    {current.text}
                  </p>) : (<p className="mt-6 select-none text-2xl tracking-[0.5em] text-border" aria-hidden="true">
                    ••••••••
                  </p>)}
                <button type="button" onClick={() => toggleReveal(current.numberInSurah)} className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-[0.75rem] font-medium">
                  {revealed.has(current.numberInSurah) ? (<>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Hide verse"/></>) : (<>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Reveal verse"/></>)}
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <button type="button" onClick={() => setActive(Math.max(0, active - 1))} className="flex h-9 w-9 items-center justify-center rounded-full border border-border" aria-label=<Trans text="Previous verse"/>>
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180"/>
                </button>
                <button type="button" onClick={playCurrent} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-[0.78rem] font-medium">
                  <Play className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Listen"/></button>
                <button type="button" onClick={() => setActive(Math.min(verses.length - 1, active + 1))} className="flex h-9 w-9 items-center justify-center rounded-full border border-border" aria-label=<Trans text="Next verse"/>>
                  <ChevronRight className="h-4 w-4 rtl:rotate-180"/>
                </button>
              </div>

              <p className="mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"><Trans text="How well do you know this verse?"/></p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {STATUSES.map((s) => (<button key={s.id} type="button" disabled={saving} onClick={() => assess(current, s.id)} className="rounded-xl border border-border px-3 py-2.5 text-[0.78rem] font-medium transition-colors hover:bg-secondary disabled:opacity-50">
                    {translateUI(s.label)}
                  </button>))}
              </div>
            </>)}
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-border/80 bg-card p-5">
        <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Memorization records"/></h2>
        {records.length === 0 ? (<div className="mt-4">
            <EmptyState icon={Eye} title=<Trans text="No verses recorded yet"/> description=<Trans text="Assess a verse above and it will appear here with its current status."/>/>
          </div>) : (<ul className="mt-3 divide-y divide-border">
            {records.map((record) => (<li key={record.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.85rem] font-medium">
                    {record.surah_name || `Surah ${record.surah}`}<Trans text="· ayah"/>{record.ayah}
                  </p>
                  <p className="truncate text-[0.72rem] text-muted-foreground">
                    {record.translation || record.arabic || ""}
                  </p>
                </div>
                <select value={record.status} onChange={(e) => updateRecord(record, e.target.value)} aria-label={`Status for ${record.surah_name} ayah ${record.ayah}`} className="rounded-full border border-border bg-card px-3 py-1.5 text-[0.72rem]">
                  {STATUSES.map((s) => (<option key={s.id} value={s.id}>
                      {translateUI(s.label)}
                    </option>))}
                </select>
                <button type="button" onClick={() => removeRecord(record)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-destructive" aria-label={`Remove record for ayah ${record.ayah}`}>
                  <Trash2 className="h-3.5 w-3.5"/>
                </button>
              </li>))}
          </ul>)}
      </section>
    </div>);
}
