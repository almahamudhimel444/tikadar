import { apiGet } from '@/lib/api';
import { SITE_URL } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const urls = [];
  const add = (path, priority = 0.7) => {
    if (path === '/en') urls.push({ url: SITE_URL + '/en', priority, changeFrequency: 'daily' });
    else if (path.startsWith('/en/')) urls.push({ url: SITE_URL + path, priority, changeFrequency: 'daily' });
    else urls.push({ url: SITE_URL + (path === '/' ? '' : path), priority, changeFrequency: 'daily' });
    if (!path.startsWith('/en')) urls.push({ url: SITE_URL + '/en' + (path === '/' ? '' : path), priority, changeFrequency: 'daily' });
  };
  add('/', 1.0);
  for (const p of ['/compare', '/how-it-works', '/trust', '/become-a-provider', '/about']) add(p, 0.6);

  const [locations, categories, providers, materials] = await Promise.all([
    apiGet('/public/locations'),
    apiGet('/public/categories'),
    apiGet('/public/providers'),
    apiGet('/public/materials'),
  ]);

  // Only list category × district pages that have real content.
  for (const dist of locations || []) {
    for (const cat of categories || []) {
      let has = false;
      if (cat.flow_type === 'material') {
        const prices = await apiGet(`/public/prices?category=${cat.slug}&district=${dist.slug}`);
        has = !!prices && prices.rows.some((r) => r.is_current);
      } else {
        has = (providers || []).some((p) => p.district.slug === dist.slug && p.categories.some((c) => c.slug === cat.slug));
      }
      if (has) add(`/${dist.slug}/${cat.slug}`, 0.8);
    }
    for (const m of materials || []) {
      const prices = await apiGet(`/public/prices?material=${m.slug}&district=${dist.slug}`);
      if (prices && prices.rows.some((r) => r.is_current)) add(`/${dist.slug}/prices/${m.slug}`, 0.7);
    }
  }
  for (const p of providers || []) add(`/provider/${p.slug}`, 0.7);

  return urls;
}
