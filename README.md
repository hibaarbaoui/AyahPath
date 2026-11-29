# AyahPath – Your Journey with the Quran

**Read. Understand. Memorize. Reflect.**

AyahPath is a multilingual Quran learning platform designed to make reading, understanding and memorizing the Holy Quran more accessible and organized.

The platform brings together Quran reading, audio recitation, memorization, revision, Tafsir, Hadith and daily Adhkar in one integrated environment.

With a focus on accessibility and a user-friendly experience, AyahPath aims to support learners in building a consistent relationship with the Quran.

---

## Features

### Quran Learning
- **Quran Reader:** Read all 114 Surahs of the Holy Quran.
- **Multiple Translations:** Access available Quran translations in different languages.
- **Audio Recitation:** Listen to Quran recitations from different reciters.
- **Quran Understanding:** Explore available Tafsir resources, including Tafsir Al-Muyassar.
- **Random Ayah:** Discover and reflect on Quranic verses.

### Memorization and Revision
- **Smart Memorization:** Organize your Quran memorization activities.
- **Smart Revision:** Review previously memorized verses.
- **Progress Tracking:** Monitor your learning activities and progress.
- **Bookmarks:** Save and revisit important Quranic verses.

### Islamic Resources
- **Hadith Library:** Browse and search Hadith collections, with Arabic and available translations.
- **Adhkar & Duas:** Access daily Islamic remembrances and supplications.

### Personalization and Accessibility
- **Multilingual Interface:** Switch between Arabic, English and French.
- **Arabic RTL Support:** Right-to-left layout for Arabic.
- **User Accounts:** Register, sign in and manage your account.
- **Email Verification:** Verify accounts through email codes.
- **Password Recovery:** Reset forgotten passwords.
- **Two-Factor Authentication:** Secure accounts using authenticator applications (TOTP).
- **Admin Dashboard:** Manage users and application content.

---

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React 19 |
| Full-stack Framework | TanStack Start |
| Routing | TanStack Router |
| Styling | Tailwind CSS |
| UI Components | Radix UI |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Data Fetching | TanStack Query |
| Deployment | Cloudflare Workers |
| Build Tool | Vite |

---

## Islamic Data Sources and APIs

AyahPath integrates external Islamic data providers to retrieve Quranic content, translations, recitations, Tafsir and Hadith.

### 1. Primary API: UmmahAPI

**Documentation:** https://ummahapi.com/api/docs

UmmahAPI is the primary provider for the Quran data layer and selected Hadith and Tafsir requests.

It is used for:
- Quranic Surah text.
- English Quran translations (Sahih International, Pickthall and Yusuf Ali).
- Alafasy and Abdul Basit Murattal audio where available.
- Individual Ayah requests.
- Tafsir Al-Muyassar requests.
- Individual English Hadith lookups.

### 2. Additional Providers and Fallbacks

| Provider | Purpose |
|---|---|
| Al-Quran Cloud | Quran fallback and French Hamidullah translation |
| Islamic Network CDN | Additional recitations, including Husary and Minshawi |
| fawazahmed0 Hadith API | Hadith browsing, searching, chapter filtering, French translations and fallback lookups |

### API Fallback Architecture

AyahPath uses automatic fallback mechanisms to improve content availability.

When UmmahAPI is unreachable, returns an error or provides an unexpected response, the application can use its legacy providers.

The Hadith implementation also uses the legacy dataset for browsing, search, chapter filtering and French translations, while attempting UmmahAPI for individual English Hadith lookups.

**Important:** A fallback response does not mean the requested content came from UmmahAPI.

The main API implementation files are:

- `src/lib/ummah.server.js`
- `src/lib/quran.server.js`
- `src/lib/hadith.server.js`
- `src/lib/quran.legacy.server.js`
- `src/lib/hadith.legacy.server.js`

To inspect the live API integration:

```bash
npm run check:ummah
```

An optional free UmmahAPI key can be configured to increase the rate limit. See `.dev.vars.example`.

---

## Project Architecture

The project uses TanStack Start with React 19 and server-side functionality.

Supabase provides PostgreSQL database services and authentication.

```text
AyahPath/
│
├── src/
│   ├── api/
│   ├── components/
│   │   ├── app/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── landing/
│   │   ├── onboarding/
│   │   ├── quran/
│   │   ├── revision/
│   │   ├── site/
│   │   └── ui/
│   │
│   ├── lib/
│   │   ├── AuthContext.jsx
│   │   ├── i18n.jsx
│   │   ├── supabase.js
│   │   ├── ummah.server.js
│   │   ├── quran.server.js
│   │   ├── hadith.server.js
│   │   └── revision-scheduler.js
│   │
│   ├── routes/
│   ├── router.jsx
│   ├── server.js
│   └── start.js
│
├── scripts/
├── supabase/
│   ├── schema.sql
│   └── seed_adhkar.sql
│
├── .env.example
├── .dev.vars.example
├── package.json
├── vite.config.js
├── wrangler.jsonc
└── README.md
```

---

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js (compatible with the project dependencies).
- npm.
- Git.
- A Supabase account.

### 1. Clone the Repository

