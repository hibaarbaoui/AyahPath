import { useCallback, useEffect, useState } from "react";
import { appClient } from "@/api/ayahpathClient";
import { useLang } from "@/lib/i18n";

const DEFAULTS = {
  language: "en",
  theme: "light",
  goals: [],
  daily_reading_ayahs: 10,
  daily_memorization_ayahs: 3,
  daily_minutes: 15,
  arabic_font_size: 32,
  translation_edition: "en.sahih",
  reciter: "ar.alafasy",
  high_contrast: false,
  reduced_motion: false,
  onboarding_completed: false,
};

export function usePreferences() {
  const { setLang } = useLang();
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await appClient.entities.UserPreferences.list({ sort: "-created_date", limit: 1 });
      const items = page?.items ?? page ?? [];
      let current = items[0];
      if (!current) {
        current = await appClient.entities.UserPreferences.create(DEFAULTS);
      }
      setPrefs({ ...DEFAULTS, ...current });
      return { ...DEFAULTS, ...current };
    } catch (e) {
      console.error("Could not load preferences:", e);
      setError(e);
      setPrefs(DEFAULTS);
      return DEFAULTS;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (prefs?.language) setLang(prefs.language);
  }, [prefs?.language, setLang]);

  useEffect(() => {
    const root = document.documentElement;
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const dark = prefs?.theme === "dark" || (prefs?.theme === "system" && prefersDark);
    root.classList.toggle("dark", Boolean(dark));
    root.classList.toggle("high-contrast", Boolean(prefs?.high_contrast));
    root.classList.toggle("reduce-motion", Boolean(prefs?.reduced_motion));
  }, [prefs?.theme, prefs?.high_contrast, prefs?.reduced_motion]);

  const save = useCallback(
    async (patch) => {
      // Without a saved row there is nothing to update. Fail loudly instead of pretending it worked,
      // otherwise the app sends the user back to onboarding forever.
      if (!prefs?.id) {
        throw new Error(
          error?.message
            ? `Could not load your settings from the database: ${error.message}`
            : "Your settings are not loaded yet. Please try again."
        );
      }
      const updated = await appClient.entities.UserPreferences.update(prefs.id, patch);
      setPrefs((p) => ({ ...p, ...patch, ...updated }));
      return updated;
    },
    [prefs?.id, error]
  );

  return { prefs, loading, error, save, reload: load };
}

export default usePreferences;