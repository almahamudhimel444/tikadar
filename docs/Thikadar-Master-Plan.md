# ঠিকাদার (Thikadar) — Master Build File

Version 1.0 · 26 December 2026 · Domain: `thikadar.com.bd` · Under AutoNovaQ
This is the single source of truth. It replaces the earlier prompt and plan files.

---

## 0. Agent operating rules (read first)

1. You are the developer. Plan, implement, test and deploy. Every feature must really work. No mock data presented as real, no dead buttons, no fake dashboards.
2. Work **phase by phase** (section 14). A phase is done only when its checks pass. Report what was built, what was tested and what is left, then continue.
3. Keep `docs/PROGRESS.md`, `docs/DECISIONS.md` and `README.md` updated, so a new session can continue from the repository alone.
4. If a **business or money rule** is unclear, ask. For technical choices, decide yourself and record why.
5. Never hardcode or commit secrets. No real `.env` in git. Provide `.env.example` with names only.
6. Never claim "pushed", "deployed" or "tested" without proof (commit hash, live URL response, test output).
7. Check current official docs before using Cloudflare, Next.js or gateway APIs. Limits quoted here may have changed.

---

## 1. Product

A **public service website** (not office software, not a SaaS admin product) where ordinary people in Bangladesh find local contractors, mistri, material sellers, machine rental, transport and home-service technicians, compare prices, and book or order.

**Problem:** people building 1–2 storey houses hire local contacts, do not know market rates, and get cheated.

**Promise:** (1) know the price first, (2) rating, guarantee and a place to complain, (3) everything in one place.

**Model:** marketplace (customer ↔ platform ↔ provider). Learn from the Foodpanda model only; copy no code, name, text, images or design. Jobs last days or weeks, so the core flow is **booking + scheduled time + quotation**, not instant checkout.

**Brand:** ঠিকাদার / Thikadar. Main company site: `autonovaq.com`. Keep brand name and domain in one config file.

**Launch:** Rajshahi, 5 categories (contractor, building materials, AC service, electrician, plumbing). The schema supports all of Bangladesh from day one.

---

## 2. Roles

| Role | Can do |
|---|---|
| Guest | Browse, search, compare prices, view profiles, call/WhatsApp |
| Customer | Book, order, request quotations, pay, review, complain |
| Provider owner | Manage own profile, prices, bookings, orders, quotes, earnings |
| Provider staff (optional) | Limited access to the same provider |
| Moderator | Assigned districts and modules only |
| Admin | Platform operations |
| Super Admin | Everything, including settings, roles, money rules |
| Custom role | Module × view/create/edit/delete × district scope |

One phone number can be both customer and provider.

---

## 3. Categories

**House building:** contractor; mistri (mason, rod, carpentry, paint, tiles); electrician; sanitary/plumbing; welding; day-labour supplier; material sellers (rod, cement, sand, brick, stone chips, tiles, sanitary, paint, doors/windows, grill, electric wire/switch, pipe fittings); machine rental (brick crusher, concrete mixer, vibrator, lift/hoist, shuttering/centering, generator, water pump); transport (truck, pickup, trolley); engineer/design; soil test; cost estimate.

**Home services:** AC, fridge/washing machine repair, electrician, plumbing/sanitary, paint, carpentry, house cleaning, pest control, CCTV, water filter, IPS/generator.

Admin can add, edit, hide and reorder categories without a deploy. Each category has a `flow_type`: `service_booking`, `material`, `rental`, `transport`, or `project`, plus defaults for visit charge, guarantee days and advance rule.

---

## 4. Architecture

```
Browser / future Android & iOS
        │
thikadar.com.bd ──► web Worker   (Next.js via @opennextjs/cloudflare)
thikadar.com.bd/api/v1/* ──► api Worker (Hono)
        │                         │
        └── service binding ──────┤  (SSR calls the API, never D1 directly)
                                  ├── D1        relational data, FTS5 search
                                  ├── R2 public   profile and work photos
                                  ├── R2 private  NID, licence, receipts, evidence
                                  ├── Queues      SMS / WhatsApp / push jobs
                                  ├── Cron        price reminders, cleanup, backups
                                  └── Turnstile   bot and OTP-abuse protection
```

