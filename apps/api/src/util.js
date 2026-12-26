import { randomBytes } from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

// ULID-style sortable id.
export function ulid(now = Date.now()) {
  let t = now;
  let time = '';
  for (let i = 0; i < 10; i++) {
    time = ALPHABET[t % 32] + time;
    t = Math.floor(t / 32);
  }
  const bytes = randomBytes(12);
  let rand = '';
  for (let i = 0; i < 16; i++) rand += ALPHABET[bytes[i % 12] % 32];
  return time + rand;
}

export function nowIso() {
  return new Date().toISOString();
}

// Normalise Bangla/Latin digits to Latin and lowercase, for search.
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export function normalizeDigits(s) {
  return String(s ?? '').replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

export function searchKey(s) {
  return normalizeDigits(s).normalize('NFC').toLowerCase().trim();
}

export const ok = (c, data, status = 200) => c.json({ ok: true, data }, status);

export function fail(c, status, code, fields = {}) {
  const requestId = ulid();
  return c.json({ ok: false, error: { code, fields, requestId } }, status);
}
