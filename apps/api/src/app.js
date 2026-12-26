import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { all, get, run } from './db.js';
import { ulid, nowIso, ok, fail, normalizeDigits } from './util.js';

const app = new Hono().basePath('/api/v1');

app.use('*', cors({ origin: (o) => o || '*', allowMethods: ['GET', 'POST', 'OPTIONS'], allowHeaders: ['Content-Type'] }));

app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
});

app.get('/health', (c) => ok(c, { service: 'tikadar-api', time: nowIso() }));

const isCurrent = (validUntil, now) => !!validUntil && validUntil > now;

function ratingMap(ids) {
  if (!ids.length) return {};
  const marks = ids.map(() => '?').join(',');
  const rows = all(`SELECT provider_id, COUNT(*) AS count, AVG(rating) AS avg FROM reviews WHERE provider_id IN (${marks}) GROUP BY provider_id`, ...ids);
  const out = {};
  for (const r of rows) out[r.provider_id] = { count: r.count, avg: r.avg };
  return out;
}

function providerCard(p, rating) {
  const r = rating[p.id];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    district: { slug: p.d_slug, name_bn: p.d_bn, name_en: p.d_en },
    area: { slug: p.a_slug, name_bn: p.a_bn, name_en: p.a_en },
    experience_years: p.experience_years,
    completed_jobs: p.completed_jobs,
    verified: !!p.verified,
    is_demo: !!p.is_demo,
    rating: r ? { avg: Math.round(r.avg * 10) / 10, count: r.count } : null,
    categories: all(`SELECT c.slug, c.name_bn, c.name_en FROM provider_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.provider_id = ? ORDER BY c.sort_order`, p.id),
    phone: p.phone,
    whatsapp: p.whatsapp,
  };
}

const PROVIDER_SELECT = `
  SELECT p.*, d.slug AS d_slug, d.name_bn AS d_bn, d.name_en AS d_en,
         a.slug AS a_slug, a.name_bn AS a_bn, a.name_en AS a_en
  FROM providers p
  JOIN districts d ON d.id = p.district_id
  LEFT JOIN areas a ON a.id = p.area_id`;

// ---------- locations ----------
app.get('/public/locations', (c) => {
  const districts = all('SELECT id, slug, name_bn, name_en, division_bn, division_en FROM districts ORDER BY sort_order');
  const areas = all('SELECT id, district_id, slug, name_bn, name_en FROM areas ORDER BY rowid');
  const data = districts.map((d) => ({
    slug: d.slug, name_bn: d.name_bn, name_en: d.name_en,
    division_bn: d.division_bn, division_en: d.division_en,
    areas: areas.filter((a) => a.district_id === d.id).map((a) => ({ slug: a.slug, name_bn: a.name_bn, name_en: a.name_en })),
  }));
  return ok(c, data);
});

// ---------- categories ----------
app.get('/public/categories', (c) => {
  const rows = all(`SELECT c.id, c.slug, c.name_bn, c.name_en, c.flow_type, c.icon, c.visit_charge_paisa, c.guarantee_days, c.is_launch
                    FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order`);
  const data = rows.map((r) => ({
    slug: r.slug, name_bn: r.name_bn, name_en: r.name_en, flow_type: r.flow_type, icon: r.icon,
    visit_charge_paisa: r.visit_charge_paisa, guarantee_days: r.guarantee_days, is_launch: !!r.is_launch,
    provider_count: get('SELECT COUNT(*) AS n FROM provider_categories pc JOIN providers p ON p.id = pc.provider_id WHERE pc.category_id = ? AND p.status = ?', r.id, 'active').n,
  }));
  return ok(c, data);
});

// ---------- materials ----------
app.get('/public/materials', (c) => {
  const rows = all('SELECT id, slug, name_bn, name_en, unit_bn, unit_en FROM materials ORDER BY sort_order');
  const now = nowIso();
  return ok(c, rows.map((m) => ({
    slug: m.slug, name_bn: m.name_bn, name_en: m.name_en, unit_bn: m.unit_bn, unit_en: m.unit_en,
    seller_count: get('SELECT COUNT(*) AS n FROM material_prices WHERE material_id = ?', m.id).n,
    current_price_count: get('SELECT COUNT(*) AS n FROM material_prices WHERE material_id = ? AND valid_until > ?', m.id, now).n,
  })));
});

