// Quran data layer.
//
// Primary source : UmmahAPI (https://ummahapi.com/api/docs)  -> text, translations, tafsir, audio
// Fallback       : Al-Quran Cloud (quran.legacy.server.js)   -> used when UmmahAPI is unreachable,
//                  returns an unexpected shape, or for the one translation UmmahAPI cannot replace
//                  exactly (French, Hamidullah).
//
// The exported names and return shapes are the same as before, so the routes and server functions
// that import this file keep working. Saved user preferences ("en.sahih", "ar.alafasy", ...) keep
// their ids; only the internal mapping to UmmahAPI keys is new.

import { ummahGet, pick, findArray, textOf, stripHtml, hasArabic } from "@/lib/ummah.server";
import * as legacy from "@/lib/quran.legacy.server";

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

// App translation id -> where the text comes from.
const TRANSLATION_SOURCES = {
  "en.sahih": { ummah: "sahih_international" },
  "en.pickthall": { ummah: "pickthall" },
  "en.yusufali": { ummah: "yusuf_ali" },
  // UmmahAPI offers a "french" edition but does not name the translator. Hamidullah stays on
  // Al-Quran Cloud so the label shown in the UI remains accurate.
  // To move it to UmmahAPI after checking the edition, replace this line with: { ummah: "french" }
  "fr.hamidullah": { legacy: true },
};

// Words used to find each reciter in UmmahAPI's /quran/reciters list (ids there are numeric).
const RECITER_HINTS = {
  "ar.alafasy": ["afasy"],
  "ar.husary": ["husary", "hussary"],
  "ar.minshawi": ["minshawi", "minshawy"],
  "ar.abdulbasitmurattal": ["abdulbasit", "abdelbasit", "basit"],
};

const allowedTranslation = (id) => (TRANSLATIONS.some((t) => t.id === id) ? id : "en.sahih");
const allowedReciter = (id) => (RECITERS.some((r) => r.id === id) ? id : "ar.alafasy");

const MUYASSAR_SOURCE = "King Fahad Quran Complex (Tafsir al-Muyassar)";
const TOTAL_AYAHS = 6236;

const warn = (what, err) =>
  console.warn(`[quran] UmmahAPI ${what} failed, using Al-Quran Cloud: ${err?.message || err}`);

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};
const isUrl = (s) => typeof s === "string" && /^https?:\/\//i.test(s);
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");

// ---------- Surah list ----------

let surahCache = null;

function revelationOf(value) {
  const s = String(value || "").toLowerCase();
  if (/mec|mak/.test(s)) return "Meccan";
  if (/med/.test(s)) return "Medinan";
  return undefined;
}

function arabicNameOf(s) {
  const preferred = pick(s, ["name_arabic", "arabic_name", "nameArabic", "name_ar", "arabic", "name"]);
  if (typeof preferred === "string" && hasArabic(preferred)) return preferred;
  for (const v of Object.values(s)) if (typeof v === "string" && hasArabic(v)) return v;
  return undefined;
}

function englishNameOf(s) {
  for (const k of [
    "name_english",
    "english_name",
    "englishName",
    "name_transliteration",
    "transliteration",
    "name_en",
    "name_latin",
    "name_simple",
    "english",
    "name",
  ]) {
    const v = s[k];
    if (typeof v === "string" && v && !hasArabic(v)) return v;
  }
  return undefined;
}

