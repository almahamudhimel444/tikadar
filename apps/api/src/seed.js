// Demo seed. Every row is flagged is_demo = 1 and must never reach production.
import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed demo data in production.');
  process.exit(1);
}

// Rebuild the demo database from scratch. Append-only triggers (price_history,
// bookings) mean seed rows are never deleted in place.
const here = dirname(fileURLToPath(import.meta.url));
const dbFile = process.env.DB_PATH ? resolve(process.env.DB_PATH) : resolve(here, '../data/tikadar.db');
for (const f of [dbFile, dbFile + '-wal', dbFile + '-shm']) {
  try { rmSync(f, { force: true }); } catch { /* ignore */ }
}

const { get, run, exec } = await import('./db.js');
const { ulid, searchKey, nowIso } = await import('./util.js');

const days = (n) => new Date(Date.now() + n * 86400000).toISOString();

const id = () => ulid();

// ---------- settings ----------
const settings = {
  brand_bn: 'ঠিকাদার',
  brand_en: 'Tikadar',
  domain: 'tikadar.com',
  parent_company: 'AutoNovaQ',
  launch_district: 'rajshahi',
  platform_commission_bp: '0',
  platform_collects_money: '0',
};
for (const [k, v] of Object.entries(settings)) {
  run('INSERT INTO settings (key, value) VALUES (?, ?)', k, v);
}

// ---------- geography ----------
const districts = [
  { slug: 'rajshahi', bn: 'রাজশাহী', en: 'Rajshahi' },
  { slug: 'dhaka', bn: 'ঢাকা', en: 'Dhaka' },
  { slug: 'khulna', bn: 'খুলনা', en: 'Khulna' },
  { slug: 'chattogram', bn: 'চট্টগ্রাম', en: 'Chattogram' },
];
const districtId = {};
districts.forEach((d, i) => {
  const did = id();
  districtId[d.slug] = did;
  run('INSERT INTO districts (id, slug, name_bn, name_en, sort_order) VALUES (?,?,?,?,?)', did, d.slug, d.bn, d.en, i);
});

const areaRows = {
  rajshahi: [
    ['boalia', 'বোয়ালিয়া', 'Boalia'],
    ['rajpara', 'রাজপাড়া', 'Rajpara'],
    ['motihar', 'মতিহার', 'Motihar'],
    ['shah-makhdum', 'শাহ মখদুম', 'Shah Makhdum'],
    ['paba', 'পবা', 'Paba'],
    ['godagari', 'গোদাগাড়ী', 'Godagari'],
  ],
  dhaka: [
    ['dhanmondi', 'ধানমন্ডি', 'Dhanmondi'],
    ['mirpur', 'মিরপুর', 'Mirpur'],
    ['uttara', 'উত্তরা', 'Uttara'],
  ],
  khulna: [['sonadanga', 'সোনাডাঙ্গা', 'Sonadanga']],
  chattogram: [['panchlaish', 'পাঁচলাইশ', 'Panchlaish']],
};
const areaId = {};
for (const [dslug, rows] of Object.entries(areaRows)) {
  for (const [aslug, bn, en] of rows) {
    const aid = id();
    areaId[`${dslug}/${aslug}`] = aid;
    run('INSERT INTO areas (id, district_id, slug, name_bn, name_en) VALUES (?,?,?,?,?)', aid, districtId[dslug], aslug, bn, en);
  }
}

