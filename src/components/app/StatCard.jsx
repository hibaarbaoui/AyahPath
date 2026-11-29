export function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.7rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        {Icon && <Icon className="h-4 w-4 text-primary/70" aria-hidden="true" strokeWidth={1.7} />}
      </div>
      <p className="mt-3 font-heading text-3xl font-medium leading-none">{value}</p>
      {hint && <p className="mt-2 text-[0.72rem] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default StatCard;