function ayahCountOf(s) {
  for (const k of [
    "numberOfAyahs",
    "total_verses",
    "verses_count",
    "verse_count",
    "ayah_count",
    "ayahs_count",
    "total_ayahs",
    "number_of_verses",
    "verses",
    "ayahs",
  ]) {
    const v = s[k];
    const n = Array.isArray(v) ? v.length : toInt(v);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return NaN;
}

async function ummahSurahList() {
  const data = await ummahGet("/quran/surahs", {}, { ttl: 24 * 3600_000 });
  const rows = findArray(data, ["surahs", "chapters", "data"]);

  let list = rows.map((raw, i) => {
    const s = raw && typeof raw.name === "object" ? { ...raw, ...raw.name } : raw || {};
    return {
      number: toInt(pick(s, ["number", "surah", "surah_number", "id", "index"])) || i + 1,
      name: arabicNameOf(s),
      englishName: englishNameOf(s),
      englishNameTranslation: pick(s, [
        "englishNameTranslation",
        "name_translation",
        "translated_name",
        "english_translation",
        "meaning",
        "name_meaning",
        "translation",
      ]),
      numberOfAyahs: ayahCountOf(s),
      revelationType: revelationOf(
        pick(s, ["revelationType", "revelation_place", "revelation_type", "revelation", "place", "type"])
      ),
    };
  });

  list = list.sort((a, b) => a.number - b.number);
  const sane =
    list.length === 114 &&
    list.every((s, i) => s.number === i + 1 && Number.isFinite(s.numberOfAyahs)) &&
    list.reduce((sum, s) => sum + s.numberOfAyahs, 0) === TOTAL_AYAHS;
  if (!sane) throw new Error("unexpected surah list shape");

  // Fill descriptive fields UmmahAPI does not provide (e.g. "The Opening") from Al-Quran Cloud.
  const incomplete = list.some(
    (s) => !s.name || !s.englishName || !s.englishNameTranslation || !s.revelationType
  );
  if (incomplete) {
    const old = await legacy.fetchSurahList();
    const byNumber = new Map(old.map((s) => [s.number, s]));
    list = list.map((s) => {
      const o = byNumber.get(s.number) || {};
      return {
        ...s,
        name: s.name || o.name || "",
        englishName: s.englishName || o.englishName || "",
        englishNameTranslation: s.englishNameTranslation || o.englishNameTranslation || "",
        revelationType: s.revelationType || o.revelationType || "",
      };
    });
  }
  return list;
}

export async function fetchSurahList() {
  if (surahCache) return surahCache;
  try {
    surahCache = await ummahSurahList();
  } catch (err) {
    warn("surah list", err);
    surahCache = await legacy.fetchSurahList();
  }
  return surahCache;
}

const publicSurah = (s) => ({
  number: s.number,
  name: s.name,
  englishName: s.englishName,
  englishNameTranslation: s.englishNameTranslation,
  numberOfAyahs: s.numberOfAyahs,
  revelationType: s.revelationType,
});

// Position of a verse in the whole Quran (1-6236); this is the number the app already stores.
function globalNumber(list, surah, ayah) {
  let offset = 0;
  for (const s of list) {
    if (s.number === surah) return offset + ayah;
    offset += s.numberOfAyahs;
  }
  return NaN;
}

function locateGlobal(list, global) {
  let left = global;
  for (const s of list) {
    if (left <= s.numberOfAyahs) return { surah: s.number, ayah: left };
    left -= s.numberOfAyahs;
  }
  return null;
}

// ---------- Reciters and audio ----------

let reciterMap = null;

async function resolveReciterId(appReciter) {
  if (!reciterMap) {
    try {
      const data = await ummahGet("/quran/reciters", {}, { ttl: 24 * 3600_000 });
      const rows = findArray(data, ["reciters", "data"]);
      const map = {};
      for (const [appId, hints] of Object.entries(RECITER_HINTS)) {
        const row = rows.find((r) => {
          const hay = norm(
            Object.values(r || {})
              .filter((v) => typeof v === "string")
              .join(" ")
          );
          return hints.some((h) => hay.includes(h));
        });
        const id = row && pick(row, ["id", "reciter_id", "number", "key"]);
        if (id !== undefined) map[appId] = id;
      }
      reciterMap = map;
    } catch {
      return null; // not cached: try again on the next request
    }
  }
  return reciterMap[appReciter] ?? null;
}

// Finds an mp3 URL inside whatever UmmahAPI returned for audio. When a reciter id is given and the
// payload lists several reciters, only that reciter's URL is accepted (never another reciter's).
function findAudioUrl(node, id, depth = 0) {
  if (node == null || depth > 4) return null;
  if (isUrl(node)) return node;

  if (Array.isArray(node)) {
    const hit = node.find(
      (x) =>
        x &&
        typeof x === "object" &&
        [x.reciter_id, x.reciterId, x.id, x.reciter].some((r) => r != null && String(r) === String(id))
    );
    if (hit) return findAudioUrl(hit, null, depth + 1);
    return node.length === 1 ? findAudioUrl(node[0], id, depth + 1) : null;
  }

  if (typeof node === "object") {
    if (id != null && node[id] !== undefined) {
      const u = findAudioUrl(node[id], null, depth + 1);
      if (u) return u;
    }
    for (const k of ["url", "audio_url", "audioUrl", "mp3", "link", "src", "audio", "full_surah", "full"]) {
      if (node[k] !== undefined) {
        const u = findAudioUrl(node[k], id, depth + 1);
        if (u) return u;
      }
    }
  }
  return null;
}

const audioOf = (v, ummahReciterId) =>
  ummahReciterId == null
    ? null
    : findAudioUrl(pick(v, ["audio", "audio_url", "audioUrl", "recitation", "recitations", "audios"]), ummahReciterId);

async function ummahSurahAudio(surah, ummahReciterId) {
  if (ummahReciterId == null) return null;
  try {
    const data = await ummahGet(`/quran/audio/${surah}`, { reciter: ummahReciterId });
    const node = pick(data, ["surah_audio", "full_surah", "full_audio", "audio_url", "url", "audio"]) ?? data;
    return findAudioUrl(node, ummahReciterId);
  } catch {
    return null;
  }
}

// ---------- Verse field readers ----------

function arabicOfRaw(v) {
  for (const k of ["arabic", "text_uthmani", "uthmani", "arabic_text", "text_ar", "text"]) {
    const raw = v?.[k];
    const t =
      raw && typeof raw === "object"
        ? textOf(pick(raw, ["uthmani", "text_uthmani", "text", "simple"]) ?? raw)
        : textOf(raw);
    if (t && hasArabic(t)) return t;
  }
  for (const val of Object.values(v || {})) if (typeof val === "string" && hasArabic(val)) return val;
  return "";
}

// Accepts a plain string, a { key: text } map, or an array of { key|id|slug, text } entries.
function translationOf(v, key) {
  const t = pick(v, ["translations", "translation"]);
  if (t == null) return "";
  if (typeof t === "string") return t;

  if (Array.isArray(t)) {
    const hit = t.find((x) => x && [x.key, x.id, x.slug, x.name, x.translation_key].some((k) => norm(k) === norm(key)));
    if (hit) return textOf(hit);
    return t.length === 1 ? textOf(t[0]) : "";
  }

  if (typeof t === "object") {
    if (t[key] !== undefined) return textOf(t[key]);
    const match = Object.keys(t).find((k) => norm(k) === norm(key));
    if (match) return textOf(t[match]);
    const keys = Object.keys(t);
    return keys.length === 1 ? textOf(t[keys[0]]) : "";
  }
  return "";
}

// UmmahAPI can return a stray leading space (e.g. " قُلْ هُوَ ٱللَّهُ أَحَدٌ"): trim it so texts compare cleanly.
const arabicOf = (v) => arabicOfRaw(v).trim();

// Every UmmahAPI surah response also lists the full-surah mp3 of 13 reciters:
//   data.audio = [{ reciter_id, reciter, style, surah_audio }, ...]
// so the reciter can be found by name without a separate reciters call.
function reciterRowOf(data, appReciter) {
  const rows = Array.isArray(data?.audio) ? data.audio : [];
  const hints = RECITER_HINTS[appReciter] || [];
  const hits = rows.filter((r) => hints.some((h) => norm(r?.reciter).includes(h)));
  return hits.find((r) => !/mujawwad/i.test(`${r?.style} ${r?.reciter}`)) || null;
}

// The per-verse link inside a surah response (audio.ayah_audio) is always Alafasy's recitation, so it
// is used for Alafasy only. Any other reciter gets no per-verse link here (the app's CDN builder is used).
const ayahAudioOf = (v, row) =>
  row && norm(row.reciter).includes("afasy") && isUrl(v?.audio?.ayah_audio) ? v.audio.ayah_audio : null;

// ---------- Surah ----------

// Verses may come back as an array or as an object keyed by verse number.
function verseRows(data) {
  for (const key of ["verses", "ayahs"]) {
    const v = data?.[key];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.keys(v)
        .sort((a, b) => Number(a) - Number(b))
        .map((k) => v[k]);
    }
  }
  return findArray(data, ["verses", "ayahs"]);
}

