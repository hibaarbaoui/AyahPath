// LEGACY fallback (Al-Quran Cloud). Used only when UmmahAPI is unreachable or returns an unexpected shape.
const API = "https://api.alquran.cloud/v1";

export const TRANSLATIONS = [
  { id: "en.sahih", label: "Sahih International", language: "en" },
  { id: "en.pickthall", label: "Pickthall", language: "en" },
  { id: "en.yusufali", label: "Yusuf Ali", language: "en" },
  { id: "fr.hamidullah", label: "Hamidullah", language: "fr" },
];

export const RECITERS = [
  { id: "ar.alafasy", label: "Mishary Rashid Alafasy" },
  { id: "ar.husary", label: "Mahmoud Khalil Al-Husary" },
  { id: "ar.minshawi", label: "Mohamed Siddiq El-Minshawi" },
  { id: "ar.abdulbasitmurattal", label: "Abdul Basit Abdus Samad" },
];

const allowedTranslation = (id) =>
  TRANSLATIONS.some((t) => t.id === id) ? id : "en.sahih";

const allowedReciter = (id) =>
  RECITERS.some((r) => r.id === id) ? id : "ar.alafasy";

let surahCache = null;

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw Object.assign(new Error(`Quran source responded with ${res.status}`), {
      status: 502,
      code: "QURAN_SOURCE_ERROR",
    });
  }
  const json = await res.json();
  if (json.code && json.code !== 200) {
    throw Object.assign(new Error(json.status || "Quran source error"), {
      status: 502,
      code: "QURAN_SOURCE_ERROR",
    });
  }
  return json.data;
}

export async function fetchSurahList() {
  if (surahCache) return surahCache;
  const data = await getJson(`${API}/surah`);
  surahCache = data.map((s) => ({
    number: s.number,
    name: s.name,
    englishName: s.englishName,
    englishNameTranslation: s.englishNameTranslation,
    numberOfAyahs: s.numberOfAyahs,
    revelationType: s.revelationType,
  }));
  return surahCache;
}

export async function fetchSurah(number, translationId) {
  const edition = allowedTranslation(translationId);
  const data = await getJson(`${API}/surah/${number}/editions/quran-uthmani,${edition}`);
  const arabic = data.find((d) => d.edition.identifier === "quran-uthmani") || data[0];
  const translated = data.find((d) => d.edition.identifier === edition) || data[1];

  return {
    surah: {
      number: arabic.number,
      name: arabic.name,
      englishName: arabic.englishName,
      englishNameTranslation: arabic.englishNameTranslation,
      numberOfAyahs: arabic.numberOfAyahs,
      revelationType: arabic.revelationType,
    },
    translation: { id: edition, label: translated?.edition?.englishName || edition },
    ayahs: arabic.ayahs.map((a, i) => ({
      number: a.number,
      numberInSurah: a.numberInSurah,
      text: a.text,
      translation: translated?.ayahs?.[i]?.text || "",
      juz: a.juz,
      page: a.page,
    })),
  };
}

export async function fetchAyahStudy(number, ayah, translationId) {
  const edition = allowedTranslation(translationId);
  const data = await getJson(`${API}/ayah/${number}:${ayah}/editions/quran-uthmani,${edition}`);
  const arabic = data.find((d) => d.edition.identifier === "quran-uthmani") || data[0];
  const translated = data.find((d) => d.edition.identifier === edition) || data[1];

  let tafsir = null;
  try {
    const t = await getJson(`${API}/ayah/${number}:${ayah}/ar.muyassar`);
    if (t?.text) {
      tafsir = {
        text: t.text,
        source: "King Fahad Quran Complex (Tafsir al-Muyassar)",
        language: "ar",
      };
    }
  } catch {
    tafsir = null;
  }

  return {
    surah: {
      number: arabic.surah.number,
      name: arabic.surah.name,
      englishName: arabic.surah.englishName,
      englishNameTranslation: arabic.surah.englishNameTranslation,
      numberOfAyahs: arabic.surah.numberOfAyahs,
      revelationType: arabic.surah.revelationType,
    },
    ayah: {
      number: arabic.number,
      numberInSurah: arabic.numberInSurah,
      text: arabic.text,
      translation: translated?.text || "",
      translationLabel: translated?.edition?.englishName || edition,
    },
    tafsir,
  };
}

export async function fetchRandomAyah(translationId) {
  const edition = allowedTranslation(translationId);
  const total = 6236;
  const globalNumber = 1 + Math.floor(Math.random() * total);
  const data = await getJson(`${API}/ayah/${globalNumber}/editions/quran-uthmani,${edition}`);
  const arabic = data.find((d) => d.edition.identifier === "quran-uthmani") || data[0];
  const translated = data.find((d) => d.edition.identifier === edition) || data[1];
  return {
    surah: {
      number: arabic.surah.number,
      name: arabic.surah.name,
      englishName: arabic.surah.englishName,
      numberOfAyahs: arabic.surah.numberOfAyahs,
    },
    numberInSurah: arabic.numberInSurah,
    text: arabic.text,
    translation: translated?.text || "",
  };
}

export function audioUrl(globalAyahNumber, reciterId) {
  return `https://cdn.islamic.network/quran/audio/128/${allowedReciter(reciterId)}/${globalAyahNumber}.mp3`;
}

export function surahAudioUrl(surahNumber, reciterId) {
  return `https://cdn.islamic.network/quran/audio-surah/128/${allowedReciter(reciterId)}/${surahNumber}.mp3`;
}