// ---------- categories (launch 5) ----------
const categories = [
  { slug: 'contractor', bn: 'ঠিকাদার', en: 'Contractor', flow: 'service_booking', icon: '🏗️', visit: 0, guarantee: 30, launch: 1 },
  { slug: 'building-materials', bn: 'নির্মাণসামগ্রী', en: 'Building materials', flow: 'material', icon: '🧱', visit: 0, guarantee: 0, launch: 1 },
  { slug: 'ac-service', bn: 'AC সার্ভিস', en: 'AC service', flow: 'service_booking', icon: '❄️', visit: 30000, guarantee: 30, launch: 1 },
  { slug: 'electrician', bn: 'ইলেকট্রিশিয়ান', en: 'Electrician', flow: 'service_booking', icon: '💡', visit: 20000, guarantee: 15, launch: 1 },
  { slug: 'plumbing', bn: 'প্লাম্বার', en: 'Plumbing', flow: 'service_booking', icon: '🚰', visit: 20000, guarantee: 15, launch: 1 },
];
const catId = {};
categories.forEach((c, i) => {
  const cid = id();
  catId[c.slug] = cid;
  run(`INSERT INTO categories (id, slug, name_bn, name_en, flow_type, icon, sort_order, visit_charge_paisa, guarantee_days, is_launch, is_active)
       VALUES (?,?,?,?,?,?,?,?,?,?,1)`, cid, c.slug, c.bn, c.en, c.flow, c.icon, i, c.visit, c.guarantee, c.launch);
});

// Material catalogue lives under building-materials.
const materials = [
  ['rod', 'রড', 'Rod', 'মন', 'maund'],
  ['cement', 'সিমেন্ট', 'Cement', 'ব্যাগ', 'bag'],
  ['sand', 'বালু', 'Sand', 'CFT', 'CFT'],
  ['brick', 'ইট', 'Brick', 'হাজার', 'thousand'],
  ['stone-chips', 'পাথর কুচি', 'Stone chips', 'CFT', 'CFT'],
  ['tiles', 'টাইলস', 'Tiles', 'বর্গফুট', 'sqft'],
  ['paint', 'রং', 'Paint', 'গ্যালন', 'gallon'],
  ['electric-wire', 'ইলেকট্রিক তার', 'Electric wire', 'কয়েল', 'coil'],
];
const matId = {};
materials.forEach(([slug, bn, en, ubn, uen], i) => {
  const mid = id();
  matId[slug] = mid;
  run('INSERT INTO materials (id, slug, name_bn, name_en, unit_bn, unit_en, category_id, sort_order) VALUES (?,?,?,?,?,?,?,?)',
    mid, slug, bn, en, ubn, uen, catId['building-materials'], i);
});