```bash
git clone https://github.com/hibaarbaoui/AyahPath.git
cd AyahPath
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Supabase

1. Create a project at https://supabase.com.
2. Open the Supabase Dashboard.
3. Navigate to **SQL Editor → New Query**.
4. Copy the complete contents of `supabase/schema.sql`.
5. Execute the SQL script.

This creates the required database tables, profiles, permissions and Row Level Security policies.

### 4. Populate Adhkar and Duas

Optionally, execute:

```text
supabase/seed_adhkar.sql
```

This script populates the Adhkar and Duas section with 137 supplications.

Review the content against trusted Islamic sources before making it available to users.

### 5. Configure Environment Variables

Create the environment files from the provided examples.

**Windows PowerShell:**

```powershell
copy .env.example .env
copy .dev.vars.example .dev.vars
```

**Other operating systems:**

```bash
cp .env.example .env
cp .dev.vars.example .dev.vars
```

Configure `.env`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-OR-PUBLISHABLE-KEY
VITE_MFA_POLICY=
```

Configure `.dev.vars`:

```env
SUPABASE_SERVICE_ROLE_KEY=YOUR-SERVICE-ROLE-KEY
```

The service-role key is server-side only and must never be exposed in frontend code or committed to GitHub.

### 6. Configure Authentication

In the Supabase Dashboard, navigate to **Authentication**.

Configure the following settings:

- Enable the Email provider.
- Enable email confirmation.
- Set the email OTP length to 6 digits.
- Configure the confirmation email template using `{{ .Token }}`.
- Configure SMTP if required for your email delivery setup.
- Set your production URL as the Site URL.
- Add your local and production URLs to the allowed Redirect URLs.
- Enable TOTP under Multi-Factor Authentication.

Example redirect URLs:

```text
http://localhost:5173/**
https://YOUR-DOMAIN/**
```

Use the actual local port displayed by Vite if it differs.

### 7. Run the Application

```bash
npm run dev
```

Open the local URL displayed in your terminal.

---

## Administrator Configuration

New accounts are assigned the regular user role.

To create the first administrator:

1. Register an account through AyahPath.
2. Open the Supabase SQL Editor.
3. Execute the following query, replacing the example email with your registered email:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'you@example.com';
```

The administrator can then access the available administration features.

---

## Security

AyahPath uses Supabase authentication and Row Level Security to protect user data.

Important security considerations:

- Keep private environment variables out of GitHub.
- Never expose the Supabase service-role key in frontend code.
- Use Row Level Security to protect database records.
- Configure authentication redirect URLs correctly.
- Use TOTP authenticator applications for additional account security.

**Authentication limitations:**
- Two-factor authentication uses authenticator applications (TOTP).
- SMS-based verification is not supported.
- MFA is optional by default.
- Set `VITE_MFA_POLICY=required` to require authenticator enrollment for all users.

---

## Deployment – Cloudflare Workers

AyahPath is configured for Cloudflare Workers.

### 1. Authenticate with Cloudflare

```bash
npx wrangler login
```

### 2. Configure the Supabase Secret

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

### 3. Configure Build Variables

Set the following variables before building:

```env
VITE_SUPABASE_URL=YOUR-SUPABASE-URL
VITE_SUPABASE_ANON_KEY=YOUR-SUPABASE-KEY
```

These can be configured in `.env` or through the Cloudflare dashboard when using Git-connected builds.

### 4. Build and Deploy

```bash
npm run build
npx wrangler deploy
```

The current project configuration targets Cloudflare Workers. Other hosting providers, such as Render or Vercel, may require a different build target and deployment configuration.

---

## Testing and Code Quality

Run the available tests:

```bash
npm test
```

The test suite covers:
- Quran fallback behavior.
- Hadith fallback behavior.
- Saved UmmahAPI response-shape fixtures.

Run ESLint:

```bash
npm run lint
```

Check the live API integration:

```bash
npm run check:ummah
```

The API check requires internet access.

For a complete local verification, run:

```bash
npm ci
npm run build
npm run lint
npm test
npm run check:ummah
```

Also manually test registration, email verification, login, password recovery, TOTP, language switching, Quran reading, audio, Hadith, Adhkar, bookmarks, memorization, revision and administrator permissions.

---

## Current Development and Verification Status

The project includes automated tests for fallback behavior and saved API response fixtures.

According to the project's `FINAL-AUDIT.md`:

- The built-in test suite passed.
- The source files passed JSX/TypeScript syntax parsing.
- Live API verification remains necessary.
- Production build, ESLint and browser testing still require completion in an environment with the necessary dependencies and network access.

The application must also be connected to a configured Supabase project before authentication and database features can be fully tested.

---

## Credits and Acknowledgements

AyahPath uses open-source projects and community-maintained Islamic datasets.

### Adhkar Datasets

- [Morning and Evening Adhkar Database – Seen Arabic](https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB)
- [Islamic Pro – Azkar API](https://github.com/YousefAsalya/Islamic-Pro-azkar-API)

### Quran and Hadith Resources

- [UmmahAPI](https://ummahapi.com)
- [Al-Quran Cloud](https://alquran.cloud)
- [fawazahmed0 Hadith API](https://github.com/fawazahmed0/hadith-api)

Please consult the original projects for their licenses, usage terms and attribution requirements.

---

## Project Information

**Project Name:** AyahPath

**Repository:** https://github.com/hibaarbaoui/AyahPath

**Framework:** TanStack Start + React 19

**Database and Authentication:** Supabase

**Deployment Target:** Cloudflare Workers

**Purpose:** Quran reading, understanding, memorization and Islamic learning.

---

<p align="center">
  **AyahPath**
  
  *Read. Understand. Memorize. Reflect.*
  
  A journey of learning, one Ayah at a time.
</p>