**Rules**
- All business logic lives in the Hono API. The web app is only a client of it, so mobile apps can reuse it.
- Same origin (`/api/v1`) for cookies. Mobile apps use bearer tokens on the same endpoints.
- Use only what is needed: Drizzle ORM, Zod, Tailwind CSS, the OpenNext adapter. Justify every extra package in `DECISIONS.md`.
- Configure caching for the web Worker as the adapter docs require (R2 incremental cache and revalidation).
- Plan for **Workers Paid**: the Free plan's 10 ms CPU per request is too tight for server-rendered Next.js.
- Use the current supported Next.js 16 and adapter versions; pin exact versions.
- Three environments: local, staging, production, each with its own D1 and R2.

**Repository (pnpm monorepo)**
```
tikadar/
  apps/web/            Next.js: (public) (account) (provider) (admin)
  apps/api/            Hono: routes / services / repositories / jobs
  packages/db/         Drizzle schema, migrations, seeds
  packages/shared/     Zod schemas, types, money, date, state machines
  packages/i18n/       bn.json, en.json, formatters
  packages/ui/         design tokens and components
  docs/                PROGRESS, DECISIONS, API, RUNBOOK
```

**D1 constraints you must design around**
- 10 GB per database; queries run one at a time. Index every filter and join column, paginate everything.
- At most 100 bound parameters per query. Chunk bulk inserts and CSV imports.
- `LIKE` patterns are limited to 50 bytes (Bangla is about 3 bytes per character). Use **FTS5** for search.
- FTS5 `unicode61` can split Bangla words at vowel signs. Use `tokenize = "unicode61 categories 'L* M* N* Co'"` (or trigram), normalise text to NFC, and test with real Bangla words.
- No interactive transactions. Use `db.batch()` with **guarded statements** (`WHERE status = ? AND version = ?`). A statement that updates 0 rows does not roll back the batch, so guard every dependent statement or use a trigger with `RAISE(ABORT)`.

---

## 5. Design system

Reference: `https://autonovaq.com/` (Bangla version at `/bn/`).

**Step one:** open the live site in a real browser, read computed styles (font families, colours, type scale, radius, shadow, spacing, buttons, cards, header, footer), save screenshots, and write them to `packages/ui/tokens.css`. Do not guess the colours or font.

Then adapt for a **consumer service site**, not a SaaS landing page:
- Light theme default, dark theme optional.
- Mobile first from 360 px; touch targets at least 44 px.
- Home leads with location + search, not marketing copy.
- Sticky bottom bar on profiles: Call · WhatsApp · Book.
- Thikadar/ঠিকাদার is the brand; small "under AutoNovaQ" in the footer.
- Fast on slow mobile data: compressed WebP images, little client JavaScript.
- Real empty, loading and error states. Accessible contrast, labels and keyboard use.

---

## 6. Language

- Bangla is primary at `/`; English at `/en/`.
- In Bangla mode every visible string, digit and `৳` amount is Bangla. In English mode everything is English (money shown as `BDT`). Technical terms stay: AC, CCTV, IPS, GPS, PDF.
- No hardcoded UI strings. CI fails on a missing translation key.
- Admin-entered content (category, area, service name) has `name_bn` and `name_en`, both required.
- User-written content (names, reviews, descriptions) is shown as typed and never auto-translated. This is the one exception to "no mixed language".
- Accept Bangla and Latin digits in inputs; store Latin.
- The API returns codes; clients translate them.

---

## 7. Core flows and business rules

### 7.1 Search and price comparison
Location = district → thana → area. Search by service, material or area. Filter and sort by price, rating, distance/area coverage, verified. Guests can compare without an account.

### 7.2 Material price (the trust core)
- Each seller sets their own price, unit, brand, minimum quantity and **validity**. The platform never sets it.
- A price is current only if `valid_until > now`, **checked at read time**. Never rely on a cron job to expire it.
- Expired or missing → "দাম জানতে কল করুন". An old price is never shown as current.
- Every price shows last-updated date and time. Keep price history (append-only).
- Page cache must never outlive the earliest price expiry on that page.
- Every morning send a reminder by SMS/WhatsApp with a **signed, expiring one-tap link** that can only confirm or change that seller's prices (under 30 seconds, no login). Do not change data on a plain GET, because link previews open links.
- **Delivered total** = material + transport to the customer's area. Sellers set delivery charge per area/zone. If transport is unknown, say so and do not rank that price as a total.
- Price not honoured → customer complaint → admin upholds → recorded strike that lowers ranking; repeated strikes remove the listing. The displayed customer star average is never edited.

