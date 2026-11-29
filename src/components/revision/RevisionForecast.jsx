import {Trans, translateUI} from "@/lib/i18n";
export function RevisionForecast({ days }) {
    const peak = Math.max(1, ...days.map((day) => day.count));
    const weekTotal = days.reduce((sum, day) => sum + day.count, 0);
    return (<section className="rounded-2xl border border-border/80 bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><Trans text="Next 7 days"/></h2>
        <p className="text-[0.72rem] text-muted-foreground">
          {weekTotal === 0
            ? translateUI("Nothing scheduled")
            : `${weekTotal} ${translateUI(weekTotal > 1 ? "reviews" : "review")} ${translateUI("ahead")}`}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((day) => (<div key={day.date} className="flex flex-col items-center gap-2">
            <div className="flex h-24 w-full items-end overflow-hidden rounded-lg bg-secondary/70">
              <div className={`w-full rounded-lg transition-all ${day.count === 0 ? "bg-transparent" : "bg-primary/80"}`} style={{ height: day.count === 0 ? 0 : `${Math.max(8, (day.count / peak) * 100)}%` }}/>
            </div>
            <span className="text-[0.66rem] uppercase tracking-[0.1em] text-muted-foreground">
              {translateUI(day.label)}
            </span>
            <span className="text-[0.72rem] font-medium tabular-nums">{day.count || "·"}</span>
          </div>))}
      </div>
    </section>);
}
export default RevisionForecast;
