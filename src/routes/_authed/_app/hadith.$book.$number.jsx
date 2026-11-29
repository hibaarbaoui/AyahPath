import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Copy, Heart, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { getHadith } from "@/lib/server-fns";
import { useLang } from "@/lib/i18n";
export const Route = createFileRoute("/_authed/_app/hadith/$book/$number")({
    head: () => ({ meta: [{ title: translateUI("Hadith — AyahPath") }] }),
    component: HadithDetailPage,
});
const asItems = (res) => res?.items ?? res ?? [];
function HadithDetailPage() {
    const { book, number } = Route.useParams();
    const { lang } = useLang();
    const contentLang = lang === "fr" ? "fr" : "en";
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);
    const refId = `${book}:${number}`;
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        getHadith({ data: { book, number: Number(number), lang: contentLang } })
            .then((res) => {
            if (!active)
                return;
            if (!res.hadith)
                setError(translateUI("This hadith could not be found in the collection."));
            setData(res);
            setLoading(false);
        })
            .catch(() => {
            if (active) {
                setError(translateUI("The Hadith source could not be reached."));
                setLoading(false);
            }
        });
        return () => {
            active = false;
        };
    }, [book, number, contentLang]);
    useEffect(() => {
        appClient.entities.Favorite.filter({ kind: "hadith", ref_id: refId }, { limit: 1 })
            .then((res) => setSaved(asItems(res).length > 0))
            .catch(() => { });
    }, [refId]);
    const hadith = data?.hadith;
    const toggleFavorite = async () => {
        if (!hadith)
            return;
        try {
            if (saved) {
                const list = await appClient.entities.Favorite.filter({ kind: "hadith", ref_id: refId }, { limit: 1 });
                const record = asItems(list)[0];
                if (record)
                    await appClient.entities.Favorite.delete(record.id);
                setSaved(false);
            }
            else {
                await appClient.entities.Favorite.create({
                    kind: "hadith",
                    ref_id: refId,
                    title: `${hadith.bookName} · ${hadith.reference}`,
                    arabic: hadith.arabic?.slice(0, 400),
                    source: `${hadith.bookName} ${hadith.reference}`,
                });
                setSaved(true);
                toast.success(translateUI("Saved to favourites."));
            }
        }
        catch {
            toast.error(translateUI("The favourite could not be updated."));
        }
    };
    const copy = async () => {
        if (!hadith)
            return;
        try {
            await navigator.clipboard.writeText(`${hadith.arabic ? `${hadith.arabic}\n\n` : ""}${hadith.text}\n\n— ${hadith.bookName}, ${hadith.reference}`);
            toast.success(translateUI("Hadith copied."));
        }
        catch {
            toast.error(translateUI("Copying is not available in this browser."));
        }
    };
    if (loading) {
        return <div className="h-64 animate-pulse rounded-2xl bg-secondary"/>;
    }
    if (error || !hadith) {
        return (<div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
        <p className="text-sm text-destructive">{error || "This hadith is unavailable."}</p>
        <Link to="/hadith" className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"><Trans text="Back to the library"/></Link>
      </div>);
    }
    return (<article>
      <Link to="/hadith" className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/><Trans text="Hadith library"/></Link>

      <header className="mt-3 rounded-2xl border border-border/80 bg-card p-6">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold">
          {hadith.bookName} · {hadith.reference}
        </p>
        <h1 className="mt-2 font-heading text-3xl font-medium">{hadith.bookName}</h1>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.76rem] text-muted-foreground">
          <span><Trans text="Hadith number"/>{hadith.number}</span>
          {hadith.sectionName && <span><Trans text="Chapter:"/>{hadith.sectionName}</span>}
          {hadith.arabicNumber && <span><Trans text="Arabic reference"/>{hadith.arabicNumber}</span>}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={toggleFavorite} className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[0.78rem] font-medium ${saved ? "border-primary bg-primary/5 text-primary" : "border-border"}`}>
            <Heart className="h-3.5 w-3.5" fill={saved ? "currentColor" : "none"} aria-hidden="true"/>
            {saved ? <Trans text="Saved"/> : "Save"}
          </button>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-[0.78rem] font-medium">
            <Copy className="h-3.5 w-3.5" aria-hidden="true"/><Trans text="Copy text"/></button>
        </div>
      </header>

      <div className="mt-4 space-y-4">
        {hadith.arabic && (<section className="rounded-2xl border border-border/80 bg-card p-6">
            <h2 className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"><Trans text="Arabic"/></h2>
            <p dir="rtl" lang="ar" className="font-arabic mt-3 text-2xl leading-[2]">
              {hadith.arabic}
            </p>
          </section>)}

        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <h2 className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"><Trans text="Translation"/></h2>
          <p className="mt-3 text-[0.9rem] leading-relaxed text-foreground/85">{hadith.text}</p>
        </section>

        {hadith.grades?.length > 0 && (<section className="rounded-2xl border border-border/80 bg-card p-6">
            <h2 className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"><Trans text="Grading as provided by the source"/></h2>
            <ul className="mt-3 space-y-1.5 text-[0.82rem]">
              {hadith.grades.map((g, i) => (<li key={i}>
                  {g.grade} — {g.name}
                </li>))}
            </ul>
          </section>)}

        <p className="rounded-2xl bg-secondary/50 px-4 py-3 text-[0.74rem] leading-relaxed text-muted-foreground"><Trans text="Text, numbering and grading come from the connected Hadith dataset. AyahPath does not add&#xA;          explanations or grades that the source does not provide."/></p>

        <nav className="flex items-center justify-between gap-3">
          {hadith.number > 1 ? (<Link to="/hadith/$book/$number" params={{ book, number: String(hadith.number - 1) }} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-[0.8rem] font-medium">
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/><Trans text="Previous hadith"/></Link>) : (<span />)}
          <Link to="/hadith/$book/$number" params={{ book, number: String(hadith.number + 1) }} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"><Trans text="Next hadith"/><ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/>
          </Link>
        </nav>
      </div>
    </article>);
}
