import { register } from "node:module";
register("./alias-loader.mjs", import.meta.url);

const surahs = [1,112,114].map((n) => ({ number:n, name:"س"+n, englishName:"S"+n, englishNameTranslation:"t", numberOfAyahs: n===112?4:7, revelationType:"Meccan" }));
const ed = (id) => ({ identifier:id, englishName:id });
const mkAyahs = (n, k, pre) => Array.from({length:k},(_,i)=>({ number:1000+i, numberInSurah:i+1, text:pre+" "+(i+1), juz:30, page:604 }));
const alq = (url) => {
  const u = new URL(url); const p = u.pathname.replace("/v1","");
  if (p === "/surah") return { code:200, data: surahs };
  let m = p.match(/^\/surah\/(\d+)\/editions\/(.+)$/);
  if (m) { const n=+m[1]; const s=surahs.find(x=>x.number===n)||surahs[0];
    return { code:200, data:[ {...s, edition:ed("quran-uthmani"), ayahs:mkAyahs(n,s.numberOfAyahs,"AR")}, {...s, edition:ed(m[2].split(",")[1]), ayahs:mkAyahs(n,s.numberOfAyahs,"EN")} ] }; }
  m = p.match(/^\/ayah\/(.+)\/editions\/(.+)$/);
  if (m) { const base={ number:262, numberInSurah:255, surah:{number:2,name:"البقرة",englishName:"Al-Baqara",englishNameTranslation:"t",numberOfAyahs:286,revelationType:"Medinan"} };
    return { code:200, data:[ {...base, text:"AR text", edition:ed("quran-uthmani")}, {...base, text:"EN text", edition:ed(m[2].split(",")[1])} ] }; }
  m = p.match(/^\/ayah\/(.+)\/ar\.muyassar$/); if (m) return { code:200, data:{ text:"تفسير" } };
  return { code:404, status:"not found" };
};
let mode = "down";
const calls = { ummah:0, alq:0 };
globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (url.includes("ummahapi.com")) {
    calls.ummah++;
    if (mode === "down") throw new TypeError("fetch failed");
    if (mode === "500") return new Response("boom", { status:500 });
    if (mode === "badjson") return new Response("<html>not json</html>", { status:200 });
    if (mode === "shape") return new Response(JSON.stringify({ hello:"world", items:[1,2,3] }), { status:200 });
    if (mode === "timeout") return new Promise((_, rej) => init?.signal?.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name:"AbortError" }))));
  }
  if (url.includes("api.alquran.cloud")) {
    calls.alq++;
    if (mode === "bothdown") throw new TypeError("fetch failed");
    const body = alq(url); return new Response(JSON.stringify(body), { status:200 });
  }
  if (mode === "bothdown") throw new TypeError("fetch failed");
  return new Response("{}", { status:200 });
};
console.warn = () => {};  // keep the output readable (the app logs a warning on every fallback)
const Q = await import("../src/lib/quran.server.js");
let fail = 0;
const check = (ok, label, extra="") => { if (!ok) fail++; console.log(`${ok?"PASS":"FAIL"}  ${label}${extra?"  — "+extra:""}`); };

for (const m of ["down","500","badjson","shape"]) {
  mode = m; calls.ummah = 0; calls.alq = 0;
  try {
    const s = await Q.fetchSurah(112, "en.sahih", "ar.alafasy");
    check(s.source === "alquran.cloud" && s.ayahs.length === 4 && s.ayahs[0].text.startsWith("AR"), `UmmahAPI ${m}: surah served by fallback`, `source=${s.source}, ayahs=${s.ayahs.length}`);
    check(typeof s.ayahs[0].audio === "string" || s.ayahs[0].audio == null, `UmmahAPI ${m}: audio field is safe`);
    const st = await Q.fetchAyahStudy(2, 255, "en.yusufali");
    check(!!st.ayah?.text && st.source === "alquran.cloud", `UmmahAPI ${m}: ayah study served by fallback`, `tafsir=${st.tafsir ? "yes" : "no"}`);
    const r = await Q.fetchRandomAyah("en.pickthall");
    check(!!r.text, `UmmahAPI ${m}: random ayah works`);
  } catch (e) { check(false, `UmmahAPI ${m}: threw`, e.message); }
}
mode = "timeout"; { const t = Date.now();
  try { const s = await Q.fetchSurah(114, "en.sahih", "ar.alafasy"); check(s.source === "alquran.cloud" && Date.now() - t > 1000, "UmmahAPI timeout: waits, then falls back", `after ${((Date.now()-t)/1000).toFixed(1)}s`); }
  catch (e) { check(false, "UmmahAPI timeout: threw", e.message); } }
mode = "bothdown";
try { await Q.fetchSurah(112, "en.sahih", "ar.alafasy"); check(false, "both sources down: should error"); }
catch (e) { check(/QURAN|UMMAH|Quran|Ummah|unreachable|fetch/i.test(e.message + (e.code||"")), "both sources down: clean error (no fake data)", `${e.code || ""} ${e.message}`.trim()); }
console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