### 7.3 Quotation (big orders)
Customer posts items, quantity, location and date → system invites 3–5 eligible providers → each sends price, transport, delivery time and validity → customer compares and accepts one. Providers never see each other's quotes. The accepted quote is frozen as a written record (PDF download).

States: `open → quoted → accepted | expired | cancelled`. If fewer than 3 providers exist, say how many were invited.

### 7.4 Service booking
- Booking: date/time slot, address, description, photos.
- Fixed **visit charge**, deducted from the final bill if the customer takes the work.
- Technician keeps a per-job price list.
- Big work: inspect → **estimate** → customer approves → work starts. An approved price cannot be raised. Extra work needs a new, separately approved add-on.
- Bill has separate **labour** and **parts** lines; parts bought by the technician need a receipt photo.
- **Guarantee** per service (e.g. 30 days AC). A guarantee claim creates a linked free revisit.

States: `requested → accepted | rejected(reason) → scheduled → visited → estimated → approved → in_progress → completed → closed`, plus `cancelled`, `no_show`, `disputed`.

### 7.5 Material order and transport
Quantity, address, date, transport choice (seller, platform-arranged truck/pickup, or customer pickup). Delivery charge shown **before** confirmation.

States: `placed → confirmed → loaded → on_the_way → delivered → received` (customer confirms), plus `rejected`, `cancelled`, `disputed`.

### 7.6 Machine rental
Start/end, rate (hour/day), deposit, delivery and pickup, operator included or not. Block double booking of the same machine unit.

### 7.7 Construction project
Contract summary + milestones (advance, stages, completion), each with amount, due condition, customer approval and recorded payment. Changes are new versions approved by both sides.

### 7.8 Money
- Integer **paisa** only. Never floats.
- Methods: cash, bKash, Nagad, Rocket, card where available.
- **Launch default:** customer pays the provider directly; the platform records the amount, method, reference and both confirmations. Gateway integration sits behind an adapter and feature flag. The platform does not hold customer money until the owner approves it and legal requirements are checked.
- Commission: service 10–15%, big material orders 1–2%. All rates and subscription prices are settings. **At launch every rate is 0.**
- Snapshot the rate onto each booking/order at confirmation.
- Commission on directly paid jobs becomes a provider due in the ledger.
- Append-only ledger. No delete and no edit of money, booking or order records: add a visible correction/reversal entry with reason and actor. Enforce with database triggers.
- Revenue streams: commission, subscription plans, featured listing (always labelled "বিজ্ঞাপন").

### 7.9 Reviews, verification, disputes
- Review only after a completed booking/order; one per job; provider can reply.
- No reviews → show "এখনো রেটিং নেই", never 0 or 5 stars.
- Verification: NID, trade licence where applicable, address check. Badge only after admin approval. Documents live in private R2; every view is audit-logged.
- Disputes: open → evidence → admin mediation → resolution (warn, suspend, remove). Suspended providers disappear from public pages; records stay.

---

## 8. Screens

**Public:** home; category; category+area; search results; material prices; price comparison; provider profile (photo, category, areas, experience, work gallery, price list, rating, reviews, verified badge, completed jobs, call, WhatsApp, book); how it works; trust and guarantee; become a provider; about, contact, terms, privacy, refund, complaint.

**Customer:** OTP registration, profile, saved addresses, bookings, orders, quotations, projects, saved providers, reviews, notifications, complaints.

**Provider:** onboarding wizard; dashboard; profile; services/materials/price list with validity; job and order inbox (accept/reject with reason); estimate and quote sending; rental calendar; schedule and service areas; earnings, commission and payment history; reviews; notifications; CSV import/export; plan and billing.

**Admin:** dashboard (bookings, orders, GMV, commission, active providers by district/category); providers and verification; customers; categories and areas; booking/order/quotation monitor; disputes; price overview; featured listings; commission, subscription and billing settings; reports (district, category, provider, revenue) with Excel/CSV export; users, roles, permissions; audit log; login history; platform settings; backup status.