async function ummahSurah(number, translation, reciter) {
  const list = await fetchSurahList();
  const meta = list.find((s) => s.number === number);
  if (!meta) throw new Error("unknown surah");

  const src = TRANSLATION_SOURCES[translation];
  const ummahReciterId = await resolveReciterId(reciter);

  const [data, surahAudio] = await Promise.all([
    ummahGet(`/quran/surah/${number}`, { translation: src.ummah, reciter: ummahReciterId ?? undefined }),
    ummahSurahAudio(number, ummahReciterId),
  ]);

  const rows = verseRows(data);
  if (rows.length !== meta.numberOfAyahs) throw new Error("verse count does not match the surah");
  const reciterRow = reciterRowOf(data, reciter);
  const fullSurahAudio = surahAudio || (reciterRow && isUrl(reciterRow.surah_audio) ? reciterRow.surah_audio : null);

  const numbers = rows.map((v) => toInt(pick(v, ["ayah", "verse", "ayah_number", "verse_number", "number_in_surah", "numberInSurah", "number"])));
  const ordered = numbers.every((n, i) => n === i + 1);
  const offset = globalNumber(list, number, 0);

  const ayahs = rows.map((v, i) => {
    const text = arabicOf(v);
    if (!text) throw new Error(`verse ${i + 1} has no Arabic text`);
    const numberInSurah = ordered ? numbers[i] : i + 1;
    return {
      number: offset + numberInSurah,
      numberInSurah,
      text,
      translation: src.ummah ? translationOf(v, src.ummah) : "",
      juz: toInt(pick(v, ["juz", "juz_number"])) || null,
      page: toInt(pick(v, ["page", "page_number"])) || null,
      audio: audioOf(v, ummahReciterId) || ayahAudioOf(v, reciterRow),
    };
  });

  if (src.ummah) {
    const filled = ayahs.filter((a) => a.translation).length;
    if (filled < ayahs.length * 0.9) throw new Error("translation missing from response");
  } else {
    const old = await legacy.fetchSurah(number, translation);
    ayahs.forEach((a, i) => {
      a.translation = old.ayahs[i]?.translation || "";
    });
  }

  return {
    surah: publicSurah(meta),
    translation: { id: translation, label: TRANSLATIONS.find((t) => t.id === translation)?.label || translation },
    ayahs,
    surahAudio: fullSurahAudio,
    source: "ummahapi",
  };
}

export async function fetchSurah(number, translationId, reciterId) {
  const translation = allowedTranslation(translationId);
  const reciter = allowedReciter(reciterId);
  try {
    return await ummahSurah(Number(number), translation, reciter);
  } catch (err) {
    warn(`surah ${number}`, err);
    return { ...(await legacy.fetchSurah(number, translation)), source: "alquran.cloud" };
  }
}

// ---------- Single ayah, study view, random ayah ----------

async function fetchMuyassar(surah, ayah) {
  try {
    const data = await ummahGet(`/tafsir/muyassar/surah/${surah}/ayah/${ayah}`);
    const text = stripHtml(textOf(pick(data, ["text", "tafsir", "commentary", "content"]) ?? data));
    return text ? { text, source: MUYASSAR_SOURCE, language: "ar" } : null;
  } catch {
    return null;
  }
}

async function ummahAyah(surahNo, ayahNo, translation, { withAudio = false } = {}) {
  const list = await fetchSurahList();
  const meta = list.find((s) => s.number === surahNo);
  if (!meta || ayahNo < 1 || ayahNo > meta.numberOfAyahs) throw new Error("ayah out of range");

  const src = TRANSLATION_SOURCES[translation];
  const data = await ummahGet(`/quran/surah/${surahNo}/ayah/${ayahNo}`);
  const verse = [data?.verse, data?.ayah].find((x) => x && typeof x === "object") || data;

  const text = arabicOf(verse) || arabicOf(data);
  if (!text) throw new Error("no Arabic text in response");

  let translated = "";
  let translationLabel = TRANSLATIONS.find((t) => t.id === translation)?.label || translation;
  let oldTafsir = null;
  if (src.ummah) {
    translated = translationOf(verse, src.ummah) || translationOf(data, src.ummah);
    if (!translated) throw new Error("translation missing from response");
  } else {
    const old = await legacy.fetchAyahStudy(surahNo, ayahNo, translation);
    translated = old.ayah.translation;
    translationLabel = old.ayah.translationLabel || translationLabel;
    oldTafsir = old.tafsir;
  }

  const audioReciter = withAudio ? await resolveReciterId("ar.alafasy") : null;

  return {
    surah: publicSurah(meta),
    ayah: {
      number: globalNumber(list, surahNo, ayahNo),
      numberInSurah: ayahNo,
      text,
      translation: translated,
      translationLabel,
    },
    audio: withAudio ? audioOf(verse, audioReciter) : null,
    oldTafsir,
  };
}

