import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Lightbulb, RefreshCw, CheckCircle2, XCircle, Info } from "lucide-react";
import { getSurahList, getAyahStudy, getPracticeAyah } from "@/lib/server-fns";
import { PageHeader } from "@/components/app/PageHeader";
import { usePreferences } from "@/components/app/usePreferences";
import { appClient } from "@/api/ayahpathClient";
import { todayISO } from "@/lib/quran-client";
export const Route = createFileRoute("/_authed/_app/understand")({
    head: () => ({ meta: [{ title: translateUI("Understand the Quran — AyahPath") }] }),
    component: UnderstandPage,
});
function UnderstandPage() {
    const { prefs } = usePreferences();
    const [surahs, setSurahs] = useState([]);
    const [surah, setSurah] = useState(1);
    const [ayah, setAyah] = useState(1);
    const [study, setStudy] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [quiz, setQuiz] = useState(null);
    const [quizLoading, setQuizLoading] = useState(false);
    const [answered, setAnswered] = useState(null);
    const [score, setScore] = useState({ correct: 0, total: 0 });
    useEffect(() => {
        getSurahList().then((res) => setSurahs(res.surahs)).catch(() => { });
    }, []);
    const loadStudy = async () => {
        setLoading(true);
        setError("");
        try {
            const result = await getAyahStudy({
                data: { surah, ayah, translation: prefs?.translation_edition },
            });
            setStudy(result);
            appClient.entities.Activity.create({
                type: "understanding",
                label: `Studied ${result.surah.englishName} ${ayah}`,
                surah,
                ayah,
                count: 1,
                activity_date: todayISO(),
            }).catch(() => { });
        }
        catch {
            setStudy(null);
            setError(translateUI("This verse could not be loaded from the Quran source."));
        }
        finally {
            setLoading(false);
        }
    };
    const loadQuiz = async () => {
        setQuizLoading(true);
        setAnswered(null);
        try {
            const result = await getPracticeAyah({ data: { translation: prefs?.translation_edition } });
            const options = [
                { number: result.ayah.surah.number, englishName: result.ayah.surah.englishName },
                ...result.options,
            ].sort(() => Math.random() - 0.5);
            setQuiz({ ...result, options });
        }
        catch {
            setQuiz(null);
        }
        finally {
            setQuizLoading(false);
        }
    };
    useEffect(() => {
        loadQuiz();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const answer = (option) => {
        if (answered)
            return;
        const correct = option.number === quiz.ayah.surah.number;
        setAnswered(option.number);
        setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    };
    return (<div>
      <PageHeader eyebrow={translateUI("Understand the Quran")} title={translateUI("Read a verse with its meaning")} description={translateUI("Translations come from the translation you choose. Tafsir is shown only when the connected source provides it, with its source named.")}/>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Choose a verse"/></h2>
          <label className="mt-4 block text-[0.78rem] font-medium"><Trans text="Surah"/><select value={surah} onChange={(e) => {
            setSurah(Number(e.target.value));
            setAyah(1);
        }} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
              {surahs.map((s) => (<option key={s.number} value={s.number}>
                  {s.number}. {s.englishName}
                </option>))}
            </select>
          </label>
          <label className="mt-3 block text-[0.78rem] font-medium"><Trans text="Ayah"/><input type="number" min={1} max={surahs.find((s) => s.number === surah)?.numberOfAyahs || 1} value={ayah} onChange={(e) => setAyah(Number(e.target.value))} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"/>
          </label>
          <button type="button" onClick={loadStudy} disabled={loading} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[0.8rem] font-semibold text-primary-foreground disabled:opacity-60">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true"/>
            {loading ? "Loading…" : <Trans text="Study this verse"/>}
          </button>

          <p className="mt-5 rounded-xl bg-secondary/60 px-3 py-2.5 text-[0.72rem] leading-relaxed text-muted-foreground">
            <Info className="mb-1 inline h-3 w-3" aria-hidden="true"/><Trans text="A verified vocabulary dataset is not&#xA;            connected yet, so word-by-word vocabulary cards are not shown. Nothing is invented to fill the gap."/></p>
        </section>

        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Learning content"/></h2>

          {!study && !loading && !error && (<div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
              <Lightbulb className="h-6 w-6 text-muted-foreground" aria-hidden="true"/>
              <p className="mt-3 font-heading text-xl font-semibold"><Trans text="Pick a verse to begin"/></p>
              <p className="mt-1 max-w-xs text-[0.8rem] text-muted-foreground"><Trans text="You will see the Arabic text, your chosen translation and the tafsir when available."/></p>
            </div>)}

          {loading && <div className="mt-4 h-40 animate-pulse rounded-xl bg-secondary"/>}

          {error && (<p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[0.8rem] text-destructive">
              {error}
            </p>)}

          {study && !loading && (<div className="mt-4 space-y-4">
              <p className="text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground">
                {study.surah.englishName}<Trans text="· ayah"/>{study.ayah.numberInSurah}
              </p>
              <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-loose">
                {study.ayah.text}
              </p>
              <div>
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-gold"><Trans text="Translation ·"/>{study.ayah.translationLabel}
                </p>
                <p className="mt-1.5 text-[0.9rem] leading-relaxed text-muted-foreground">
                  {study.ayah.translation}
                </p>
              </div>
              {study.tafsir ? (<div className="rounded-xl bg-secondary/50 p-4">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"><Trans text="Tafsir ·"/>{study.tafsir.source}
                  </p>
                  <p dir="rtl" lang="ar" className="font-arabic mt-2 text-lg leading-loose">
                    {study.tafsir.text}
                  </p>
                </div>) : (<p className="rounded-xl border border-dashed border-border px-4 py-3 text-[0.78rem] text-muted-foreground"><Trans text="No tafsir is available for this verse from the connected source."/></p>)}
              <Link to="/quran/$surah" params={{ surah: String(study.surah.number) }} search={{ ayah: study.ayah.numberInSurah }} className="inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-primary hover:underline"><Trans text="Open this verse in the reader"/></Link>
            </div>)}
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-border/80 bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Practice · which surah is this verse from?"/></h2>
          <span className="text-[0.72rem] text-muted-foreground"><Trans text="Score"/>{score.correct} / {score.total}
          </span>
        </div>

        {quizLoading || !quiz ? (<div className="mt-4 h-28 animate-pulse rounded-xl bg-secondary"/>) : (<div className="mt-4">
            <p dir="rtl" lang="ar" className="font-arabic rounded-xl bg-secondary/40 px-5 py-6 text-center text-2xl leading-loose">
              {quiz.ayah.text}
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {quiz.options.map((option) => {
                const isCorrect = option.number === quiz.ayah.surah.number;
                const chosen = answered === option.number;
                return (<button key={option.number} type="button" onClick={() => answer(option)} className={`flex items-center justify-between rounded-xl border px-4 py-3 text-start text-[0.83rem] font-medium transition-colors ${answered
                        ? isCorrect
                            ? "border-primary bg-primary/5 text-foreground"
                            : chosen
                                ? "border-destructive bg-destructive/5 text-destructive"
                                : "border-border text-muted-foreground"
                        : "border-border hover:bg-secondary"}`}>
                    {option.englishName}
                    {answered && isCorrect && <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true"/>}
                    {answered && chosen && !isCorrect && <XCircle className="h-4 w-4" aria-hidden="true"/>}
                  </button>);
            })}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-[0.75rem] text-muted-foreground">
                {answered
                ? `This verse is from ${quiz.ayah.surah.englishName} (${quiz.ayah.surah.number}:${quiz.ayah.numberInSurah}).`
                : <Trans text="Choose the surah this verse belongs to."/>}
              </p>
              <button type="button" onClick={loadQuiz} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-[0.75rem] font-medium">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Next question"/></button>
            </div>
          </div>)}
      </section>
    </div>);
}