Admin can also **create a booking for a phone caller**, marked as admin-created and confirmed with the customer by SMS. Many users will call instead of registering.

---

## 9. Data model

Every table: `id` (ULID), `created_at`, `updated_at` in UTC. Show times in `Asia/Dhaka`.

- **Identity:** users, sessions, otp_challenges, roles, permissions, role_permissions, user_roles (with district scope), login_history
- **Geography:** divisions, districts, thanas, areas
- **Catalogue:** categories, services, materials, brands, units
- **Providers:** providers, provider_members, provider_categories, provider_areas, availability_slots, work_photos, verification_documents, service_prices, material_prices, price_history, delivery_zones, machines, vehicles
- **Jobs:** bookings, booking_events, estimates, estimate_lines, bills, bill_lines, guarantee_claims
- **Commerce:** orders, order_items, order_events, quote_requests, quote_invites, quotes, quote_lines, rentals, projects, milestones
- **Money:** payments, ledger_entries, commission_rules, plans, subscriptions, invoices, featured_listings
- **Trust:** reviews, review_replies, complaints, complaint_events, strikes
- **System:** files, notifications, notification_templates, outbox, settings, audit_logs, idempotency_keys, import_jobs, search_index (FTS5)

Snapshot names, prices, rates and addresses into bookings, orders and accepted quotes, so later edits never change history.

---

## 10. API (`/api/v1`)

```
/auth      otp/request, otp/verify, logout, me
/public    locations, categories, search, providers, providers/:slug, prices, compare
/customer  addresses, bookings, orders, quote-requests, projects, reviews, complaints, saved
/provider  profile, prices, areas, availability, jobs, orders, quotes, rentals, earnings, reviews, import, export
/admin     dashboard, providers, verification, catalogue, monitor, disputes, settings, roles, reports, audit
/files     upload, download (permission-checked)
/webhooks  payment and messaging providers (signature-verified, idempotent)
```

- Zod validation on every input; one error shape `{ code, fields, requestId }`.
- Cursor pagination. `Idempotency-Key` on create and payment requests.
- Additive changes only within v1. Publish an OpenAPI file.

---

## 11. Security and data isolation

- **Provider isolation is the first priority.** `provider_id` comes from the session, never from the request. All provider queries go through a scoped repository. D1 has no row-level security, so write an automated test for every provider endpoint proving provider A gets 404 for provider B's data.
- Customers see only their own records. A provider sees a customer's full address and phone only after accepting the job (invited quoters see area only).
- OTP: hashed, 5-minute expiry, attempt limit, per-phone and per-IP limits, Turnstile, daily SMS spending cap.
- Admins: password + TOTP two-factor. HttpOnly, Secure, SameSite cookies; CSRF protection.
- Permissions checked in the API, never only in the UI.
- Uploads: type and size checks, random keys, strip location metadata from photos. Private files are served only through the API after a permission check.
- Audit every sensitive change (who, what, before, after, when).
- Security headers, rate limits, output escaping, parameterised queries.
- Backup: D1 Time Travel (30 days on Paid) **plus** a scheduled export to R2. Virtual (FTS5) tables can block D1 export, so verify, and rebuild the index from source tables. Back up R2 files too. Perform one real restore test and write the runbook.

---

## 12. SEO

- Real server-rendered pages, e.g. `/rajshahi/ac-service`, `/rajshahi/prices/rod`, `/provider/{slug}`, and `/en/...` equivalents.
- Titles such as "রাজশাহী AC সার্ভিস" and "রডের দাম রাজশাহী".
- Every category × area has a page, but keep it `noindex` and out of the sitemap until it has real providers or prices (thin pages hurt ranking).
- Unique title and description, canonical, `hreflang` bn/en, Open Graph, sitemap index, robots.txt.
- JSON-LD: LocalBusiness, Service, BreadcrumbList. Rating markup only from real reviews and only as Google's guidelines allow.
- Private panels are `noindex`. Target Lighthouse mobile: Performance ≥ 85, SEO ≥ 95.

---

## 13. Notifications

Events: booking confirmation, provider acceptance, price-update reminder, quotation received, delivery status, payment, review request, complaint update.

