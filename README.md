# AyahPath – Your Journey with the Quran

**AyahPath** is a modern Quran learning platform designed to help Muslims read, understand, memorize and revise the Holy Quran through an accessible and interactive digital experience.

The platform brings together Quran reading, audio recitation, memorization tools, revision tracking, Hadith, Adhkar and Islamic learning resources in one place.

Our goal is to make Quran learning more accessible, organized and engaging for everyone.

---

## Features

- **Quran Reader:** Read the Holy Quran with multiple translations.
- **Audio Recitation:** Listen to Quran recitations from different renowned reciters.
- **Smart Memorization:** Organize and track your Quran memorization journey.
- **Smart Revision:** Review previously memorized verses and monitor your progress.
- **Quran Understanding:** Access available Tafsir resources to deepen your understanding.
- **Mutashabihat:** Explore similar Quranic verses to improve memorization and distinguish between them.
- **Hadith Library:** Explore Hadith resources.
- **Adhkar & Duas:** Access daily Islamic supplications and remembrance.
- **Progress Tracking:** Follow your learning activities and personal goals.
- **Multilingual Interface:** Use the platform in Arabic, English or French.
- **User Authentication:** Secure registration, login and account management.
- **Accessibility:** Designed to provide a more inclusive learning experience.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19 |
| Framework | TanStack Start |
| Styling | Tailwind CSS |
| Backend | TanStack Start server functions |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Deployment Target | Cloudflare Workers |
| Islamic Data | UmmahAPI and fallback providers |

---

## Getting Started

### 1. Requirements

Before installing AyahPath, make sure you have:

- Node.js (LTS recommended)
- npm
- A Supabase account
- Git

### 2. Clone the repository

```bash
git clone https://github.com/hibaarbaoui/AyahPath.git
cd AyahPath
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure Supabase

1. Create a project at [Supabase](https://supabase.com).
2. Open the SQL Editor.
3. Execute the contents of `supabase/schema.sql`.
4. Optionally execute `supabase/seed_adhkar.sql` to populate the Adhkar and Duas section.

From **Project Settings → API**, obtain your project URL and publishable/anon key.

### 5. Configure environment variables

On Windows PowerShell:

```powershell
copy .env.example .env
copy .dev.vars.example .dev.vars
```

Configure the following variables:

**`.env`**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

**`.dev.vars`**
- `SUPABASE_SERVICE_ROLE_KEY`

Never expose the service-role key in frontend code or commit real environment files to GitHub.

### 6. Configure authentication

In Supabase Dashboard → Authentication:

- Enable Email authentication.
- Configure email confirmation.
- Set the email OTP length to 6 digits.
- Configure the confirmation email template using `{{ .Token }}` if using email OTP verification.
- Add your local and production URLs to the allowed redirect URLs.
- Enable TOTP if you want to use authenticator-based two-factor authentication.

### 7. Run locally

```bash
npm run dev
```

Open the local URL displayed in your terminal.

---

## Islamic Data Sources and APIs

AyahPath integrates Islamic data services to provide Quranic and educational content.

### Primary API

**[UmmahAPI](https://ummahapi.com/api/docs)**

Used for:
- Quranic Surah text.
- Quran translations.
- Recitation audio.
- Tafsir resources.
- Hadith data.

### Additional providers and fallbacks

| Provider | Purpose |
|---|---|
| Al-Quran Cloud | Quran data and additional translations |
| Islamic Network CDN | Additional Quran recitations and translations |
| fawazahmed0 Hadith API | Hadith fallback data |

The application uses automatic fallback mechanisms when the primary API is unavailable or returns an unexpected response.

API implementation:
- `src/lib/ummah.server.js`
- `src/lib/quran.server.js`
- `src/lib/hadith.server.js`
- `src/lib/quran.legacy.server.js`
- `src/lib/hadith.legacy.server.js`

To inspect API integration:

```bash
npm run check:ummah
```

An optional `UMMAH_API_KEY` can be configured to increase the API rate limit.

---

## Database and Administration

AyahPath uses Supabase PostgreSQL to store application data and Supabase Auth to manage user accounts.

To configure the first administrator:

1. Register an account.
2. Open the Supabase SQL Editor.
3. Execute the following query, replacing the email:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-email@example.com';
```

---

## Deployment

The project is configured for Cloudflare Workers.

### 1. Authenticate

```bash
npx wrangler login
```

### 2. Configure server secrets

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

### 3. Configure build variables

Set:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### 4. Build and deploy

```bash
npm run build
npx wrangler deploy
```

The project currently targets Cloudflare Workers. Other hosting platforms may require a different deployment configuration.

---

## Testing and Code Quality

Run the available tests:

```bash
npm test
```

Check code quality:

```bash
npm run lint
```

Validate API integration:

```bash
npm run check:ummah
```

The repository includes saved API response fixtures to test fallback behavior and response parsing without requiring a live API connection.

---

## Security Notes

- Keep all private environment variables outside Git.
- Never expose the Supabase service-role key.
- Use Supabase Row Level Security (RLS) to protect database records.
- Configure production redirect URLs correctly.
- Review authentication and access-control settings before deployment.

---

## Credits and Acknowledgements

AyahPath uses open Islamic data resources and community-maintained projects.

**Adhkar datasets:**
- [Morning and Evening Adhkar Database – Seen Arabic](https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB)
- [Islamic Pro – Azkar API](https://github.com/YousefAsalya/Islamic-Pro-azkar-API)

**Quran and Hadith resources:**
- [UmmahAPI](https://ummahapi.com)
- [Al-Quran Cloud](https://alquran.cloud)
- [fawazahmed0 Hadith API](https://github.com/fawazahmed0/hadith-api)

Please refer to the original projects for their respective licenses and attribution requirements.

---

## Project Information

**Project:** AyahPath  
**Repository:** https://github.com/hibaarbaoui/AyahPath  
**Purpose:** Quran learning, memorization and Islamic education.

*AyahPath – Learn, Reflect, Memorize, and Grow.*
