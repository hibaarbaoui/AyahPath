// Live smoke test for the UmmahAPI integration. Run from the project root:
//
//   npm run check:ummah
//
// It calls the real UmmahAPI through the same modules the app uses and reports, for every feature,
// whether the data came from UmmahAPI ("ummahapi") or from the Al-Quran Cloud / hadith dataset
// fallback. A fallback line means UmmahAPI answered with a shape the adapter did not recognise:
// the app still works, but that feature is not using UmmahAPI yet. The reason is printed above it
// as "[quran] UmmahAPI ... failed".
import { register } from "node:module";

register("./alias-loader.mjs", import.meta.url);

const Q = await import("../src/lib/quran.server.js");
const H = await import("../src/lib/hadith.server.js");

let problems = 0;
const line = (ok, label, detail = "") => {
  if (!ok) problems++;
  console.log(`${ok ? "OK      " : "FALLBACK"}  ${label}${detail ? "  " + detail : ""}`);
};
const arabic = (s) => /[\u0600-\u06FF]/.test(s || "");

const list = await Q.fetchSurahList();
console.log(`Surahs loaded: ${list.length} (${list[0].englishName} / ${list[0].name})`);

const surah = await Q.fetchSurah(112, "en.sahih", "ar.alafasy");
line(surah.source === "ummahapi", "Surah 112 text + translation", `source=${surah.source}`);
line(!!surah.ayahs[0].audio, "Per-ayah audio (Alafasy)", surah.ayahs[0].audio || "none: the app will use the CDN builder");
line(!!surah.surahAudio, "Full-surah audio (Alafasy)", surah.surahAudio || "none: the app will use the CDN builder");
console.log(`        1:  ${surah.ayahs[0].text}\n            ${surah.ayahs[0].translation}`);

for (const reciter of ["ar.husary", "ar.minshawi", "ar.abdulbasitmurattal"]) {
  const r = await Q.fetchSurah(1, "en.sahih", reciter);
  line(!!r.ayahs[0].audio, `Audio for ${reciter}`, r.ayahs[0].audio || "not found in UmmahAPI: CDN builder used");
}

const study = await Q.fetchAyahStudy(2, 255, "en.yusufali");
line(study.source === "ummahapi", "Ayah 2:255 study view", `source=${study.source}, global number=${study.ayah.number} (expected 262)`);
line(!!study.tafsir && arabic(study.tafsir.text), "Tafsir al-Muyassar", study.tafsir ? `${study.tafsir.text.slice(0, 50)}...` : "none");

const random = await Q.fetchRandomAyah("en.pickthall");
line(!!random.text && !!random.translation, "Random ayah", `${random.surah.englishName} ${random.numberInSurah}`);

const hadith = await H.fetchHadithByNumber("bukhari", 1, "en");
line(hadith?.source === "ummahapi", "Hadith Bukhari 1 (detail)", `source=${hadith?.source || "dataset"}`);
if (hadith) {
  console.log(`        grades: ${hadith.grades.length ? JSON.stringify(hadith.grades) : "none from UmmahAPI"}   chapter: ${hadith.sectionName || "none from UmmahAPI"}`);
}

console.log(problems ? `\n${problems} feature(s) are on a fallback source. Send me the "[quran]/[hadith] UmmahAPI ... failed" lines above.` : "\nEvery feature is served by UmmahAPI.");
process.exit(0);
