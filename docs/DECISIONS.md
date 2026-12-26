# Decisions — Tikadar (tikadar.com)

| # | Decision | Why |
|---|---|---|
| 1 | Next.js 16 + Hono + `node:sqlite` instead of pnpm workspaces + Drizzle + Zod + Cloudflare tooling for now | Matches the existing AutoNovaQ project setup on this machine, runs locally with zero cloud credentials, and the SQL stays D1-compatible. Drizzle/Zod can be added when writes and admin modules grow. |
| 2 | Brand name and domain live in `apps/web/lib/i18n.js` (`brand`, `brandSub`, `SITE_URL`) and the `settings` table | Owner asked for the name `tikadar.com`. The master plan text says `thikadar.com.bd`; the owner's name wins. Change in one place to rename. |
| 3 | One catch-all route `app/[...slug]/page.js` with `lib/router.js` instead of middleware rewrites for `/en` | Avoids middleware/proxy version risk in Next 16, keeps Bangla at `/` and English at `/en` with one code path, and keeps full server rendering. |
| 4 | No `/en` prefix on API; API returns codes and raw `name_bn`/`name_en`; web chooses language | Mobile apps reuse the same API. User-written content (provider names, reviews) is never translated. |
| 5 | Search uses a precomputed `search_text` column and `instr(search_text, ' ' || term)` word-prefix matching | SQLite `lower()` is ASCII-only and `LIKE` is limited on D1; token-prefix `instr` works for Bangla and English, avoids false hits like "AC" matching "contractor". FTS5 remains the plan for larger data. |
| 6 | Price expiry is checked at read time; expired rows return `display_price_paisa: null` | Master plan §7.2. An old price is never shown as current. |
| 7 | Delivered total is only computed when the seller has a delivery zone for the chosen area | Unknown transport must not be ranked as a total (§7.2). |
| 8 | Seed deletes the SQLite file and rebuilds instead of `DELETE FROM` | `price_history` and `bookings` are append-only via triggers; demo data must not bypass that. Seed refuses to run with `NODE_ENV=production`. |
| 9 | No CSS framework; one `globals.css` with tokens | Fewer packages, fast pages on mobile data. Tokens: teal `#0b6e5d`, dark teal `#0b2b25`, amber accent, light theme default, Hind Siliguri / Noto Sans Bengali. |
| 10 | Font loaded from Google Fonts via `<link>` | Avoids build-time font download failures; falls back to local Bangla fonts. |

## Constraints still to respect (from the master plan)

- Money in integer paisa only. No floating point.
- `provider_id` always from session, never from request (when provider endpoints are added).
- Commission rates default 0; platform does not hold customer money at launch.
- No real `.env` in git; `.env.example` lists names only.
