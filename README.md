# AyahPath

TanStack Start + React 19 on Cloudflare Workers, with Supabase for the database and authentication.


For the cleanup status and remaining configuration/testing requirements, see `FINAL-AUDIT.md`.

## 1. Supabase project
1. Create a free project at https://supabase.com.
2. **SQL Editor -> New query**: paste all of `supabase/schema.sql` and run it. It creates the tables, the
   row-level security rules, the `profiles` table and the permissions the app needs (new Supabase projects do not
   grant table access automatically, which otherwise shows up as "permission denied for table ...").
3. *(Recommended)* run `supabase/seed_adhkar.sql` the same way: it fills **Adhkar & Duas** with 137 adhkar.
   Review the texts against a trusted source before you show them to users (see Credits).
4. **Project Settings -> API**: copy the *Project URL*, the *anon / publishable* key and the
   *service_role / secret* key.

## 2. Authentication settings (Supabase Dashboard -> Authentication)
- **Providers -> Email**: enabled, "Confirm email" ON.
- **Email OTP length**: the sign-up screen expects **6** digits (Sign In / Providers -> Email -> Email OTP Length).
- **Email Templates -> Confirm signup**: the app asks for a code, so put `{{ .Token }}` in the template
  (for example: `Your AyahPath verification code is {{ .Token }}`). Editing templates needs custom SMTP
  (Authentication -> SMTP Settings); Gmail with an app password works for testing.
- **URL Configuration**: Site URL = your production URL; add to *Redirect URLs*:
  `http://localhost:5173/**` (or the port Vite prints) and `https://YOUR-DOMAIN/**`.
- **Multi-factor (TOTP)**: Authentication -> Sign In / Providers -> Multi-Factor: make sure *TOTP* is enabled.

## 3. Environment
```bash
cp .env.example .env              # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
cp .dev.vars.example .dev.vars    # SUPABASE_SERVICE_ROLE_KEY (server only)
npm install
npm run dev
```
On Windows use `copy` instead of `cp`.

## 4. First administrator
Register in the app, then run in the SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## 5. Deploy to Cloudflare
```bash
npx wrangler login
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npm run build && npx wrangler deploy
```
Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build variables (in `.env` before building, or in the
Cloudflare dashboard if you use Git-connected builds). This build targets Cloudflare Workers; deploying to
Render or Vercel would need a Node build target instead.

## Islamic data sources

UmmahAPI (https://ummahapi.com/api/docs) is the primary source. The code is in `src/lib/quran.server.js`,
`src/lib/hadith.server.js` and the HTTP client `src/lib/ummah.server.js`.

| Data | Source |
|---|---|
| Surah text, Sahih International / Pickthall / Yusuf Ali translations | UmmahAPI (`/quran/surah/{n}`, response shape confirmed) |
| Recitation audio: Alafasy (surah and ayah), Abdul Basit Murattal (surah) | UmmahAPI (taken from the audio list inside the surah response) |
| Husary and Minshawi audio, French Hamidullah translation | Islamic Network CDN / Al-Quran Cloud (not offered by UmmahAPI) |
| Surah list, single ayah, Tafsir Muyassar, single hadith | UmmahAPI when it answers in the expected shape, otherwise the fallbacks below |

The earlier providers stay as automatic fallbacks, in `src/lib/quran.legacy.server.js` (Al-Quran Cloud) and
`src/lib/hadith.legacy.server.js` (fawazahmed0): they are used when UmmahAPI is unreachable, answers with an
error, or returns an unexpected shape. So the site keeps working, but **a feature can silently use the fallback**.
To see which source serves each feature against the live API:

```bash
npm run check:ummah
```

Optional: add `UMMAH_API_KEY` (free key) to lift the rate limit. See `.dev.vars.example`.

## Tests
```bash
npm test          # fallback behaviour + the real UmmahAPI response shape (no network needed)
npm run lint
```
`scripts/fixtures/ummah-surah-112.json` is a real UmmahAPI response saved for the tests.

## Notes
- Two-factor authentication uses authenticator apps (TOTP). Text-message codes are not included.
- Set `VITE_MFA_POLICY=required` to make every user enrol.
- The service-role key bypasses row-level security: keep it on the server only.
- `vite` is pinned to 8.3.8 on purpose: newer releases bring a brand-new `rolldown` binary, and Windows
  "Application Control" (Smart App Control) can block files it has not seen yet (`Cannot find native binding`).
  Keep `package-lock.json`, and raise the pin only after the new version runs on your machine.
- Windows: if PowerShell blocks `npx`, run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`;
  if `npm run dev` fails with `spawn UNKNOWN`, install the Microsoft Visual C++ Redistributable (x64).

## Credits
The adhkar in `supabase/seed_adhkar.sql` come from two MIT-licensed open datasets:
- Morning and Evening Adhkar Database, (c) Seen Arabic: https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB
- Islamic Pro - Azkar API (a Hisn al-Muslim dataset): https://github.com/YousefAsalya/Islamic-Pro-azkar-API

Quran, translations, tafsir, audio and hadith data are served by UmmahAPI (https://ummahapi.com) with
Al-Quran Cloud and fawazahmed0's hadith-api as fallbacks.
