# AyahPath multilingual localization update

## Scope

This update extends the English/French/Arabic interface localization across the application routes and shared components. Arabic mode uses RTL document direction and the existing Arabic font styling.

The localization pass covers:
- Public pages and shared legal-page content (About, Privacy, Terms)
- Authentication and account flows
- Quran library, reader, listen/repeat, memorization, revision and understand pages
- Adhkar categories and detail pages
- Hadith library and detail pages
- Dashboard, bookmarks, journey, profile, settings and reminders
- Admin dashboard, user management and content management
- Data-driven labels, empty states, error/success toasts, placeholders and accessibility labels identified in the source audit

The source-text lookup now includes translations for the interface strings used through `Trans` and `translateUI`, including strings that previously fell back to English. Page headers and legal/about data-driven copy are localized at render time so they respond to language changes.

## Content intentionally not translated

Quran Arabic verses, source-provided Hadith text, recitation/transliteration, proper names, email addresses, and external source content are preserved as supplied. A user-selected Quran translation remains the user's selected translation; the interface language does not silently replace it.

## Validation performed

- TypeScript's JSX transpiler parsed all 148 JavaScript/JSX source files with zero syntax diagnostics.
- Audited 502 strings referenced through `Trans` and `translateUI`; all have a matching localization entry after whitespace/entity normalization.
- English, French and Arabic base dictionaries each contain 152 keys.
- `npm ci --ignore-scripts --no-audit --no-fund` did not complete within the available execution window, so a production build, ESLint run, automated tests and browser-based visual checks could not be completed here.

## Before deployment

From the project directory run:

```bash
npm ci
npm run build
npm run lint
npm test
```

Then manually verify language switching and RTL on desktop and mobile, including auth, dialogs, menus, Quran reader, Hadith, Adhkar and admin screens. Dynamic content returned by third-party APIs may retain the language supplied by those APIs.