// ---------- search ----------
app.get('/public/search', (c) => {
  const q = (c.req.query('q') || '').trim();
  const district = (c.req.query('district') || '').trim();
  const category = (c.req.query('category') || '').trim();
  if (!q && !district && !category) return ok(c, { q, providers: [], materials: [], categories: [] });

  const clauses = ["p.status = 'active'"];
  const params = [];
  if (q) {
    // Every search term must match the start of a word in the provider's search text.
    for (const term of String(q).normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5)) {
      clauses.push("instr(p.search_text, ' ' || ?) > 0");
      params.push(term);
    }
  }
  if (district) { clauses.push('d.slug = ?'); params.push(district); }
  if (category) clauses.push('pc.category_id = (SELECT id FROM categories WHERE slug = ?)');

  const rows = all(`${PROVIDER_SELECT}
    LEFT JOIN provider_categories pc ON pc.provider_id = p.id
    WHERE ${clauses.join(' AND ')}
    GROUP BY p.id LIMIT 30`, ...params);
  const rating = ratingMap(rows.map((r) => r.id));

  const nq = String(q).normalize('NFC').toLowerCase();
  const cats = q
    ? all(`SELECT slug, name_bn, name_en, flow_type, icon FROM categories WHERE is_active = 1 AND (instr(name_bn, ?) > 0 OR instr(' ' || lower(name_en), ' ' || ?) > 0)`, nq, nq)
    : [];
  const mats = q
    ? all(`SELECT slug, name_bn, name_en, unit_bn, unit_en FROM materials WHERE instr(name_bn, ?) > 0 OR instr(' ' || lower(name_en), ' ' || ?) > 0`, nq, nq)
    : [];

  return ok(c, {
    q,
    providers: rows.map((r) => providerCard(r, rating)),
    categories: cats,
    materials: mats,
  });
});

// ---------- providers list ----------
app.get('/public/providers', (c) => {
  const { category, district, area, q, sort } = c.req.query();
  const clauses = ["p.status = 'active'"];
  const params = [];
  if (category) { clauses.push('pc.category_id = (SELECT id FROM categories WHERE slug = ?)'); params.push(category); }
  if (district) { clauses.push('d.slug = ?'); params.push(district); }
  if (area) { clauses.push('a.slug = ?'); params.push(area); }
  if (q) {
    for (const term of String(q).normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5)) {
      clauses.push("instr(p.search_text, ' ' || ?) > 0");
      params.push(term);
    }
  }

  const rows = all(`${PROVIDER_SELECT}
    LEFT JOIN provider_categories pc ON pc.provider_id = p.id
    WHERE ${clauses.join(' AND ')}
    GROUP BY p.id`, ...params);
  const rating = ratingMap(rows.map((r) => r.id));
  const cards = rows.map((r) => providerCard(r, rating));
  const score = (x) => (x.rating ? x.rating.avg : 0);
  if (sort === 'rating') cards.sort((a, b) => score(b) - score(a) || b.completed_jobs - a.completed_jobs);
  else if (sort === 'jobs') cards.sort((a, b) => b.completed_jobs - a.completed_jobs);
  else cards.sort((a, b) => Number(b.verified) - Number(a.verified) || score(b) - score(a));
  return ok(c, cards);
});

