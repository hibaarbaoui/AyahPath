// The Worker's entry (set as `main` in wrangler.jsonc): TanStack Start's default handler.
import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

export default { fetch: createStartHandler(defaultStreamHandler) };
