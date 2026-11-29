import { translateUI, Trans, useLang } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import { appClient } from "@/api/ayahpathClient";
import { ADHKAR_CATEGORIES } from "@/lib/adhkar";
import { PageHeader } from "@/components/app/PageHeader";
import { ProgressRow } from "@/components/app/ProgressRow";
import { todayISO } from "@/lib/quran-client";
export const Route = createFileRoute("/_authed/_app/adhkar/")({
    head: () => ({ meta: [{ title: translateUI("Daily Adhkar — AyahPath") }] }),
    component: AdhkarHomePage,
});
const asItems = (res) => res?.items ?? res ?? [];
function AdhkarHomePage() {
    const { lang } = useLang();
    const [items, setItems] = useState([]);
    const [progress, setProgress] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        Promise.all([
            appClient.entities.AdhkarItem.filter({ published: true }, { limit: 300 }),
            appClient.entities.AdhkarProgress.list({ limit: 300 }),
            appClient.entities.Favorite.filter({ kind: "adhkar" }, { limit: 100 }),
        ])
            .then(([i, p, f]) => {
            if (!active)
                return;
            setItems(asItems(i));
            setProgress(asItems(p));
            setFavorites(asItems(f));
            setLoading(false);
        })
            .catch(() => {
            if (active) {
                setError(translateUI("The adhkar library could not be loaded."));
                setLoading(false);
            }
        });
        return () => {
            active = false;
        };
    }, []);
    const today = todayISO();
    const completedToday = progress.filter((p) => p.completed_on === today).length;
    const totalItems = items.length;
    const lastOpened = progress
        .filter((p) => p.last_opened)
        .sort((a, b) => (a.last_opened < b.last_opened ? 1 : -1))[0];
    return (<div>
      <PageHeader eyebrow={translateUI("Daily Adhkar")} title={translateUI("Keep remembrance part of your daily routine")} description={translateUI("A curated library of remembrances and supplications, each kept with its source reference.", lang)}/>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-border/80 bg-card p-5">
          <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Categories"/></h2>
          {loading ? (<div className="mt-4 grid gap-2 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (<div key={i} className="h-24 animate-pulse rounded-xl bg-secondary"/>))}
            </div>) : error ? (<p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[0.8rem] text-destructive">
              {error}
            </p>) : (<div className="mt-4 grid gap-2 sm:grid-cols-2">
              {ADHKAR_CATEGORIES.map(({ id, label, description, icon: Icon }) => {
                const count = items.filter((i) => i.category === id).length;
                return (<Link key={id} to="/adhkar/$category" params={{ category: id }} className="group rounded-xl border border-border/80 p-4 transition-colors hover:border-primary/30 hover:bg-secondary/40">
                    <div className="flex items-start justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" strokeWidth={1.7}/>
                      </span>
                      <span dir="auto" className="text-[0.68rem] text-muted-foreground [unicode-bidi:plaintext]">
                        {new Intl.NumberFormat(lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en").format(count)} {translateUI(count === 1 ? "item" : "items", lang)}
                      </span>
                    </div>
                    <p className="mt-3 font-heading text-lg font-semibold">{translateUI(label, lang)}</p>
                    <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-foreground">
                      {translateUI(description, lang)}
                    </p>
                  </Link>);
            })}
            </div>)}
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-border/80 bg-card p-5">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Today's progress"/></h2>
            <p className="mt-3 font-heading text-3xl font-medium">
              {completedToday}
              <span className="text-base font-normal text-muted-foreground"> / {totalItems}</span>
            </p>
            <p className="mt-1 text-[0.75rem] text-muted-foreground"><Trans text="Adhkar marked as completed today."/></p>
            <div className="mt-4">
              <ProgressRow label={translateUI("Completed today")} value={completedToday} target={totalItems || 1}/>
            </div>
            {lastOpened && (<Link to="/adhkar/$category" params={{ category: lastOpened.category }} className="mt-4 inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-primary hover:underline"><Trans text="Continue where you stopped"/><ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/>
              </Link>)}
          </section>

          <section className="rounded-2xl border border-border/80 bg-card p-5">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Favourites"/></h2>
            {favorites.length === 0 ? (<p className="mt-3 text-[0.8rem] text-muted-foreground"><Trans text="Nothing saved yet. Open an item and tap the heart to keep it here."/></p>) : (<ul className="mt-3 space-y-2">
                {favorites.slice(0, 5).map((f) => (<li key={f.id}>
                    <Link to="/adhkar/$category" params={{ category: "general" }} className="flex items-start gap-2 rounded-xl px-2 py-2 hover:bg-secondary/50">
                      <Heart className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true"/>
                      <span className="min-w-0">
                        <span className="block truncate text-[0.8rem] font-medium">
                          {f.title || "Saved dhikr"}
                        </span>
                        <span className="block truncate text-[0.68rem] text-muted-foreground">
                          {f.source || ""}
                        </span>
                      </span>
                    </Link>
                  </li>))}
              </ul>)}
          </section>

          <p className="rounded-2xl bg-secondary/50 px-4 py-3 text-[0.72rem] leading-relaxed text-muted-foreground">
            <Sparkles className="mb-1 inline h-3 w-3" aria-hidden="true"/><Trans text="Content is curated with its&#xA;            reference. Where a source does not state a repetition count, none is shown."/></p>
        </div>
      </div>
    </div>);
}
