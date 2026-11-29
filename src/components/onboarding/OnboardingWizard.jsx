import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { usePreferences } from "@/components/app/usePreferences";
import { useLang, LANGUAGES } from "@/lib/i18n";
import { TRANSLATIONS } from "@/lib/quran-client";

const GOALS = [
  { id: "reading", key: "onboarding.reading" },
  { id: "memorization", key: "onboarding.memorization" },
  { id: "revision", key: "onboarding.revision" },
  { id: "understanding", key: "onboarding.understanding" },
  { id: "adhkar", key: "onboarding.adhkar" },
  { id: "hadith", key: "onboarding.hadith" },
];

const STEPS = ["language", "goals", "dailyGoal", "preferences", "summary"];

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="text-[0.78rem] font-semibold text-foreground">{label}</span>
      {hint && <span className="mt-0.5 block text-[0.72rem] text-muted-foreground">{hint}</span>}
      <div className="mt-2">{children}</div>
    </label>
  );
}

export function OnboardingWizard() {
  const navigate = useNavigate();
  const { prefs, loading, save } = usePreferences();
  const { setLang, t } = useLang();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    language: "en",
    goals: ["reading"],
    daily_reading_ayahs: 10,
    daily_memorization_ayahs: 3,
    daily_minutes: 15,
    arabic_font_size: 32,
    theme: "light",
    translation_edition: "en.sahih",
  });

  useEffect(() => {
    if (!prefs) return;
    setForm((f) => ({
      ...f,
      language: prefs.language || f.language,
      goals: prefs.goals?.length ? prefs.goals : f.goals,
      daily_reading_ayahs: prefs.daily_reading_ayahs ?? f.daily_reading_ayahs,
      daily_memorization_ayahs: prefs.daily_memorization_ayahs ?? f.daily_memorization_ayahs,
      daily_minutes: prefs.daily_minutes ?? f.daily_minutes,
      arabic_font_size: prefs.arabic_font_size ?? f.arabic_font_size,
      theme: prefs.theme || f.theme,
      translation_edition: prefs.translation_edition || f.translation_edition,
    }));
  }, [prefs]);

  const toggleGoal = (id) =>
    setForm((f) => ({
      ...f,
      goals: f.goals.includes(id) ? f.goals.filter((g) => g !== id) : [...f.goals, id],
    }));

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const canContinue = useMemo(() => {
    if (step === 1) return form.goals.length > 0;
    return true;
  }, [step, form.goals]);

  const finish = async () => {
    setSaving(true);
    setError("");
    try {
      await save({ ...form, onboarding_completed: true });
      setLang(form.language);
      navigate({ to: "/dashboard" });
    } catch (e) {
      setError(e?.message || t("onboarding.saveError"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-24 text-center text-sm text-muted-foreground">{t("onboarding.loading")}</div>;
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-12 sm:py-16">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gold">
        {t("onboarding.step", { current: step + 1, total: STEPS.length })}
      </p>
       <h1 className="mt-2 font-heading text-3xl font-medium sm:text-4xl">{t("onboarding.title")}</h1>

      <div className="mt-6 flex gap-1.5" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span
            key={s}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i <= step ? "bg-primary" : "bg-secondary"
            }`}
          />
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-6 sm:p-8">
        {step === 0 && (
          <div>
            <h2 className="font-heading text-2xl font-semibold">{t("onboarding.language")}</h2>
            <p className="mt-1 text-[0.84rem] text-muted-foreground">
              {t("onboarding.languageHint")}
            </p>
            <div className="mt-6 grid gap-2 sm:grid-cols-3">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => { set({ language: l.code }); setLang(l.code); }}
                  aria-pressed={form.language === l.code}
                  className={`rounded-xl border px-4 py-4 text-start transition-colors ${
                    form.language === l.code
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-secondary/60"
                  }`}
                >
                  <span className="block font-heading text-lg font-semibold">{l.label}</span>
                  <span className="text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                    {l.dir === "rtl" ? "RTL" : "LTR"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <h2 className="font-heading text-2xl font-semibold">{t("onboarding.goals")}</h2>
            <p className="mt-1 text-[0.84rem] text-muted-foreground">
              {t("onboarding.goalsHint")}
            </p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {GOALS.map((g) => {
                const active = form.goals.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGoal(g.id)}
                    aria-pressed={active}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-start text-[0.85rem] font-medium transition-colors ${
                      active ? "border-primary bg-primary/5 text-foreground" : "border-border hover:bg-secondary/60"
                    }`}
                  >
                    {t(g.key)}
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        active ? "border-primary bg-primary text-primary-foreground" : "border-border"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="font-heading text-2xl font-semibold">{t("onboarding.dailyGoal")}</h2>
            <p className="mt-1 text-[0.84rem] text-muted-foreground">
              {t("onboarding.dailyGoalHint")}
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label={t("onboarding.ayahsRead")}>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={form.daily_reading_ayahs}
                  onChange={(e) => set({ daily_reading_ayahs: Number(e.target.value) })}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
                />
              </Field>
              <Field label={t("onboarding.ayahsMemorize")}>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={form.daily_memorization_ayahs}
                  onChange={(e) => set({ daily_memorization_ayahs: Number(e.target.value) })}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
                />
              </Field>
              <Field label={t("onboarding.duration")} hint={t("onboarding.durationHint")}>
                <input
                  type="range"
                  min={5}
                  max={120}
                  step={5}
                  value={form.daily_minutes}
                  onChange={(e) => set({ daily_minutes: Number(e.target.value) })}
                  className="w-full accent-[hsl(var(--primary))]"
                />
                <span className="mt-1 block text-[0.75rem] text-muted-foreground">
                  {t("onboarding.minutes", { count: form.daily_minutes })}
                </span>
              </Field>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="font-heading text-2xl font-semibold">{t("onboarding.preferences")}</h2>
            <p className="mt-1 text-[0.84rem] text-muted-foreground">
              {t("onboarding.preferencesHint")}
            </p>
            <div className="mt-6 space-y-5">
              <Field label={t("settings.arabicSize")}>
                <input
                  type="range"
                  min={22}
                  max={56}
                  step={2}
                  value={form.arabic_font_size}
                  onChange={(e) => set({ arabic_font_size: Number(e.target.value) })}
                  className="w-full accent-[hsl(var(--primary))]"
                />
                <span
                  className="font-arabic mt-2 block leading-loose text-foreground"
                  dir="rtl"
                  style={{ fontSize: `${form.arabic_font_size}px` }}
                >
                  بِسْمِ ٱللَّهِ
                </span>
              </Field>

              <Field label={t("settings.appearance")}>
                <div className="flex gap-2">
                  {["light", "dark", "system"].map((theme) => (
                    <button
                      key={theme}
                      type="button"
                      onClick={() => set({ theme })}
                      aria-pressed={form.theme === theme}
                      className={`rounded-full border px-4 py-2 text-[0.8rem] font-medium capitalize ${
                        form.theme === theme
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border"
                      }`}
                    >
                      {({ light: t("settings.light"), dark: t("settings.dark"), system: t("settings.system") })[theme]}
                    </button>
                  ))}
                </div>
              </Field>

              <Field label={t("settings.translation")}>
                <select
                  value={form.translation_edition}
                  onChange={(e) => set({ translation_edition: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
                >
                  {TRANSLATIONS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.language.toUpperCase()} — {t.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <h2 className="font-heading text-2xl font-semibold">{t("onboarding.finish")}</h2>
            <p className="mt-1 text-[0.84rem] text-muted-foreground">
              {t("onboarding.preferencesHint")}
            </p>
            <dl className="mt-6 divide-y divide-border text-[0.85rem]">
              {[
                [t("settings.language"), LANGUAGES.find((l) => l.code === form.language)?.label],
                [
                  t("onboarding.goals"),
                  form.goals
                    .map((g) => { const goal = GOALS.find((x) => x.id === g); return goal ? t(goal.key) : null; })
                    .filter(Boolean)
                    .join(", "),
                ],
                [t("onboarding.ayahsRead"), `${form.daily_reading_ayahs} ayahs`],
                [t("onboarding.ayahsMemorize"), `${form.daily_memorization_ayahs} ayahs`],
                [t("onboarding.duration"), t("onboarding.minutes", { count: form.daily_minutes })],
                [t("settings.arabicSize"), `${form.arabic_font_size}px`],
                [t("settings.appearance"), ({ light: t("settings.light"), dark: t("settings.dark"), system: t("settings.system") })[form.theme]],
                [
                  t("settings.translation"),
                  TRANSLATIONS.find((t) => t.id === form.translation_edition)?.label,
                ],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-end font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[0.82rem] font-medium text-muted-foreground disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          {t("onboarding.back")}
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            disabled={!canContinue}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[0.82rem] font-semibold text-primary-foreground disabled:opacity-40"
          >
            {t("onboarding.next")}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={finish}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[0.82rem] font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saving ? t("common.loading") : t("onboarding.finish")}
          </button>
        )}
      </div>
    </div>
  );
}

export default OnboardingWizard;