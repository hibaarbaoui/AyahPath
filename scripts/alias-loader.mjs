// Lets plain Node run the server modules outside the Vite/Cloudflare build:
//   "@/lib/x"            -> src/lib/x.js
//   "cloudflare:workers" -> an empty env (UMMAH_API_KEY is then read from process.env)
import { pathToFileURL } from "node:url";
import path from "node:path";

const lib = path.resolve(import.meta.dirname, "../src/lib");

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/lib/")) {
    const name = specifier.slice("@/lib/".length);
    return next(pathToFileURL(path.join(lib, name.endsWith(".js") ? name : `${name}.js`)).href, context);
  }
  if (specifier === "cloudflare:workers") {
    return { url: "data:text/javascript,export const env = {};", shortCircuit: true };
  }
  return next(specifier, context);
}
