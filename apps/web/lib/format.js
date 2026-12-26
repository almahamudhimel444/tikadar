const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input) {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function groupIndian(n) {
  const s = String(Math.round(Number(n)));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  let rest = s.slice(0, -3);
  const parts = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return parts.join(',') + ',' + last3;
}

// Paisa -> display money. Bangla: ৳১,২০০ with Bangla digits. English: BDT 1,200.
export function money(paisa, lang) {
  if (paisa === null || paisa === undefined) return '';
  const taka = Number(paisa) / 100;
  const hasFraction = Math.round(taka * 100) % 100 !== 0;
  const value = hasFraction ? taka.toFixed(2) : String(Math.round(taka));
  const [whole, frac] = value.split('.');
  const grouped = groupIndian(whole) + (frac ? '.' + frac : '');
  if (lang === 'bn') return '৳' + toBnDigits(grouped);
  return 'BDT ' + grouped;
}

const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Format an ISO instant in Asia/Dhaka as a readable date (and optional time).
export function dateTime(iso, lang, withTime = true) {
  if (!iso) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).formatToParts(new Date(iso));
  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  const day = Number(get('day'));
  const month = Number(get('month')) - 1;
  const year = Number(get('year'));
  let hour = Number(get('hour'));
  const minute = get('minute');
  const dp = get('dayPeriod').toUpperCase().replace(/\s/g, '');
  if (lang === 'bn') {
    const hb = hour === 0 ? 12 : hour;
    return `${toBnDigits(day)} ${BN_MONTHS[month]} ${toBnDigits(year)}${withTime ? `, ${dp === 'AM' ? 'সকাল' : 'দুপুর'} ${toBnDigits(hb)}:${toBnDigits(minute)}` : ''}`;
  }
  return `${day} ${EN_MONTHS[month]} ${year}${withTime ? `, ${hour}:${minute} ${dp === 'AM' ? 'AM' : 'PM'}` : ''}`;
}

export function niceDate(ymd, lang) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (lang === 'bn') return `${toBnDigits(d)} ${BN_MONTHS[m - 1]} ${toBnDigits(y)}`;
  return `${d} ${EN_MONTHS[m - 1]} ${y}`;
}

// Utility: how many whole days remain until an instant (negative = expired).
export function daysLeft(iso, now = Date.now()) {
  return Math.ceil((new Date(iso).getTime() - now) / 86400000);
}
