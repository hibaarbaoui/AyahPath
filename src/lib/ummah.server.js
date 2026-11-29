import { env } from "cloudflare:workers";

// Server-only client for UmmahAPI (https://ummahapi.com/api/docs).
// No key is required. An optional free key lifts the rate limit:
//   UMMAH_API_KEY  (secret: .dev.vars locally, `wrangler secret put UMMAH_API_KEY` in production)

const BASE = "https://ummahapi.com/api";
const read = (name) => env?.[name] ?? (typeof process !== "undefined" ? process.env?.[name] : undefined);

const CACHE_LIMIT = 400;
const cache = new Map();

export class UmmahError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "UmmahError";
    this.status = status;
    this.code = "UMMAH_SOURCE_ERROR";
  }
}

export async function ummahGet(path, params = {}, { ttl = 6 * 3600_000, timeout = 8000 } = {}) {
  const url = new URL(`${BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }

  const cacheKey = url.toString();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < ttl) return hit.value;

  const apiKey = read("UMMAH_API_KEY");
  if (apiKey) url.searchParams.set("apikey", apiKey);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
  } catch (err) {
    throw new UmmahError(err?.name === "AbortError" ? "UmmahAPI timed out" : "UmmahAPI is unreachable");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) throw new UmmahError(`UmmahAPI responded with ${res.status}`, res.status === 404 ? 404 : 502);

  let json;
  try {
    json = await res.json();
  } catch {
    throw new UmmahError("UmmahAPI returned invalid JSON");
  }

  // Some responses wrap the payload in { data: ... }, others return it directly.
  const isWrapped =
    json && typeof json === "object" && !Array.isArray(json) && "data" in json && json.data != null;
  const value = isWrapped ? json.data : json;

  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
  cache.set(cacheKey, { at: Date.now(), value });
  return value;
}

// ---------- Tolerant readers (the API returns plain JSON; field names are looked up in order) ----------

export function pick(obj, keys) {
  if (!obj || typeof obj !== "object") return undefined;
  for (const key of keys) {
    const value = obj[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

export function findArray(data, keys = []) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  for (const key of keys) if (Array.isArray(data[key])) return data[key];
  for (const value of Object.values(data)) {
    if (Array.isArray(value) && value.length && typeof value[0] === "object") return value;
  }
  return [];
}

export function textOf(value, depth = 0) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (depth > 2 || typeof value !== "object") return "";
  const inner = pick(value, ["text", "content", "tafsir", "commentary", "body", "translation", "english", "arabic"]);
  return inner === undefined ? "" : textOf(inner, depth + 1);
}

export function stripHtml(input) {
  return String(input || "")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const hasArabic = (s) => /[\u0600-\u06FF]/.test(String(s || ""));