// ---------- provider profile ----------
app.get('/public/providers/:slug', (c) => {
  const slug = c.req.param('slug');
  const p = get(`${PROVIDER_SELECT} WHERE p.slug = ? AND p.status = 'active'`, slug);
  if (!p) return fail(c, 404, 'provider_not_found');
  const now = nowIso();
  const rating = ratingMap([p.id])[p.id] || null;

  const categories = all(`SELECT c.id, c.slug, c.name_bn, c.name_en, c.flow_type, c.visit_charge_paisa, c.guarantee_days
    FROM provider_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.provider_id = ? ORDER BY c.sort_order`, p.id);

  const services = all(`SELECT s.id, s.category_id, c.slug AS category_slug, s.name_bn, s.name_en, s.price_paisa, s.unit_bn, s.unit_en, s.valid_until, s.updated_at
    FROM services s JOIN categories c ON c.id = s.category_id WHERE s.provider_id = ? ORDER BY s.price_paisa`, p.id)
    .map((s) => ({ ...s, is_current: isCurrent(s.valid_until, now) }));

  const prices = all(`SELECT mp.id, mp.brand, mp.price_paisa, mp.min_qty, mp.valid_until, mp.updated_at,
      m.slug AS material_slug, m.name_bn AS material_bn, m.name_en AS material_en, m.unit_bn, m.unit_en
    FROM material_prices mp JOIN materials m ON m.id = mp.material_id
    WHERE mp.provider_id = ? ORDER BY m.sort_order`, p.id)
    .map((r) => ({ ...r, is_current: isCurrent(r.valid_until, now) }));

  const zones = all(`SELECT dz.charge_paisa, a.id AS area_id, a.slug AS area_slug, a.name_bn AS area_bn, a.name_en AS area_en
    FROM delivery_zones dz JOIN areas a ON a.id = dz.area_id WHERE dz.provider_id = ?`, p.id);

  const reviews = all(`SELECT author_name, rating, body, reply_body, reply_at, created_at FROM reviews
    WHERE provider_id = ? ORDER BY created_at DESC LIMIT 50`, p.id);

  return ok(c, {
    id: p.id,
    slug: p.slug,
    name: p.name,
    phone: p.phone,
    whatsapp: p.whatsapp,
    about_bn: p.about_bn,
    about_en: p.about_en,
    district: { slug: p.d_slug, name_bn: p.d_bn, name_en: p.d_en },
    area: { slug: p.a_slug, name_bn: p.a_bn, name_en: p.a_en },
    experience_years: p.experience_years,
    completed_jobs: p.completed_jobs,
    verified: !!p.verified,
    verification_note_bn: p.verification_note_bn,
    verification_note_en: p.verification_note_en,
    is_demo: !!p.is_demo,
    rating: rating ? { avg: Math.round(rating.avg * 10) / 10, count: rating.count } : null,
    categories,
    services,
    prices,
    zones,
    reviews,
  });
});

// ---------- material prices with read-time expiry ----------
function priceRows({ material, category, district, area, q }) {
  const now = nowIso();
  const clauses = ["p.status = 'active'"];
  const params = [];
  if (material) { clauses.push('m.slug = ?'); params.push(material); }
  if (category) { clauses.push('m.category_id = (SELECT id FROM categories WHERE slug = ?)'); params.push(category); }
  if (district) { clauses.push('d.slug = ?'); params.push(district); }
  if (area) { clauses.push('a.slug = ?'); params.push(area); }
  if (q) { clauses.push('(instr(lower(m.name_bn), lower(?)) > 0 OR instr(lower(m.name_en), lower(?)) > 0 OR instr(lower(mp.brand), lower(?)) > 0)'); params.push(q, q, q); }

  const rows = all(`SELECT mp.id, mp.brand, mp.price_paisa, mp.min_qty, mp.valid_until, mp.updated_at,
      m.slug AS material_slug, m.name_bn AS material_bn, m.name_en AS material_en, m.unit_bn, m.unit_en,
      p.id AS provider_id, p.slug AS provider_slug, p.name AS provider_name, p.phone AS provider_phone, p.verified AS provider_verified,
      d.slug AS district_slug, d.name_bn AS district_bn, d.name_en AS district_en,
      a.slug AS area_slug, a.name_bn AS area_bn, a.name_en AS area_en
    FROM material_prices mp
    JOIN materials m ON m.id = mp.material_id
    JOIN providers p ON p.id = mp.provider_id
    JOIN districts d ON d.id = p.district_id
    LEFT JOIN areas a ON a.id = p.area_id
    WHERE ${clauses.join(' AND ')}
    ORDER BY m.sort_order, mp.price_paisa`, ...params);

  const ratings = ratingMap([...new Set(rows.map((r) => r.provider_id))]);
  return rows.map((r) => {
    const current = isCurrent(r.valid_until, now);
    let delivery = null;
    if (area) {
      const z = get(`SELECT dz.charge_paisa FROM delivery_zones dz JOIN areas a ON a.id = dz.area_id
                     JOIN providers p ON p.id = dz.provider_id
                     WHERE dz.provider_id = ? AND a.slug = ? AND p.district_id = (SELECT id FROM districts WHERE slug = ?)`, r.provider_id, area, r.district_slug);
      if (z) delivery = z.charge_paisa;
    }
    const rt = ratings[r.provider_id];
    return {
      id: r.id,
      brand: r.brand,
      price_paisa: r.price_paisa,
      min_qty: r.min_qty,
      valid_until: r.valid_until,
      updated_at: r.updated_at,
      is_current: current,
      // Never expose an expired price as a number to rank on.
      display_price_paisa: current ? r.price_paisa : null,
      material: { slug: r.material_slug, name_bn: r.material_bn, name_en: r.material_en, unit_bn: r.unit_bn, unit_en: r.unit_en },
      provider: {
        slug: r.provider_slug, name: r.provider_name, phone: r.provider_phone, verified: !!r.provider_verified,
        rating: rt ? { avg: Math.round(rt.avg * 10) / 10, count: rt.count } : null,
      },
      district: { slug: r.district_slug, name_bn: r.district_bn, name_en: r.district_en },
      area: r.area_slug ? { slug: r.area_slug, name_bn: r.area_bn, name_en: r.area_en } : null,
      delivery_charge_paisa: delivery,
      // Delivered total per unit = price + delivery to the customer's area. Null when transport is unknown.
      delivered_total_paisa: current && delivery !== null ? r.price_paisa + delivery : null,
    };
  });
}

