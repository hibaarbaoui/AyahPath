export const RECITERS = [
  { id: "ar.alafasy", label: "Mishary Rashid Alafasy" },
  { id: "ar.husary", label: "Mahmoud Khalil Al-Husary" },
  { id: "ar.minshawi", label: "Mohamed Siddiq El-Minshawi" },
  { id: "ar.abdulbasitmurattal", label: "Abdul Basit Abdus Samad" },
];

export const TRANSLATIONS = [
  { id: "en.sahih", label: "Sahih International", language: "en" },
  { id: "en.pickthall", label: "Pickthall", language: "en" },
  { id: "en.yusufali", label: "Yusuf Ali", language: "en" },
  { id: "fr.hamidullah", label: "Hamidullah", language: "fr" },
];

export function ayahAudioUrl(globalAyahNumber, reciter = "ar.alafasy") {
  return `https://cdn.islamic.network/quran/audio/128/${reciter}/${globalAyahNumber}.mp3`;
}

export function surahAudioUrl(surahNumber, reciter = "ar.alafasy") {
  return `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${surahNumber}.mp3`;
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDate(iso, lang = "en") {
  if (!iso) return "";
  const locale = lang === "ar" ? "ar" : lang === "fr" ? "fr-FR" : "en-GB";
  return new Date(`${String(iso).slice(0, 10)}T12:00:00Z`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Prefer the recitation URL returned by UmmahAPI (via the server); fall back to the CDN builder
// only when the server did not return one for this reciter.
export function pickAyahAudio(ayah, reciter = "ar.alafasy") {
  return ayah?.audio || ayahAudioUrl(ayah?.number, reciter);
}

export function pickSurahAudio(data, surahNumber, reciter = "ar.alafasy") {
  return data?.surahAudio || surahAudioUrl(surahNumber, reciter);
}
