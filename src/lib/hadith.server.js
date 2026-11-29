// Hadith data layer.
//
// UmmahAPI (https://ummahapi.com/api/docs) is the primary source for a single hadith (English text
// plus Arabic). The fawazahmed0 dataset (hadith.legacy.server.js) stays in use for what UmmahAPI's
// documented endpoints do not offer:
//   - French text
//   - chapter lists and the chapter filter on the browse page
//   - the browse/search listing with exact totals
//   - gradings and chapter names, when UmmahAPI does not return them
// If UmmahAPI is unreachable or returns an unexpected shape, the single-hadith lookup falls back to
// the same dataset, so the page behaves as before.

import { ummahGet, pick, textOf, stripHtml, hasArabic } from "@/lib/ummah.server";
import * as legacy from "@/lib/hadith.legacy.server";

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

// Browse / search / chapter filter / French: unchanged (needs chapters and totals).
export const fetchHadithPage = (args) => legacy.fetchHadithPage(args);

function normalizeGrades(raw) {
  if (!raw) return [];
  const rows = Array.isArray(raw) ? raw : [raw];
  return rows
    .map((g) => {
      if (typeof g === "string") return { name: "", grade: g };
      if (!g || typeof g !== "object") return null;
      const grade = textOf(pick(g, ["grade", "value", "text", "ruling"]));
      const name = textOf(pick(g, ["name", "grader", "scholar", "source"]));
      return grade ? { name, grade } : null;
    })
    .filter(Boolean);
}

async function ummahHadith(bookId, number) {
  const data = await ummahGet(`/hadith/${bookId}/${number}`);
  const h = [data?.hadith, data].find((x) => x && typeof x === "object" && !Array.isArray(x));
  if (!h) return null;

  const text = stripHtml(textOf(pick(h, ["english", "text", "translation", "text_en", "body", "content"])));
  if (!text) return null; // no English text: let the dataset answer

  const arabicRaw = textOf(pick(h, ["arabic", "text_ar", "arabic_text"]));
  const book = HADITH_BOOKS.find((b) => b.id === bookId);
  const sectionRaw = pick(h, ["chapter", "section", "chapter_title", "chapter_name"]);
  const referenceRaw = pick(h, ["reference", "hadith_reference"]);

  return {
    number: Number(number), // the number that was asked for, not an internal id
    arabicNumber: null,
    text,
    arabic: hasArabic(arabicRaw) ? arabicRaw : "",
    grades: normalizeGrades(pick(h, ["grades", "grade"])),
    book: null,
    reference: typeof referenceRaw === "string" || typeof referenceRaw === "number" ? referenceRaw : Number(number),
    sectionName: typeof sectionRaw === "string" ? sectionRaw : null,
    bookName: book?.name,
    bookArabicName: book?.arabicName,
    source: "ummahapi",
  };
}

export async function fetchHadithByNumber(book, number, lang = "en") {
  const bookId = BOOK_IDS.has(book) ? book : "bukhari";

  if (lang === "en") {
    try {
      const found = await ummahHadith(bookId, number);
      if (found) return found;
    } catch (err) {
      console.warn(`[hadith] UmmahAPI ${bookId}:${number} failed, using the hadith dataset: ${err?.message || err}`);
    }
  }
  return legacy.fetchHadithByNumber(bookId, number, lang);
}
