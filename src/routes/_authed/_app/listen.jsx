import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Play, Pause, Square, SkipBack, SkipForward, Repeat, Radio, } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { getSurahList, getSurah } from "@/lib/server-fns";
import { pickAyahAudio, pickSurahAudio, todayISO } from "@/lib/quran-client";
import { PageHeader } from "@/components/app/PageHeader";
import { usePreferences } from "@/components/app/usePreferences";
export const Route = createFileRoute("/_authed/_app/listen")({
    head: () => ({ meta: [{ title: translateUI("Listen & Repeat — AyahPath") }] }),
    component: ListenPage,
});
function ListenPage() {
    const { prefs } = usePreferences();
    const [surahs, setSurahs] = useState([]);
    const [surahNumber, setSurahNumber] = useState(1);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [range, setRange] = useState({ start: 1, end: 7 });
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [mode, setMode] = useState("verse");
    const [target, setTarget] = useState(3);
    const [repeatDone, setRepeatDone] = useState(0);
    const audioRef = useRef(null);
    const endedRef = useRef(() => { });
    useEffect(() => {
        getSurahList()
            .then((res) => setSurahs(res.surahs))
            .catch(() => setSurahs([]));
    }, []);
    useEffect(() => {
        let active = true;
        setLoading(true);
        getSurah({
            data: { surah: surahNumber, translation: prefs?.translation_edition, reciter: prefs?.reciter },
        })
            .then((res) => {
            if (!active)
                return;
            setData(res);
            setRange({ start: 1, end: Math.min(7, res.surah.numberOfAyahs) });
            setIndex(0);
            setLoading(false);
        })
            .catch(() => {
            if (active) {
                setData(null);
                setLoading(false);
                toast.error(translateUI("This surah could not be loaded."));
            }
        });
        return () => {
            active = false;
        };
    }, [surahNumber, prefs?.translation_edition, prefs?.reciter]);
    const verses = data
        ? data.ayahs.filter((a) => a.numberInSurah >= range.start && a.numberInSurah <= range.end)
        : [];
    const current = verses[index] || null;
    const playAt = useCallback((i) => {
        const verse = verses[i];
        if (!verse)
            return;
        if (!audioRef.current)
            audioRef.current = new Audio();
        const el = audioRef.current;
        el.src = pickAyahAudio(verse, prefs?.reciter || "ar.alafasy");
        el.play()
            .then(() => {
            setIndex(i);
            setPlaying(true);
        })
            .catch(() => toast.error(translateUI("Recitation could not be played.")));
    }, [verses, prefs?.reciter]);
    const stop = useCallback(() => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        setPlaying(false);
        setProgress(0);
    }, []);
    const handleEnded = useCallback(() => {
        if (mode === "verse" && repeatDone + 1 < target) {
            setRepeatDone((d) => d + 1);
            playAt(index);
            return;
        }
        setRepeatDone(0);
        if (index + 1 < verses.length) {
            playAt(index + 1);
        }
        else if (mode === "range") {
            playAt(0);
        }
        else {
            setPlaying(false);
            setProgress(0);
        }
    }, [mode, repeatDone, target, index, verses.length, playAt]);
    endedRef.current = handleEnded;
    useEffect(() => {
        if (!audioRef.current)
            audioRef.current = new Audio();
        const el = audioRef.current;
        el.onended = () => endedRef.current();
        el.ontimeupdate = () => setProgress(el.duration ? el.currentTime / el.duration : 0);
        return () => {
            el.pause();
            el.onended = null;
            el.ontimeupdate = null;
        };
    }, []);
    useEffect(() => {
        return () => {
            audioRef.current?.pause();
        };
    }, []);
    const logListening = () => {
        if (!data)
            return;
        appClient.entities.Activity.create({
            type: "listening",
            label: `Listened to ${data.surah.englishName} ${range.start}-${range.end}`,
            surah: data.surah.number,
            ayah: range.start,
            count: verses.length,
            activity_date: todayISO(),
        }).catch(() => { });
    };
    const playFullSurah = () => {
        if (!audioRef.current)
            audioRef.current = new Audio();
        const el = audioRef.current;
        el.src = pickSurahAudio(data, surahNumber, prefs?.reciter || "ar.alafasy");
        el.play()
            .then(() => {
            setPlaying(true);
            logListening();
        })
            .catch(() => toast.error(translateUI("Surah audio could not be played.")));
    };
    return (<div>
      <PageHeader eyebrow={translateUI("Listen & Repeat")} title={translateUI("Hear a verse, then repeat it")} description="Choose a range, set how many times each verse repeats, and follow the highlighted verse as it plays."/>

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Selection"/></h2>

          <label className="mt-4 block text-[0.78rem] font-medium"><Trans text="Surah"/><select value={surahNumber} onChange={(e) => setSurahNumber(Number(e.target.value))} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
              {surahs.map((s) => (<option key={s.number} value={s.number}>
                  {s.number}. {s.englishName} — {s.numberOfAyahs}<Trans text="ayahs"/></option>))}
            </select>
          </label>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block text-[0.78rem] font-medium"><Trans text="From ayah"/><input type="number" min={1} max={data?.surah.numberOfAyahs || 1} value={range.start} onChange={(e) => {
            const start = Number(e.target.value);
            setRange((r) => ({ ...r, start, end: Math.max(start, r.end) }));
            setIndex(0);
        }} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"/>
            </label>
            <label className="block text-[0.78rem] font-medium"><Trans text="To ayah"/><input type="number" min={range.start} max={data?.surah.numberOfAyahs || 1} value={range.end} onChange={(e) => {
            const end = Number(e.target.value);
            setRange((r) => ({ ...r, end, start: Math.min(r.start, end) }));
        }} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"/>
            </label>
          </div>

          <p className="mt-3 rounded-xl bg-secondary/60 px-3 py-2 text-[0.75rem] text-muted-foreground"><Trans text="Selected range:"/>{data?.surah.englishName || "—"}<Trans text="· ayah"/>{range.start}<Trans text="to"/>{range.end} (
            {verses.length}<Trans text="verses)"/></p>

          <h3 className="mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Repeat options"/></h3>
          <div className="mt-2 space-y-2">
            {[
            { id: "verse", label: "Repeat current verse" },
            { id: "range", label: "Repeat the whole range" },
            { id: "off", label: "Play once through" },
        ].map((option) => (<button key={option.id} type="button" onClick={() => {
                setMode(option.id);
                setRepeatDone(0);
            }} aria-pressed={mode === option.id} className={`flex w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-start text-[0.8rem] font-medium ${mode === option.id ? "border-primary bg-primary/5" : "border-border"}`}>
                <Repeat className="h-3.5 w-3.5 text-primary" aria-hidden="true"/>
                {translateUI(option.label)}
              </button>))}
          </div>

          {mode === "verse" && (<label className="mt-3 block text-[0.78rem] font-medium"><Trans text="Repetitions per verse"/><input type="range" min={1} max={10} value={target} onChange={(e) => setTarget(Number(e.target.value))} className="mt-2 w-full accent-[hsl(var(--primary))]"/>
              <span className="text-[0.72rem] text-muted-foreground">{target}×</span>
            </label>)}

          <button type="button" onClick={playFullSurah} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-[0.8rem] font-medium">
            <Radio className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Play full surah recitation"/></button>
        </section>

        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Player"/></h2>

          <div className="mt-4 rounded-xl bg-secondary/50 px-4 py-6 text-center">
            <p className="text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground">
              {current ? `Ayah ${current.numberInSurah}` : <Trans text="No verse selected"/>}
            </p>
            <p dir="rtl" lang="ar" className="font-arabic mt-3 min-h-[4.5rem] text-2xl leading-loose">
              {current?.text || ""}
            </p>
            {current?.translation && (<p className="mt-2 text-[0.8rem] text-muted-foreground">{current.translation}</p>)}
          </div>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }}/>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2">
            <button type="button" onClick={() => playAt(Math.max(0, index - 1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-border" aria-label={translateUI("Previous verse")}>
              <SkipBack className="h-4 w-4 rtl:rotate-180"/>
            </button>
            <button type="button" onClick={() => {
            if (playing) {
                audioRef.current?.pause();
                setPlaying(false);
            }
            else if (current) {
                playAt(index);
                logListening();
            }
        }} disabled={!current} className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40" aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause className="h-5 w-5"/> : <Play className="h-5 w-5"/>}
            </button>
            <button type="button" onClick={stop} className="flex h-10 w-10 items-center justify-center rounded-full border border-border" aria-label={translateUI("Stop")}>
              <Square className="h-3.5 w-3.5"/>
            </button>
            <button type="button" onClick={() => playAt(Math.min(verses.length - 1, index + 1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-border" aria-label={translateUI("Next verse")}>
              <SkipForward className="h-4 w-4 rtl:rotate-180"/>
            </button>
          </div>

          <p className="mt-3 text-center text-[0.72rem] text-muted-foreground" role="status">
            {playing ? <Trans text="Playing"/> : "Paused"}<Trans text="· verse"/>{index + 1}<Trans text="of"/>{verses.length || 0}
            {mode === "verse" && playing ? ` · repetition ${repeatDone + 1}/${target}` : ""}
          </p>
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-border/80 bg-card p-5">
        <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Selected verses"/></h2>
        {loading ? (<div className="mt-3 h-20 animate-pulse rounded-xl bg-secondary"/>) : (<ul className="mt-3 space-y-2">
            {verses.map((verse, i) => (<li key={verse.number}>
                <button type="button" onClick={() => playAt(i)} className={`w-full rounded-xl border px-4 py-3 text-start transition-colors ${i === index ? "border-primary/50 bg-primary/[0.05]" : "border-border hover:bg-secondary/50"}`}>
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-[0.7rem] font-semibold text-primary"><Trans text="Ayah"/>{verse.numberInSurah}
                    </span>
                    {i === index && playing && (<span className="text-[0.65rem] uppercase tracking-[0.16em] text-primary"><Trans text="Playing"/></span>)}
                  </span>
                  <span dir="rtl" lang="ar" className="font-arabic mt-1 block text-xl leading-loose">
                    {verse.text}
                  </span>
                </button>
              </li>))}
          </ul>)}
      </section>
    </div>);
}