Channels: in-app, SMS, WhatsApp. Use an adapter interface; write events to an outbox, send through Queues with retry, log delivery status. Without credentials, run in **test mode** that is clearly labelled and never reports "sent". Respect opt-out. WhatsApp business messages need approved templates and user opt-in; SMS sender ID needs the gateway's approval.

---

## 14. Build phases and acceptance checks

| Phase | Build | Done when |
|---|---|---|
| 0 Setup | Repo, monorepo, CI, design tokens, staging deploy of an empty page | Staging URL responds; tokens match the reference screenshots |
| 1 Foundation | Schema, OTP auth, roles, i18n, locations, categories, provider onboarding, verification, audit log | Permission and isolation tests pass |
| 2 Public (first launch) | Home, search, profiles, material prices with expiry, reminders, comparison, SEO pages, call/WhatsApp | Expired price shows "call"; Bangla search works; both languages complete |
| 3 Booking | Booking, visit charge, estimate, bill, guarantee, customer and provider panels, reviews, complaints | Full booking journey passes end to end |
| 4 Commerce | Quotation, material order, delivered total, rental, transport, project milestones | Quote and order journeys pass; no double-booked machine |
| 5 Money | Payments, ledger, commission, subscription, featured, reports, CSV | Totals reconcile; delete is blocked; turning on commission needs no code |
| 6 Hardening and launch | Security review, performance, backup restore, docs, production | Section 15 passes on the live domain |

**Extras, only after Phase 6:** house material estimate calculator (clearly labelled estimate), price history chart, installable web app, shareable comparison link, referral from mistri to provider signup.

Seed data must be flagged as demo and must never reach production.

---

## 15. Final test list

Run unit, API integration and browser end-to-end tests (mobile and desktop):

- [ ] Public search and price comparison without login
- [ ] Provider registration, verification, price update, expiry
- [ ] Booking with visit charge, estimate, approval, bill, guarantee claim
- [ ] Quotation request to acceptance
- [ ] Material order with delivered total price
- [ ] Payment, commission, correction entry, report export
- [ ] Rating, reply, dispute, suspension
- [ ] Bangla/English on **every** page, with no mixed UI strings
- [ ] Provider A cannot read or change provider B's data
- [ ] OTP abuse limits, private file access, role limits
- [ ] Backup restore

Run on localhost, then staging, then verify production.

---

## 16. GitHub and deployment

- Create `tikadar` under `https://github.com/almahamudhimel444` if it does not exist, push all source, and report the commit hash. Keep it private unless the owner says otherwise.
- Deploy to `thikadar.com.bd` on Cloudflare (Workers, D1, R2, Queues, Cron). Run migrations before the code that needs them; document rollback.
- Credentials arrive through a secure channel: a **scoped API token**, stored with `wrangler secret` / CI secrets.
- After deploy, verify HTTPS, home page, both languages, API health, one real write and read, cron, and error logs.

**Names for `.env.example`:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `SESSION_SECRET`, `OTP_PEPPER`, `TURNSTILE_SECRET`, `SMS_API_KEY`, `SMS_SENDER_ID`, `WHATSAPP_TOKEN`, `PAYMENT_GATEWAY_*`

---

## 17. Owner checklist (not the agent's job)

- [ ] Check `thikadar.com.bd` at `bdia.btcl.com.bd` and register it. Keep NID and business documents (trade licence or similar) ready; confirm current requirements there.
- [ ] Point the domain's nameservers to Cloudflare.
- [ ] Cloudflare account with Workers Paid.
- [ ] SMS gateway account; later WhatsApp Business and bKash/Nagad merchant accounts.
- [ ] Sign up 20 real providers in Rajshahi before or during Phase 2.
- [ ] Get legal advice on terms, NID data handling and marketplace liability.

## 18. Open decisions (safe default until answered)

| Question | Default |
|---|---|
| Does the platform run its own delivery? | No. Seller, customer or a listed transport provider |
| Does the platform collect customer money? | No. Record only |
| Visit charge amounts | Admin sets per category; empty until set |
| Advance payment percentage | None until set |
| Cancellation and refund rules | Ask before Phase 3 |
| Commission and subscription rates | 0 / off |
| Direct calls bypass commission; how to handle? | Ignore while free; decide before charging |