// ---------- providers ----------
const providers = [
  {
    slug: 'rajon-mistri-rajshahi', name: 'রাজন মিস্ত্রি', phone: '01711000001',
    about_bn: '১২ বছরের অভিজ্ঞতা। বাড়ির টাইলস, প্লাস্টার ও ইটের কাজ করি। কাজের পরে ৩০ দিনের গ্যারান্টি দিই।',
    about_en: '12 years of experience. Tiles, plaster and brickwork for houses. 30-day work guarantee.',
    district: 'rajshahi', area: 'boalia', years: 12, jobs: 186, verified: 1,
    note_bn: 'জাতীয় পরিচয়পত্র ও ঠিকানা যাচাই করা হয়েছে', note_en: 'NID and address checked',
    cats: ['contractor'],
    services: [
      ['tiles', 'টাইলস বসানো', 'Tile fitting', 5500, 'বর্গফুট', 'sqft', 20],
      ['plaster', 'দেয়াল প্লাস্টার', 'Wall plaster', 2800, 'বর্গফুট', 'sqft', 20],
      ['brickwork', 'ইটের কাজ', 'Brickwork', 4500, 'বর্গফুট', 'sqft', 20],
    ],
    reviews: [
      ['সালমা বেগম', 5, 'খুব সুন্দরভাবে টাইলস বসিয়েছেন। সময়মতো কাজ শেষ করেছেন।', 'ধন্যবাদ আপা।'],
      ['মোস্তাফিজুর রহমান', 4, 'কাজ ভালো হয়েছে, একটু দেরি করেছিলেন।', null],
      ['নাজমা আক্তার', 5, 'দাম ঠিক রেখে ভালো কাজ করেছেন।', null],
    ],
  },
  {
    slug: 'haque-construction-rajshahi', name: 'হক কনস্ট্রাকশন', phone: '01711000002',
    about_bn: '২তলা বাড়ির ঠিকাদারি কাজ করি। ইট, রড, ছাদ ঢালাই ও ফিনিশিং একসাথে।',
    about_en: 'Contractor for 1–2 storey houses. Brickwork, rod binding, roof casting and finishing.',
    district: 'rajshahi', area: 'rajpara', years: 9, jobs: 74, verified: 0,
    note_bn: '', note_en: '',
    cats: ['contractor'],
    services: [
      ['full-house', 'একতলা বাড়ির সম্পূর্ণ কাজ', 'Full single-storey house work', 180000, 'বর্গফুট', 'sqft', 45],
      ['rod-binding', 'রড বাঁধাই', 'Rod binding', 3200, 'বর্গফুট', 'sqft', 30],
      ['plaster', 'দেয়াল প্লাস্টার', 'Wall plaster', 2700, 'বর্গফুট', 'sqft', 30],
    ],
    reviews: [['রফিকুল ইসলাম', 4, 'ছাদের কাজ মজবুত হয়েছে।', null]],
  },
  {
    slug: 'sahadat-electric-rajshahi', name: 'সাহাদাত ইলেকট্রিক', phone: '01711000003',
    about_bn: 'ঘরের ওয়্যারিং, ফ্যান, লাইট ও সুইচবোর্ডের কাজ। জরুরি কল করলে ২ ঘণ্টার মধ্যে আসি।',
    about_en: 'House wiring, fan, light and switchboard work. Emergency calls answered within 2 hours.',
    district: 'rajshahi', area: 'boalia', years: 8, jobs: 240, verified: 1,
    note_bn: 'জাতীয় পরিচয়পত্র যাচাই করা হয়েছে', note_en: 'NID checked',
    cats: ['electrician'],
    services: [
      ['fan-install', 'সিলিং ফ্যান ইনস্টল', 'Ceiling fan install', 30000, 'কাজ', 'job', 20],
      ['wiring-point', 'নতুন ওয়্যারিং পয়েন্ট', 'New wiring point', 45000, 'পয়েন্ট', 'point', 20],
      ['switchboard', 'সুইচবোর্ড মেরামত', 'Switchboard repair', 40000, 'কাজ', 'job', 20],
    ],
    reviews: [
      ['তানভীর আহমেদ', 5, 'রাতে কল দিয়েছিলাম, সাথে সাথে এসে ঠিক করে দিয়েছেন।', 'সবসময় পাশে আছি।'],
      ['শিরিন সুলতানা', 4, 'কাজ ভালো।', null],
    ],
  },
  {
    slug: 'cool-care-ac-rajshahi', name: 'কুল কেয়ার AC সার্ভিস', phone: '01711000004',
    about_bn: 'সব ব্র্যান্ডের AC সার্ভিসিং, গ্যাস রিফিল ও ইনস্টলেশন। ভিজিট চার্জ ৩০০ টাকা, কাজ নিলে বিল থেকে বাদ যাবে।',
    about_en: 'All-brand AC servicing, gas refill and installation. Visit charge ৳300, deducted from the bill if you take the work.',
    district: 'rajshahi', area: 'rajpara', years: 6, jobs: 312, verified: 1,
    note_bn: 'ট্রেড লাইসেন্স ও জাতীয় পরিচয়পত্র যাচাই করা হয়েছে', note_en: 'Trade licence and NID checked',
    cats: ['ac-service'],
    services: [
      ['ac-service', 'AC সার্ভিসিং', 'AC servicing', 70000, 'ইউনিট', 'unit', 15],
      ['ac-gas', 'AC গ্যাস রিফিল', 'AC gas refill', 280000, 'ইউনিট', 'unit', 15],
      ['ac-install', 'AC ইনস্টলেশন', 'AC installation', 350000, 'ইউনিট', 'unit', 15],
    ],
    reviews: [
      ['মাহবুব আলম', 5, 'সার্ভিসিংয়ের পর AC আগের মতো ঠান্ডা দিচ্ছে।', null],
      ['ফারজানা ইয়াসমিন', 5, 'খুব ভদ্র ও সময়নিষ্ঠ।', 'ধন্যবাদ আপু।'],
      ['আব্দুল কাদের', 4, 'গ্যাস রিফিল ভালো হয়েছে।', null],
    ],
  },
  {
    slug: 'ashik-ac-service-rajshahi', name: 'আশিক AC সার্ভিস', phone: '01711000005',
    about_bn: 'ছোট ও বড় সব AC মেরামত করি।',
    about_en: 'Repair service for small and large AC units.',
    district: 'rajshahi', area: 'motihar', years: 3, jobs: 28, verified: 0,
    note_bn: '', note_en: '',
    cats: ['ac-service'],
    services: [['ac-service', 'AC সার্ভিসিং', 'AC servicing', 65000, 'ইউনিট', 'unit', 15]],
    reviews: [],
  },
  {
    slug: 'rafiq-plumbing-rajshahi', name: 'রফিক প্লাম্বারিং', phone: '01711000006',
    about_bn: 'কলের ট্যাপ, বাথরুম ফিটিং, পানির লাইন ও ট্যাংকের কাজ।',
    about_en: 'Tap repair, bathroom fittings, water lines and tanks.',
    district: 'rajshahi', area: 'motihar', years: 10, jobs: 160, verified: 1,
    note_bn: 'জাতীয় পরিচয়পত্র যাচাই করা হয়েছে', note_en: 'NID checked',
    cats: ['plumbing'],
    services: [
      ['tap-repair', 'কল/ট্যাপ মেরামত', 'Tap repair', 30000, 'কাজ', 'job', 20],
      ['bathroom-fit', 'বাথরুম ফিটিং', 'Bathroom fitting', 250000, 'কাজ', 'job', 20],
      ['water-line', 'পানির লাইন', 'Water line', 40000, 'পয়েন্ট', 'point', 20],
    ],
    reviews: [['কাজল রানী', 5, 'দ্রুত এসে ট্যাপ ঠিক করে দিয়েছেন।', null]],
  },
  {
    slug: 'padma-building-materials-rajshahi', name: 'পদ্মা বিল্ডিং ম্যাটেরিয়ালস', phone: '01711000007',
    about_bn: 'রড, সিমেন্ট, বালু ও ইটের দোকান। রাজশাহী শহরে ডেলিভারি দেওয়া হয়। দাম প্রতিদিন সকালে হালনাগাদ করি।',
    about_en: 'Rod, cement, sand and brick seller. Delivery inside Rajshahi city. Prices updated every morning.',
    district: 'rajshahi', area: 'boalia', years: 15, jobs: 1200, verified: 1,
    note_bn: 'ট্রেড লাইসেন্স ও ঠিকানা যাচাই করা হয়েছে', note_en: 'Trade licence and address checked',
    cats: ['building-materials'],
    services: [],
    prices: [
      ['rod', 'BSRM 60', 420000, 1, 3],
      ['cement', 'শাহ সিমেন্ট', 55000, 10, 3],
      ['sand', 'সিলেট বালু', 13000, 100, 3],
      ['brick', 'পোড়া ইট (১ম শ্রেণি)', 1400000, 1, -1], // expired on purpose
    ],
    zones: { boalia: 30000, rajpara: 40000, motihar: 50000 },
    reviews: [
      ['ইমরান হোসেন', 5, 'দাম ঠিক রেখে সময়মতো ইট পৌঁছে দিয়েছেন।', null],
      ['সোহেল রানা', 4, 'সিমেন্টের দাম অন্যদের চেয়ে ভালো।', null],
    ],
  },
  {
    slug: 'rajshahi-hardware-shah-makhdum', name: 'রাজশাহী হার্ডওয়্যার', phone: '01711000008',
    about_bn: 'হার্ডওয়্যার ও নির্মাণসামগ্রী: সিমেন্ট, রড, টাইলস, রং ও তার।',
    about_en: 'Hardware and building materials: cement, rod, tiles, paint and wire.',
    district: 'rajshahi', area: 'shah-makhdum', years: 11, jobs: 860, verified: 0,
    note_bn: '', note_en: '',
    cats: ['building-materials'],
    services: [],
    prices: [
      ['rod', 'A-One 60', 430000, 1, 2],
      ['cement', 'ক্রাউন সিমেন্ট', 57000, 10, 4],
      ['tiles', 'ড্রেসিং টাইলস', 8500, 50, 7],
      ['paint', 'ব্রিটিশ পেইন্ট', 125000, 1, -2], // expired on purpose
    ],
    zones: { boalia: 25000, 'shah-makhdum': 20000 },
    reviews: [],
  },
  {
    slug: 'sonar-tuli-traders-rajshahi', name: 'সোনার তলী ট্রেডার্স', phone: '01711000009',
    about_bn: 'পাথর কুচি, বালু ও ইট সরবরাহ করি।',
    about_en: 'Supplier of stone chips, sand and bricks.',
    district: 'rajshahi', area: 'paba', years: 7, jobs: 210, verified: 0,
    note_bn: '', note_en: '',
    cats: ['building-materials'],
    services: [],
    prices: [
      ['stone-chips', 'কোস্টা পাথর', 15500, 100, 5],
      ['sand', 'নদীর বালু', 12000, 100, 5],
    ],
    zones: {},
    reviews: [],
  },
  {
    slug: 'dhaka-express-electrician', name: 'ঢাকা এক্সপ্রেস ইলেকট্রিক', phone: '01711000010',
    about_bn: 'ঢাকায় ঘর ও অফিসের ওয়্যারিং ও ইলেকট্রিক কাজ।',
    about_en: 'Home and office wiring and electrical work in Dhaka.',
    district: 'dhaka', area: 'mirpur', years: 9, jobs: 190, verified: 1,
    note_bn: 'জাতীয় পরিচয়পত্র যাচাই করা হয়েছে', note_en: 'NID checked',
    cats: ['electrician'],
    services: [['wiring-point', 'নতুন ওয়্যারিং পয়েন্ট', 'New wiring point', 50000, 'পয়েন্ট', 'point', 20]],
    reviews: [['রাশেদা খানম', 5, 'ভালো কাজ করেছেন।', null]],
  },
  {
    slug: 'khulna-plumbing-service', name: 'খুলনা প্লাম্বিং সার্ভিস', phone: '01711000011',
    about_bn: 'খুলনা শহরে পানির লাইন, বাথরুম ফিটিং ও ট্যাংক পরিষ্কার।',
    about_en: 'Water lines, bathroom fittings and tank cleaning in Khulna.',
    district: 'khulna', area: 'sonadanga', years: 6, jobs: 88, verified: 0,
    note_bn: '', note_en: '',
    cats: ['plumbing'],
    services: [['tap-repair', 'কল/ট্যাপ মেরামত', 'Tap repair', 32000, 'কাজ', 'job', 20]],
    reviews: [],
  },
];

