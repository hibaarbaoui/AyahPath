# AyahPath – cleanup and functionality audit

## Changes applied

- Removed the Google sign-in button and separator from both registration and login.
- Removed the Google OAuth client flow and Google provider option from the MFA settings screen.
- Kept email/password registration, email verification, password reset and TOTP authenticator support.
- Renamed the old compatibility client module to `src/api/ayahpathClient.js` and updated imports throughout the app. It continues to use Supabase underneath.
- Removed old platform branding/references from project source, documentation and configuration. The only remaining Google references are Google Fonts and the example authenticator app name; neither is Google sign-in.
- Updated the MFA settings screen so users can still manage their authenticator method after Google login was removed.

## Items that still require configuration or testing

### 1. Supabase setup – required before registration/login can work

- Add the real `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env`.
- Run `supabase/schema.sql` in the Supabase SQL Editor. Without the schema, profile and learning-data operations will fail.
- Enable Email provider and email confirmation in Supabase Authentication.
- Set the email OTP length to 6 and use `{{ .Token }}` in the confirmation email template. Configure SMTP if Supabase's default email delivery limits are insufficient.
- Add the local and production URLs to Supabase Authentication URL Configuration.

### 2. Administrator access – manual first-time step

New accounts are created with the `user` role. To promote the first administrator, run the SQL statement in README.md after registering. The admin dashboard and content/user management are not usable as an administrator until this is done.

### 3. MFA limitations

- The implemented second factor is an authenticator app (TOTP).
- SMS/phone verification is intentionally unsupported by the Supabase adapter; the helper methods return an explicit unsupported-method error. Do not advertise SMS as an available security option.
- MFA is optional unless `VITE_MFA_POLICY=required` is configured.

### 4. Islamic content APIs – live verification still needed

- Quran and Hadith data use UmmahAPI with legacy fallbacks.
- A fallback response means the page may still show content, but the requested feature did not receive its data from UmmahAPI.
- `npm run check:ummah` must be run with internet access to confirm the live API response shapes and identify which features fall back. The offline fixtures do not prove live API availability.
- An UmmahAPI key is optional; without one, rate limits may apply.

### 5. Features not present in this project snapshot

The current route tree does not contain dedicated Mutashabihat, Fatwa/AI chatbot, prayer-times or Qibla pages. These should be treated as not implemented in this ZIP, not as features that are merely waiting for configuration.

### 6. Build/test verification limitation

The built-in test suite (`npm test`) passed: Quran fallback, Hadith fallback and saved UmmahAPI response-shape tests all passed. All 147 source JS/JSX/TS/TSX files also passed a TypeScript JSX syntax parse. A dependency installation was attempted, but the package registry was unreachable and the offline npm cache did not contain all required packages. Therefore a production Vite build, ESLint run and browser test could not be completed in this environment. Run the following on a machine with npm registry access:

```bash
npm ci
npm run build
npm run lint
npm test
npm run check:ummah
```

Then manually test registration + email OTP, login, password reset, TOTP enrollment/verification, Arabic RTL, French UI, Quran audio, Hadith, Adhkar, bookmarks, memorization, revision and admin permissions.


## Follow-up fix: landing-page language selector (2026-11-29)

- Fixed `src/lib/i18n.jsx` `LanguageProvider`.
- Root cause: the language-change effect re-read the previous `localStorage` value and could overwrite the newly selected language.
- The provider now initializes its state from the saved preference once, persists a new selection immediately, and applies `lang`/`dir` to the document whenever the selection changes.
- This updates all landing-page components using `useLang()` (navbar, hero, feature sections, CTA and footer) and preserves the selection across refreshes.
- Arabic sets the document direction to RTL; French and English set it to LTR.
- A production build was not run because dependencies are not installed in this extracted project (`node_modules` is absent). Run `npm install` and `npm run build` locally to complete that check.
