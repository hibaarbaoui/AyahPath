// Feeds the adapter the REAL UmmahAPI response for surah 112 (scripts/fixtures) and prints what the app would show.
// Every other UmmahAPI endpoint answers 404 here, because its real shape is not known yet.
import { register } from "node:module";
import { readFileSync } from "node:fs";
register("./alias-loader.mjs", import.meta.url);
const fixture = readFileSync(new URL("./fixtures/ummah-surah-112.json", import.meta.url), "utf8");

const surahs = [1, 112, 114].map((n) => ({ number: n, name: "س" + n, englishName: "S" + n, englishNameTranslation: "t", numberOfAyahs: n === 112 ? 4 : 7, revelationType: "Meccan" }));
const seen = [];
globalThis.fetch = async (input) => {
  const url = String(input);
  if (url.includes("ummahapi.com")) {
    const path = new URL(url).pathname;
    seen.push(path);
    if (path === "/api/quran/surah/112") return new Response(fixture, { status: 200 });
    return new Response(JSON.stringify({ success: false, error: "not found" }), { status: 404 });
  }
  if (url.includes("api.alquran.cloud")) {
    const path = new URL(url).pathname;
    if (path.endsWith("/surah")) return new Response(JSON.stringify({ code: 200, data: surahs }), { status: 200 });
    // Al-Quran Cloud still supplies the French (Hamidullah) translation.
    const m = path.match(/\/surah\/(\d+)\/editions\/(.+)$/);
    if (m) {
      const meta = surahs.find((x) => x.number === Number(m[1])) || surahs[0];
      const ayahs = (pre) => Array.from({ length: meta.numberOfAyahs }, (_, i) => ({ number: 6000 + i, numberInSurah: i + 1, text: `${pre} ${i + 1}` }));
      return new Response(JSON.stringify({ code: 200, data: [{ ...meta, edition: { identifier: "quran-uthmani" }, ayahs: ayahs("AR") }, { ...meta, edition: { identifier: m[2].split(",")[1] }, ayahs: ayahs("FR") }] }), { status: 200 });
    }
  }
  return new Response("{}", { status: 404 });
};
const warnings = [];
console.warn = (m) => warnings.push(String(m));
const Q = await import("../src/lib/quran.server.js");

let fail = 0;
const check = (ok, label, got = "") => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : "  — got: " + got}`); };

const alafasy = await Q.fetchSurah(112, "en.sahih", "ar.alafasy");
check(alafasy.source === "ummahapi", "Alafasy: served by UmmahAPI", alafasy.source);
check(alafasy.ayahs.length === 4, "Alafasy: 4 ayahs", alafasy.ayahs.length);
check(alafasy.ayahs[0].text === "قُلْ هُوَ ٱللَّهُ أَحَدٌ", "Arabic text is trimmed and unchanged", JSON.stringify(alafasy.ayahs[0].text));
check(alafasy.ayahs[0].translation === 'Say, "He is Allāh, [who is] One,', "Sahih International translation", alafasy.ayahs[0].translation);
check(alafasy.ayahs[3].numberInSurah === 4, "ayah numbers are 1..4", alafasy.ayahs[3].numberInSurah);
check(alafasy.ayahs[0].audio === "https://everyayah.com/data/Alafasy_128kbps/112001.mp3", "Alafasy: per-ayah audio from UmmahAPI", alafasy.ayahs[0].audio);
check(/mishaari_raashid_al_3afaasee\/112\.mp3$/.test(alafasy.surahAudio || ""), "Alafasy: surah audio from UmmahAPI", alafasy.surahAudio);

const basit = await Q.fetchSurah(112, "en.sahih", "ar.abdulbasitmurattal");
check(/abdul_basit_murattal\/112\.mp3$/.test(basit.surahAudio || ""), "Abdul Basit: the MURATTAL surah audio (not Mujawwad)", basit.surahAudio);
check(basit.ayahs.every((a) => !a.audio), "Abdul Basit: never given Alafasy's per-ayah link", basit.ayahs[0].audio);

const husary = await Q.fetchSurah(112, "en.sahih", "ar.husary");
check(husary.surahAudio == null && husary.ayahs.every((a) => !a.audio), "Husary: not offered by UmmahAPI, so no UmmahAPI audio (CDN is used)", husary.surahAudio);

const fr = await Q.fetchSurah(112, "fr.hamidullah", "ar.alafasy").catch((e) => ({ error: e.message }));
check(!fr.error && fr.source === "ummahapi" && fr.ayahs[0].text === "قُلْ هُوَ ٱللَّهُ أَحَدٌ" && fr.ayahs[0].translation === "FR 1",
  "French (Hamidullah): Arabic from UmmahAPI, translation from Al-Quran Cloud", fr.error || JSON.stringify(fr.ayahs?.[0]));

console.log("\nUmmahAPI paths requested:", [...new Set(seen)].join("  "));
console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
