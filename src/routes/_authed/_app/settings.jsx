import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { usePreferences } from "@/components/app/usePreferences";
import { useLang, LANGUAGES } from "@/lib/i18n";
import { PageHeader } from "@/components/app/PageHeader";
import { TRANSLATIONS, RECITERS } from "@/lib/quran-client";
export const Route = createFileRoute("/_authed/_app/settings")({
    head: () => ({ meta: [{ title: translateUI("Settings — AyahPath") }] }),
    component: SettingsPage,
});
function Section({ title, description, children }) {
    return (<section className="rounded-2xl border border-border/80 bg-card p-6">
      <h2 className="font-heading text-xl font-semibold">{title}</h2>
      {description && <p className="mt-1 text-[0.78rem] text-muted-foreground">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>);
}
function Choice({ active, onClick, children }) {
    return (<button type="button" onClick={onClick} aria-pressed={active} className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[0.8rem] font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary"}`}>
      {active && <Check className="h-3 w-3" aria-hidden="true"/>}
      {children}
    </button>);
}
function SettingsPage() {
    const { prefs, save, loading } = usePreferences();
    const { setLang, t } = useLang();
    const update = async (patch, message = t("settings.saved")) => {
        try {
            await save(patch);
            if (patch.language)
                setLang(patch.language);
            toast.success(message);
        }
        catch {
            toast.error(t("settings.saveError"));
        }
    };
    if (loading) {
        return <div className="h-64 animate-pulse rounded-2xl bg-secondary"/>;
    }
    return (<div>
      <PageHeader eyebrow={t("settings.eyebrow")} title={t("settings.title")} description={t("settings.description")}/>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("settings.language")} description={t("settings.languageDescription")}>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (<Choice key={l.code} active={prefs?.language === l.code} onClick={() => update({ language: l.code }, `${l.label}`)}>
                {l.label}
              </Choice>))}
          </div>
        </Section>

        <Section title={t("settings.appearance")} description={t("settings.appearanceDescription")}>
          <div className="flex flex-wrap gap-2">
            {["light", "dark", "system"].map((theme) => (<Choice key={theme} active={prefs?.theme === theme} onClick={() => update({ theme })}>
                <span className="capitalize">{({ light: t("settings.light"), dark: t("settings.dark"), system: t("settings.system") })[theme]}</span>
              </Choice>))}
          </div>
        </Section>

        <Section title={t("settings.quran")} description={t("settings.quranDescription")}>
          <label className="block text-[0.78rem] font-medium">
            {t("settings.arabicSize")} — {prefs?.arabic_font_size || 32}<Trans text="px"/><input type="range" min={22} max={56} step={2} value={prefs?.arabic_font_size || 32} onChange={(e) => update({ arabic_font_size: Number(e.target.value) })} className="mt-2 w-full accent-[hsl(var(--primary))]"/>
          </label>
          <p dir="rtl" lang="ar" className="font-arabic rounded-xl bg-secondary/40 px-4 py-3 text-center leading-loose" style={{ fontSize: `${prefs?.arabic_font_size || 32}px` }}>
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>

          <label className="block text-[0.78rem] font-medium">
            {t("settings.translation")}
            <select value={prefs?.translation_edition || "en.sahih"} onChange={(e) => update({ translation_edition: e.target.value })} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
              {TRANSLATIONS.map((t) => (<option key={t.id} value={t.id}>
                  {t.language.toUpperCase()} — {t.label}
                </option>))}
            </select>
          </label>
        </Section>

        <Section title={t("settings.accessibility")} description={t("settings.accessibilityDescription")}>
          <div className="space-y-3">
            {[
            {
                key: "high_contrast",
                label: t("settings.highContrast"),
                hint: t("settings.highContrastHint"),
            },
            {
                key: "reduced_motion",
                label: t("settings.reducedMotion"),
                hint: t("settings.reducedMotionHint"),
            },
        ].map((option) => (<label key={option.key} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border px-4 py-3">
                <span>
                  <span className="block text-[0.83rem] font-medium">{option.label}</span>
                  <span className="block text-[0.72rem] text-muted-foreground">{option.hint}</span>
                </span>
                <input type="checkbox" checked={Boolean(prefs?.[option.key])} onChange={(e) => update({ [option.key]: e.target.checked })} className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"/>
              </label>))}
          </div>
          <p className="text-[0.72rem] text-muted-foreground">
            {t("settings.keyboard")}
          </p>
        </Section>

        <Section title={t("settings.audio")} description={t("settings.audioDescription")}>
          <label className="block text-[0.78rem] font-medium">
            {t("settings.reciter")}
            <select value={prefs?.reciter || "ar.alafasy"} onChange={(e) => update({ reciter: e.target.value })} className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
              {RECITERS.map((r) => (<option key={r.id} value={r.id}>
                  {r.label}
                </option>))}
            </select>
          </label>
          <p className="text-[0.72rem] text-muted-foreground">
            {t("settings.audioHint")}
          </p>
        </Section>

        <Section title={t("settings.privacy")} description={t("settings.privacyDescription")}>
          <p className="text-[0.8rem] text-muted-foreground">
            {t("settings.privacyHint")}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href="/profile" className="rounded-full border border-border px-4 py-2 text-[0.8rem] font-medium">
              {t("settings.openProfile")}
            </a>
            <a href="/privacy" className="rounded-full border border-border px-4 py-2 text-[0.8rem] font-medium">
              {t("settings.privacyPolicy")}
            </a>
          </div>
        </Section>
      </div>
    </div>);
}
