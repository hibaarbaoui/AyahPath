import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Heart, Minus, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { appClient } from "@/api/ayahpathClient";
import { ADHKAR_CATEGORIES, categoryById } from "@/lib/adhkar";
import { todayISO } from "@/lib/quran-client";
import { useLang } from "@/lib/i18n";
import { EmptyState } from "@/components/app/EmptyState";
export const Route = createFileRoute("/_authed/_app/adhkar/$category")({
    head: () => ({ meta: [{ title: translateUI("Adhkar — AyahPath") }] }),
    component: AdhkarCategoryPage,
});
const asItems = (res) => res?.items ?? res ?? [];
function AdhkarCategoryPage() {
    const { category } = Route.useParams();
    const { lang } = useLang();
    const meta = categoryById(category) || ADHKAR_CATEGORIES[0];
    const [items, setItems] = useState([]);
    const [progress, setProgress] = useState({});
    const [favorites, setFavorites] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const today = todayISO();
    useEffect(() => {
        let active = true;
        setLoading(true);
        Promise.all([
            appClient.entities.AdhkarItem.filter({ category, published: true }, { sort: "sort_order", limit: 100 }),
            appClient.entities.AdhkarProgress.filter({ category }, { limit: 200 }),
            appClient.entities.Favorite.filter({ kind: "adhkar" }, { limit: 200 }),
        ])
            .then(([i, p, f]) => {
            if (!active)
                return;
            const list = asItems(i);
            setItems(list);
            const map = {};
            for (const record of asItems(p))
                map[record.item_id] = record;
            setProgress(map);
            setFavorites(new Set(asItems(f).map((x) => x.ref_id)));
            setLoading(false);
            if (list[0]) {
                const existing = map[list[0].id];
                if (existing?.id) {
                    appClient.entities.AdhkarProgress.update(existing.id, { last_opened: todayISO() }).catch(() => { });
                }
                else {
                    appClient.entities.AdhkarProgress.create({
                        item_id: list[0].id,
                        category,
                        count: 0,
                        last_opened: todayISO(),
                    }).catch(() => { });
                }
            }
        })
            .catch(() => {
            if (active) {
                setError(translateUI("This category could not be loaded."));
                setLoading(false);
            }
        });
        return () => {
            active = false;
        };
    }, [category]);
    const completedToday = useMemo(() => Object.values(progress).filter((p) => p.completed_on === today).length, [progress, today]);
    const updateCount = async (item, nextCount) => {
        const existing = progress[item.id];
        const target = item.repeat_count || 0;
        const completed = target > 0 && nextCount >= target;
        const payload = {
            item_id: item.id,
            category: item.category,
            count: nextCount,
            last_opened: todayISO(),
            completed_on: completed ? todayISO() : existing?.completed_on || "",
        };
        try {
            let record = existing;
            if (record?.id) {
                await appClient.entities.AdhkarProgress.update(record.id, payload);
            }
            else {
                record = await appClient.entities.AdhkarProgress.create(payload);
            }
            setProgress((prev) => ({ ...prev, [item.id]: { ...record, ...payload } }));
            if (completed && existing?.completed_on !== today) {
                await appClient.entities.Activity.create({
                    type: "adhkar",
                    label: `Completed dhikr · ${item.title || meta.label}`,
                    count: 1,
                    activity_date: todayISO(),
                }).catch(() => { });
                toast.success(translateUI("Dhikr completed. May it be accepted."));
            }
        }
        catch {
            toast.error(translateUI("Your counter could not be saved."));
        }
    };
    const toggleFavorite = async (item) => {
        const isFav = favorites.has(item.id);
        try {
            if (isFav) {
                const list = await appClient.entities.Favorite.filter({ kind: "adhkar", ref_id: item.id }, { limit: 1 });
                const record = asItems(list)[0];
                if (record)
                    await appClient.entities.Favorite.delete(record.id);
                setFavorites((prev) => {
                    const next = new Set(prev);
                    next.delete(item.id);
                    return next;
                });
            }
            else {
                await appClient.entities.Favorite.create({
                    kind: "adhkar",
                    ref_id: item.id,
                    title: item.title || meta.label,
                    arabic: item.arabic,
                    source: item.reference || "",
                });
                setFavorites((prev) => new Set(prev).add(item.id));
            }
        }
        catch {
            toast.error(translateUI("The favourite could not be updated."));
        }
    };
    return (<div>
      <Link to="/adhkar" className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true"/><Trans text="All categories"/></Link>

      <div className="mt-3 rounded-2xl border border-border/80 bg-card p-6">
        <h1 className="font-heading text-3xl font-medium">{translateUI(meta.label)}</h1>
        <p className="mt-1.5 text-[0.85rem] text-muted-foreground">{meta.description}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-[0.72rem] font-medium text-primary">
          <Check className="h-3 w-3" aria-hidden="true"/>
          {completedToday}<Trans text="of"/>{items.length}<Trans text="completed today"/></p>
      </div>

      {loading ? (<div className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (<div key={i} className="h-40 animate-pulse rounded-2xl bg-secondary"/>))}
        </div>) : error ? (<p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[0.8rem] text-destructive">
          {error}
        </p>) : items.length === 0 ? (<div className="mt-4">
          <EmptyState icon={Check} title=<Trans text="No adhkar in this category yet"/> description=<Trans text="Published adhkar for this category will appear here once they are added."/> action={{ label: "Back to categories", to: "/adhkar" }}/>
        </div>) : (<ol className="mt-4 space-y-3">
          {items.map((item) => {
                const record = progress[item.id] || {};
                const count = record.count || 0;
                const target = item.repeat_count || 0;
                const done = record.completed_on === today;
                // French falls back to English until a French translation has been written for the item.
                const translation = lang === "fr" ? item.translation_fr || item.translation_en : item.translation_en;
                return (<li key={item.id} className={`rounded-2xl border bg-card p-5 ${done ? "border-primary/40" : "border-border/80"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    {item.title && (<p className="font-heading text-lg font-semibold">{item.title}</p>)}
                    {item.reference && (<p className="mt-0.5 text-[0.68rem] uppercase tracking-[0.12em] text-gold">
                        {item.reference}
                      </p>)}
                  </div>
                  <button type="button" onClick={() => toggleFavorite(item)} aria-pressed={favorites.has(item.id)} aria-label={translateUI("Save to favourites")} className={`flex h-8 w-8 items-center justify-center rounded-full border ${favorites.has(item.id) ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
                    <Heart className="h-3.5 w-3.5" fill={favorites.has(item.id) ? "currentColor" : "none"}/>
                  </button>
                </div>

                <p dir="rtl" lang="ar" className="font-arabic mt-4 text-end text-2xl leading-[2]">
                  {item.arabic}
                </p>

                {item.transliteration && (<p className="mt-3 text-[0.78rem] italic text-muted-foreground">{item.transliteration}</p>)}

                {translation && (<p className="mt-2 text-[0.85rem] leading-relaxed text-foreground/80">{translation}</p>)}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <div className="flex items-center gap-1 rounded-full border border-border p-1">
                    <button type="button" onClick={() => updateCount(item, Math.max(0, count - 1))} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-secondary" aria-label={translateUI("Decrease count")}>
                      <Minus className="h-3.5 w-3.5"/>
                    </button>
                    <span className="min-w-[3.5rem] text-center text-[0.78rem] font-semibold tabular-nums">
                      {count}
                      {target ? ` / ${target}` : ""}
                    </span>
                    <button type="button" onClick={() => updateCount(item, count + 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-label={translateUI("Increase count")}>
                      <Plus className="h-3.5 w-3.5"/>
                    </button>
                  </div>

                  <button type="button" onClick={() => updateCount(item, 0)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[0.72rem] font-medium">
                    <RotateCcw className="h-3 w-3" aria-hidden="true"/><Trans text="Reset"/></button>

                  {done ? (<span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-[0.72rem] font-semibold text-primary">
                      <Check className="h-3 w-3" aria-hidden="true"/><Trans text="Completed today"/></span>) : (<button type="button" onClick={() => updateCount(item, target || count + 1)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[0.72rem] font-semibold text-primary-foreground">
                      <Check className="h-3 w-3" aria-hidden="true"/><Trans text="Mark as completed"/></button>)}
                </div>
              </li>);
            })}
        </ol>)}
    </div>);
}
