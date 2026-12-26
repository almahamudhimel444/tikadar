# Progress — Tikadar (tikadar.com)

Updated: 26 December 2026

## Status by phase (Master Plan §14)

| Phase | Status | Notes |
|---|---|---|
| 0 Setup | Partial | Monorepo (`apps/api`, `apps/web`), local run, tokens written for a consumer service site. Staging deploy and CI not done (needs Cloudflare account + token). |
| 1 Foundation | Partial | Schema, districts/areas, categories, materials, providers, reviews, audit log, demo seed. OTP auth, roles, provider onboarding and verification workflow are **not** built. |
| 2 Public | Mostly done | Home, search (bn/en, word-prefix matching), category × district pages, provider profiles, material prices with read-time expiry, append-only price history, comparison with delivered total, call/WhatsApp, SEO (titles, canonical, hreflang, sitemap, robots, thin-page noindex). Morning price-update reminders (SMS/WhatsApp) are **not** built. |
| 3 Booking | Partial | Public booking form with validation, visit-charge snapshot, booking event and audit log; complaint form. Provider/customer panels, estimates, bills, guarantee claims, reviews-after-job are **not** built. |
| 4 Commerce | Not started | Quotations, material orders, rentals, transport, project milestones. |
| 5 Money | Not started | Payments, ledger, commission, subscriptions, featured listings, reports. |
| 6 Launch | Not started | Security review, backup restore test, production deploy. |

## Checks run (26 Dec 2026)

- `npm run build -w apps/web` → compiled successfully (Next.js 16.5.3).
- API smoke: health, prices (current, expired, delivered total), search in Bangla and English.
- Booking API: invalid input → 422 with field codes; valid booking → 201 with `TK-` ref; wrong provider/category → 422; complaint → 201.
- Web SSR smoke (27 URLs, Bangla + English): home, search, category, price pages, provider profiles,
  compare, booking, static pages, sitemap, robots, 404. All returned expected content; thin pages carry `noindex`.

## Next steps

1. Phase 1: OTP auth (SMS gateway adapter, test mode), provider onboarding + verification, roles, scoped repositories.
2. Phase 2 remainder: daily price reminder with signed expiring link (confirm/change via POST, not GET).
3. Phase 3: provider inbox (accept/reject with reason), estimate → approve → bill → guarantee claim, post-job reviews.
4. Deploy to Cloudflare (Workers + D1 + R2) when owner supplies credentials and the domain.
