// When UmmahAPI is down, answers with an error, or returns an unexpected shape, a single-hadith lookup must
// still be served by the fawazahmed0 CDN (the legacy source), and must fail cleanly when both are down.
import { register } from "node:module";
register("./alias-loader.mjs", import.meta.url);

const hadith = (n, pre) => ({ hadithnumber: n, arabicnumber: n, text: `${pre} ${n}`, grades: [], reference: { book: 1, hadith: n } });
let mode = "down";
globalThis.fetch = async (input) => {
  const url = String(input);
  if (url.includes("ummahapi.com")) {
    if (mode === "down" || mode === "bothdown") throw new TypeError("fetch failed");
    if (mode === "500") return new Response("boom", { status: 500 });
    if (mode === "badjson") return new Response("<html>no</html>", { status: 200 });
    return new Response(JSON.stringify({ hello: "world" }), { status: 200 });
  }
  if (url.includes("cdn.jsdelivr.net")) {
    if (mode === "bothdown") throw new TypeError("fetch failed");
    const pre = url.includes("/ara-") ? "ARABIC" : "ENGLISH";
    return new Response(JSON.stringify({ hadiths: [hadith(1, pre), hadith(2, pre)], metadata: { sections: { 1: "Revelation" } } }), { status: 200 });
  }
  return new Response("{}", { status: 404 });
};
console.warn = () => {};
const H = await import("../src/lib/hadith.server.js");

let fail = 0;
const check = (ok, label, got = "") => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : "  — got: " + got}`); };

for (const m of ["down", "500", "badjson", "shape"]) {
  mode = m;
  try {
    const r = await H.fetchHadithByNumber("bukhari", 1, "en");
    const h = r.hadith || r;
    check(String(h.text).includes("ENGLISH 1") && String(h.arabic).includes("ARABIC 1"), `UmmahAPI ${m}: hadith served by the fallback`, JSON.stringify(h).slice(0, 120));
  } catch (e) { check(false, `UmmahAPI ${m}: threw`, e.message); }
}
mode = "bothdown";
try { await H.fetchHadithByNumber("muslim", 1, "en"); check(false, "both sources down (book not cached): should error"); }
catch (e) { check(true, "both sources down: clean error, no invented text", e.message); }
console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
process.exit(fail ? 1 : 0);
