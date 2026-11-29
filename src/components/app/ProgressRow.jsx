import { translateUI } from "@/lib/i18n";
export function ProgressRow({ label, value, target, unit = "" }) {
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[0.82rem] font-medium text-foreground">{label}</span>
        <span className="text-[0.72rem] tabular-nums text-muted-foreground">
          {value}
          {target ? ` / ${target}` : ""} {translateUI(unit)}
        </span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressRow;