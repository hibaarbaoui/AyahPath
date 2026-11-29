// LEGACY fallback (fawazahmed0 hadith CDN). Used for French text, chapter filters and when UmmahAPI is unavailable.
const CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";

export const HADITH_BOOKS = [
  { id: "bukhari", name: "Sahih al-Bukhari", arabicName: "صحيح البخاري" },
  { id: "muslim", name: "Sahih Muslim", arabicName: "صحيح مسلم" },
  { id: "abudawud", name: "Sunan Abu Dawud", arabicName: "سنن أبي داود" },
  { id: "tirmidhi", name: "Jami' at-Tirmidhi", arabicName: "جامع الترمذي" },
  { id: "nasai", name: "Sunan an-Nasa'i", arabicName: "سنن النسائي" },
  { id: "ibnmajah", name: "Sunan Ibn Majah", arabicName: "سنن ابن ماجه" },
  { id: "malik", name: "Muwatta Malik", arabicName: "موطأ مالك" },
  { id: "nawawi", name: "Forty Hadith of an-Nawawi", arabicName: "الأربعون النووية" },
  { id: "qudsi", name: "Forty Hadith Qudsi", arabicName: "الأربعون القدسية" },
];

const BOOK_IDS = new Set(HADITH_BOOKS.map((b) => b.id));
const LANGS = { en: "eng", fr: "fra" };

const cache = new Map();

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw Object.assign(new Error(`Hadith source responded with ${res.status}`), {
      status: 502,
      code: "HADITH_SOURCE_ERROR",
    });
  }
  return res.json();
}

async function loadBook(bookId, lang) {
  const key = `${bookId}:${lang}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const [arabic, translated] = await Promise.all([
    getJson(`${CDN}/ara-${bookId}.min.json`),
    getJson(`${CDN}/${LANGS[lang]}-${bookId}.min.json`),
  ]);

  const arabicByNumber = new Map();
  for (const h of arabic.hadiths || []) arabicByNumber.set(h.hadithnumber, h);

  const items = (translated.hadiths || []).map((h) => {
    const ar = arabicByNumber.get(h.hadithnumber);
    return {
      number: h.hadithnumber,
      arabicNumber: h.arabicnumber,
      text: h.text,
      arabic: ar?.text || "",
      grades: h.grades || [],
      book: h.reference?.book ?? null,
      reference: h.reference?.hadith ?? h.hadithnumber,
    };
  });

  const sections = Object.entries(translated.metadata?.sections || {})
    .filter(([, name]) => name)
    .map(([number, name]) => ({ number: Number(number), name }));

  const record = {
    book: HADITH_BOOKS.find((b) => b.id === bookId),
    sections,
    items,
  };

  if (cache.size >= 2) cache.delete(cache.keys().next().value);
  cache.set(key, record);
  return record;
}

export async function fetchHadithPage({ book, lang = "en", section, query, page = 1, perPage = 20 }) {
  const bookId = BOOK_IDS.has(book) ? book : "bukhari";
  const language = LANGS[lang] ? lang : "en";
  const data = await loadBook(bookId, language);

  let items = data.items;
  if (section) {
    const sectionNumber = Number(section);
    items = items.filter((h) => h.book === sectionNumber);
  }
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    items = items.filter(
      (h) => h.text?.toLowerCase().includes(q) || h.arabic?.includes(query.trim())
    );
  }

  const total = items.length;
  const safePerPage = Math.min(Math.max(perPage, 1), 50);
  const safePage = Math.max(page, 1);
  const start = (safePage - 1) * safePerPage;

  return {
    book: data.book,
    sections: data.sections,
    total,
    page: safePage,
    perPage: safePerPage,
    items: items.slice(start, start + safePerPage),
  };
}

export async function fetchHadithByNumber(book, number, lang = "en") {
  const bookId = BOOK_IDS.has(book) ? book : "bukhari";
  const data = await loadBook(bookId, LANGS[lang] ? lang : "en");
  const item = data.items.find((h) => h.number === Number(number));
  if (!item) return null;
  const sectionName = data.sections.find((s) => s.number === item.book)?.name || null;
  return { ...item, sectionName, bookName: data.book?.name, bookArabicName: data.book?.arabicName };
}