import { useLang, translateUI } from "@/lib/i18n";

export function PageHeader({ eyebrow, title, description, actions }) {
  const { lang } = useLang();
  // Page headers are shared by every route. Resolve their text at render time so
  // they update immediately when the language changes (not only on navigation).
  const localize = (value) => value ? translateUI(value, lang) : value;
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gold">
            {localize(eyebrow)}
          </p>
        )}
        <h1 className="mt-1.5 font-heading text-[2rem] font-medium leading-tight sm:text-[2.4rem]">
          {localize(title)}
        </h1>
        {description && (
          <p className="mt-2 max-w-xl text-[0.88rem] leading-relaxed text-muted-foreground">
            {localize(description)}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export default PageHeader;
