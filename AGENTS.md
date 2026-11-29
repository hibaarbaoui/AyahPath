# AGENTS.md

AyahPath: a TanStack Start (React 19, plain JavaScript) app on Cloudflare Workers, backed by Supabase
(Postgres + Auth). See `README.md` for setup.

- Data access: `appClient.entities.<Name>` from `@/api/ayahpathClient` (kept for compatibility; implemented in
  `src/lib/entities.js` on Supabase). Table names are the snake_case of the entity name.
- Auth: `appClient.auth` (Supabase Auth). Sign-in, MFA (TOTP) and password flows live in `src/lib/authMfa*.js`.
- Server functions: `src/lib/server-fns.js`; protect them with `requireUser` from `@/lib/auth-middleware`.
- Database schema and row-level security: `supabase/schema.sql`.
- Quran and hadith data: `src/lib/quran.server.js` / `hadith.server.js` call UmmahAPI first (`ummah.server.js`) and
  fall back to the `*.legacy.server.js` modules. Run `npm test` after touching them.
