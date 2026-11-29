import { Link } from "@tanstack/react-router";

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      {Icon && (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" strokeWidth={1.6} />
        </span>
      )}
      <h3 className="mt-4 font-heading text-xl font-semibold">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[0.84rem] leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {action?.to && (
        <Link
          to={action.to}
          className="mt-5 rounded-full bg-primary px-5 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"
        >
          {action.label}
        </Link>
      )}
      {action?.onClick && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-5 rounded-full bg-primary px-5 py-2.5 text-[0.8rem] font-semibold text-primary-foreground"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export default EmptyState;