import { useLang, translateUI } from "@/lib/i18n";
export function LegalPage({ eyebrow, title, intro, sections }) {
  const { lang } = useLang();
  const localize = (value) => value ? translateUI(value, lang) : value;
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-gold">{localize(eyebrow)}</p>
      <h1 className="mt-4 font-heading text-4xl font-medium leading-tight sm:text-[3rem]">{localize(title)}</h1>
      <p className="mt-5 text-[0.98rem] leading-relaxed text-muted-foreground">{localize(intro)}</p>
      <div className="mt-12 space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-heading text-2xl font-semibold">{localize(s.title)}</h2>
            <p className="mt-2.5 text-[0.9rem] leading-relaxed text-muted-foreground">{localize(s.body)}</p>
          </section>
        ))}
      </div>
    </main>
  );
}

export default LegalPage;