export async function fetchAyahStudy(number, ayah, translationId) {
  const translation = allowedTranslation(translationId);
  try {
    const [core, ummahTafsir] = await Promise.all([
      ummahAyah(Number(number), Number(ayah), translation, { withAudio: true }),
      fetchMuyassar(number, ayah),
    ]);

    let tafsir = ummahTafsir || core.oldTafsir;
    if (!tafsir) {
      // UmmahAPI had no tafsir for this verse; keep the previous behaviour as a safety net.
      try {
        tafsir = (await legacy.fetchAyahStudy(number, ayah, translation)).tafsir;
      } catch {
        tafsir = null;
      }
    }
    return { surah: core.surah, ayah: core.ayah, tafsir, audio: core.audio, source: "ummahapi" };
  } catch (err) {
    warn(`ayah ${number}:${ayah}`, err);
    return { ...(await legacy.fetchAyahStudy(number, ayah, translation)), audio: null, source: "alquran.cloud" };
  }
}

export async function fetchRandomAyah(translationId) {
  const translation = allowedTranslation(translationId);
  try {
    const list = await fetchSurahList();
    const global = 1 + Math.floor(Math.random() * TOTAL_AYAHS);
    const pos = locateGlobal(list, global);
    if (!pos) throw new Error("could not locate verse");
    const core = await ummahAyah(pos.surah, pos.ayah, translation);
    return {
      surah: {
        number: core.surah.number,
        name: core.surah.name,
        englishName: core.surah.englishName,
        numberOfAyahs: core.surah.numberOfAyahs,
      },
      numberInSurah: core.ayah.numberInSurah,
      text: core.ayah.text,
      translation: core.ayah.translation,
    };
  } catch (err) {
    warn("random ayah", err);
    return legacy.fetchRandomAyah(translation);
  }
}

// ---------- Audio URL builders ----------
// Synchronous CDN builders, kept only as a last resort when UmmahAPI returns no URL for a reciter.
// The routes use the URLs that fetchSurah / fetchAyahStudy return first.

export const audioUrl = legacy.audioUrl;
export const surahAudioUrl = legacy.surahAudioUrl;
