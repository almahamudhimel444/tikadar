# ঠিকাদার · Tikadar (tikadar.com)

Public service website where people in Bangladesh find local contractors, mistri, material sellers
and home-service technicians, compare prices and book. Bangla first (`/`), English at `/en/`.
Launch focus: Rajshahi, 5 categories (contractor, building materials, AC service, electrician, plumbing).

- Master plan: [`docs/Thikadar-Master-Plan.md`](./docs/Thikadar-Master-Plan.md)
- Progress: [`docs/PROGRESS.md`](./docs/PROGRESS.md) · Decisions: [`docs/DECISIONS.md`](./docs/DECISIONS.md)
- API: Hono (`apps/api`, `/api/v1`), SQLite via Node built-in `node:sqlite` (D1-compatible SQL)
- Web: Next.js 16 App Router (`apps/web`), server-rendered, minimal client JS
- Money: integer paisa. Time: stored UTC, shown in Asia/Dhaka.

## Run locally

```bash
npm install
npm run seed     # rebuilds demo DB (apps/api/data/tikadar.db), all rows flagged is_demo = 1
npm run dev      # API on http://127.0.0.1:4000, Web on http://127.0.0.1:3100
```

Open http://127.0.0.1:3100 (Bangla) or http://127.0.0.1:3100/en (English).

## What works now

- Home with location + search, 5 launch category cards, featured providers, today's material prices.
- Search (Bangla and English words, prefix match on words) by service, material, brand or area.
- Category pages per district (`/rajshahi/ac-service`) with real providers; thin pages are `noindex`.
- Provider profile: services with price validity, material prices, delivery zones, reviews and replies,
  verified badge, call / WhatsApp / book, sticky mobile bar.
- Material prices with **read-time expiry**: expired price never shows a number, it shows
  "দাম জানতে কল করুন". Last-updated time on every price. Price history is append-only (DB triggers).
- Price comparison (`/compare`, `/[district]/prices/[material]`) with delivered total per area;
  sellers without a delivery charge are not ranked as a total.
- Real booking form (`/book/[slug]`) with server validation (fields, phone, date, provider ↔ category),
  visit charge snapshot, booking number `TK-XXXXXX`, event + audit log. Bookings cannot be deleted.
- Complaint form (`/complain`) with `CMP-XXXXXX` reference.
- SEO: unique titles, canonical, bn/en `hreflang`, sitemap, robots, JSON-LD-ready metadata, noindex on thin pages.
- Demo data is labelled "ডেমো তথ্য" on profiles.

## Not built yet

- OTP login, customer/provider/admin panels, estimates and bills, guarantees, quotations, orders,
  rentals, projects, payments/ledger, notifications, photo uploads, admin moderation.
- Cloudflare deploy (Workers, D1, R2, Queues) — code uses D1-compatible SQL, deploy needs credentials.
- See `docs/PROGRESS.md` for the phase map.

## Environment

Copy `.env.example` to `.env` if you need to change defaults. Never commit real secrets.
`NEXT_PUBLIC_SITE_URL` sets canonical/sitemap URLs (use `https://tikadar.com` on deploy).