app.get('/public/prices', (c) => {
  const { material, category, district, area, q } = c.req.query();
  const rows = priceRows({ material, category, district, area, q });
  const rating = (x) => (x.provider.rating ? x.provider.rating.avg : 0);
  if (area) {
    rows.sort((a, b) => {
      // Rank by delivered total when known; unknown transport goes last.
      const at = a.is_current ? (a.delivered_total_paisa ?? Infinity) : Infinity;
      const bt = b.is_current ? (b.delivered_total_paisa ?? Infinity) : Infinity;
      return at - bt || rating(b) - rating(a) || a.price_paisa - b.price_paisa;
    });
  } else {
    rows.sort((a, b) => {
      const at = a.is_current ? a.price_paisa : Infinity;
      const bt = b.is_current ? b.price_paisa : Infinity;
      return at - bt || rating(b) - rating(a);
    });
  }
  const materials = all('SELECT slug, name_bn, name_en, unit_bn, unit_en FROM materials ORDER BY sort_order');
  return ok(c, { rows, materials });
});

// ---------- create booking / complaint ----------
const phoneOk = (v) => /^01[3-9]\d{8}$/.test(normalizeDigits(v));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function readJson(c) {
  return c.req.json().catch(() => null);
}

app.post('/public/bookings', async (c) => {
  const body = await readJson(c);
  if (!body || typeof body !== 'object') return fail(c, 400, 'invalid_body');
  const fields = {};
  const str = (v) => (typeof v === 'string' ? v.trim() : '');

  const providerSlug = str(body.provider_slug);
  const categorySlug = str(body.category_slug);
  const name = str(body.customer_name);
  const phone = normalizeDigits(str(body.customer_phone));
  const districtSlug = str(body.district_slug);
  const areaSlug = str(body.area_slug);
  const address = str(body.address);
  const date = str(body.preferred_date);
  const description = str(body.description);
  const serviceId = str(body.service_id);

  if (name.length < 2 || name.length > 80) fields.customer_name = 'invalid_length';
  if (!phoneOk(phone)) fields.customer_phone = 'invalid_phone';
  if (address.length > 300) fields.address = 'too_long';
  if (description.length < 5 || description.length > 800) fields.description = 'invalid_length';
  if (!DATE_RE.test(date)) fields.preferred_date = 'invalid_date';
  else {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    if (date < today) fields.preferred_date = 'in_past';
  }

  const provider = providerSlug
    ? get(`${PROVIDER_SELECT} WHERE p.slug = ? AND p.status = 'active'`, providerSlug)
    : null;
  if (!provider) fields.provider_slug = 'not_found';

  const category = categorySlug ? get('SELECT * FROM categories WHERE slug = ? AND is_active = 1', categorySlug) : null;
  if (!category) fields.category_slug = 'not_found';
  else if (provider && !get('SELECT 1 AS x FROM provider_categories WHERE provider_id = ? AND category_id = ?', provider.id, category.id)) {
    fields.category_slug = 'wrong_category';
  }
  if (category && category.flow_type !== 'service_booking') fields.category_slug = 'not_bookable';

  const district = districtSlug ? get('SELECT * FROM districts WHERE slug = ?', districtSlug) : null;
  const area = district && areaSlug ? get('SELECT * FROM areas WHERE slug = ? AND district_id = ?', areaSlug, district.id) : null;
  if (!district) fields.district_slug = 'not_found';
  else if (!area) fields.area_slug = 'not_found';
  else if (provider && provider.district_id !== district.id) fields.area_slug = 'outside_service_district';

  let service = null;
  if (serviceId) {
    service = provider ? get('SELECT * FROM services WHERE id = ? AND provider_id = ?', serviceId, provider.id) : null;
    if (!service) fields.service_id = 'not_found';
  }

  if (Object.keys(fields).length) return fail(c, 422, 'validation_failed', fields);

  const bookingId = ulid();
  const ref = 'TK-' + bookingId.slice(-6);
  const now = nowIso();
  const visit = category.visit_charge_paisa;
  run(`INSERT INTO bookings (id, ref, provider_id, service_id, category_id, customer_name, customer_phone, district_id, area_id,
       address, preferred_date, description, visit_charge_paisa, status, source, is_demo, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    bookingId, ref, provider.id, service ? service.id : null, category.id, name, phone, district.id, area.id,
    address, date, description, visit, 'requested', 'web', 0, now, now);
  run('INSERT INTO booking_events (id, booking_id, status, note, actor, created_at) VALUES (?,?,?,?,?,?)',
    ulid(), bookingId, 'requested', 'Booking created from website', 'customer', now);
  run('INSERT INTO audit_logs (id, actor, action, entity, entity_id, detail, created_at) VALUES (?,?,?,?,?,?,?)',
    ulid(), 'guest:' + phone.slice(-4), 'booking.create', 'booking', bookingId, JSON.stringify({ ref, provider: provider.slug }), now);

  return ok(c, {
    ref,
    status: 'requested',
    visit_charge_paisa: visit,
    category: { slug: category.slug, name_bn: category.name_bn, name_en: category.name_en },
    provider: { slug: provider.slug, name: provider.name, phone: provider.phone },
    preferred_date: date,
  }, 201);
});

app.post('/public/complaints', async (c) => {
  const body = await readJson(c);
  if (!body || typeof body !== 'object') return fail(c, 400, 'invalid_body');
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const fields = {};
  const name = str(body.name);
  const phone = normalizeDigits(str(body.phone));
  const bodyText = str(body.body);
  const bookingRef = str(body.booking_ref);
  const providerSlug = str(body.provider_slug);
  if (name.length < 2 || name.length > 80) fields.name = 'invalid_length';
  if (!phoneOk(phone)) fields.phone = 'invalid_phone';
  if (bodyText.length < 10 || bodyText.length > 1500) fields.body = 'invalid_length';
  if (bookingRef && !/^TK-[0-9A-Z]{6}$/.test(bookingRef)) fields.booking_ref = 'invalid_ref';
  const provider = providerSlug ? get('SELECT id FROM providers WHERE slug = ?', providerSlug) : null;
  if (Object.keys(fields).length) return fail(c, 422, 'validation_failed', fields);

  const cid = ulid();
  const ref = 'CMP-' + cid.slice(-6);
  run('INSERT INTO complaints (id, ref, provider_id, booking_ref, name, phone, body, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
    cid, ref, provider ? provider.id : null, bookingRef || null, name, phone, bodyText, 'open', nowIso());
  run('INSERT INTO audit_logs (id, actor, action, entity, entity_id, detail, created_at) VALUES (?,?,?,?,?,?,?)',
    ulid(), 'guest:' + phone.slice(-4), 'complaint.create', 'complaint', cid, JSON.stringify({ ref }), nowIso());
  return ok(c, { ref, status: 'open' }, 201);
});

app.notFound((c) => fail(c, 404, 'not_found'));
app.onError((err, c) => {
  console.error(err);
  return fail(c, 500, 'internal_error');
});

export default app;
