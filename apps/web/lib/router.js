export function parseSegments(segments = []) {
  const segs = Array.isArray(segments) ? segments : [];
  let lang = 'bn';
  let rest = segs;
  if (segs[0] === 'en') {
    lang = 'en';
    rest = segs.slice(1);
  }
  if (rest.length === 0) return { lang, route: 'home', params: {} };

  const singles = ['search', 'compare', 'how-it-works', 'trust', 'become-a-provider', 'about', 'complain'];
  if (rest.length === 1 && singles.includes(rest[0])) return { lang, route: rest[0], params: {} };
  if (rest.length === 2 && rest[0] === 'provider') return { lang, route: 'provider', params: { slug: rest[1] } };
  if (rest.length === 2 && rest[0] === 'book') return { lang, route: 'book', params: { slug: rest[1] } };
  if (rest.length === 2) return { lang, route: 'category', params: { district: rest[0], category: rest[1] } };
  if (rest.length === 3 && rest[1] === 'prices') return { lang, route: 'prices', params: { district: rest[0], material: rest[2] } };
  return { lang, route: 'not-found', params: {} };
}

export const BRAND = { bn: 'ঠিকাদার', en: 'Tikadar' };

export function titleFor(lang, text) {
  return `${text} | ${BRAND[lang]}`;
}