const createdAt = days(-60);
const providerId = {};

for (const p of providers) {
  const pid = id();
  providerId[p.slug] = pid;
  const catNames = p.cats.map((c) => categories.find((x) => x.slug === c));
  const KEYWORDS = {
    contractor: ['mistri', 'mason', 'contractor', 'tiles', 'plaster', 'brickwork'],
    'building-materials': ['rod', 'cement', 'sand', 'brick', 'tiles', 'paint', 'hardware', 'building', 'materials', 'stone', 'chips'],
    'ac-service': ['ac', 'air', 'conditioner', 'cooling', 'gas', 'refill'],
    electrician: ['electrician', 'electric', 'wiring', 'fan', 'switch', 'socket', 'light'],
    plumbing: ['plumber', 'plumbing', 'pipe', 'tap', 'bathroom', 'water'],
  };
  const priceWords = (p.prices || []).flatMap(([mslug, brand]) => {
    const m = materials.find((x) => x[0] === mslug);
    return m ? [m[1], m[2], brand] : [brand];
  });
  const searchText = ' ' + searchKey([
    p.name, p.about_bn, p.about_en,
    ...catNames.flatMap((c) => [c.bn, c.en]),
    districts.find((d) => d.slug === p.district).bn,
    districts.find((d) => d.slug === p.district).en,
    ...Object.values(areaRows[p.district]).filter((a) => a[0] === p.area).flatMap((a) => [a[1], a[2]]),
    ...p.services.flatMap((s) => [s[1], s[2]]),
    ...p.cats.flatMap((c) => KEYWORDS[c] || []),
    ...priceWords,
  ].join(' ')).replace(/\s+/g, ' ');

  run(`INSERT INTO providers (id, slug, name, phone, whatsapp, about_bn, about_en, district_id, area_id, experience_years,
       completed_jobs, verified, verification_note_bn, verification_note_en, status, is_demo, search_text, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    pid, p.slug, p.name, p.phone, p.phone, p.about_bn, p.about_en, districtId[p.district], areaId[`${p.district}/${p.area}`],
    p.years, p.jobs, p.verified, p.note_bn, p.note_en, 'active', 1, searchText, createdAt, nowIso());

  for (const c of p.cats) run('INSERT INTO provider_categories (provider_id, category_id) VALUES (?,?)', pid, catId[c]);

  for (const [code, bn, en, price, ubn, uen, validDays] of p.services) {
    run(`INSERT INTO services (id, provider_id, category_id, name_bn, name_en, price_paisa, unit_bn, unit_en, valid_until, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      id(), pid, catId[p.cats[0]], bn, en, price, ubn, uen, days(validDays), createdAt, nowIso());
  }

  for (const [mslug, brand, price, minQty, validDays] of p.prices || []) {
    const mpid = id();
    const validUntil = days(validDays);
    run(`INSERT INTO material_prices (id, provider_id, material_id, brand, price_paisa, min_qty, valid_until, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
      mpid, pid, matId[mslug], brand, price, minQty, validUntil, createdAt, nowIso());
    run(`INSERT INTO price_history (id, material_price_id, provider_id, material_id, price_paisa, valid_until, recorded_at)
         VALUES (?,?,?,?,?,?,?)`, id(), mpid, pid, matId[mslug], price, validUntil, nowIso());
    // One earlier history entry so the price trail is visible.
    run(`INSERT INTO price_history (id, material_price_id, provider_id, material_id, price_paisa, valid_until, recorded_at)
         VALUES (?,?,?,?,?,?,?)`, id(), mpid, pid, matId[mslug], Math.round(price * 1.03 / 100) * 100, days(validDays - 7), days(-7));
  }

  for (const [aslug, charge] of Object.entries(p.zones || {})) {
    run('INSERT INTO delivery_zones (id, provider_id, area_id, charge_paisa) VALUES (?,?,?,?)',
      id(), pid, areaId[`${p.district}/${aslug}`], charge);
  }

  const seedReviews = p.reviews || [];
  seedReviews.forEach(([author, rating, body, reply], i) => {
    run(`INSERT INTO reviews (id, provider_id, author_name, rating, body, reply_body, reply_at, created_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      id(), pid, author, rating, body, reply, reply ? days(-10 + i) : null, days(-12 + i));
  });
}

console.log('Seeded Tikadar demo data:');
console.log(get('SELECT COUNT(*) AS n FROM providers').n, 'providers,', get('SELECT COUNT(*) AS n FROM material_prices').n, 'material prices,', get('SELECT COUNT(*) AS n FROM reviews').n, 'reviews');
