import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Home from '@/views/Home';
import SearchView from '@/views/SearchView';
import CategoryView, { loadCategory } from '@/views/CategoryView';
import ProviderView from '@/views/ProviderView';
import PricesView, { loadPrices } from '@/views/PricesView';
import BookView from '@/views/BookView';
import { HowItWorksView, TrustView, BecomeProviderView, AboutView, ComplainView, NotFoundView } from '@/views/StaticViews';
import { parseSegments, titleFor } from '@/lib/router';
import { apiGet } from '@/lib/api';
import { t as dict, pick, SITE_URL } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

async function langAlternates(lang, path) {
  // path is the language-neutral path like '/compare' or '/rajshahi/ac-service'
  const clean = path === '/' ? '' : path;
  return {
    canonical: lang === 'en' ? `/en${clean}` : clean || '/',
    languages: { bn: clean || '/', en: `/en${clean}` },
  };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { lang, route, params: p } = parseSegments(slug);
  const d = dict(lang);
  const base = { alternates: null };

  if (route === 'home') {
    return {
      title: lang === 'bn'
        ? 'ঠিকাদার | Tikadar — রাজশাহীতে ঠিকাদার, নির্মাণসামগ্রী ও হোম সার্ভিস'
        : 'Tikadar — Contractors, building materials and home services in Rajshahi',
      description: d.hero_sub,
      alternates: await langAlternates(lang, '/'),
    };
  }
  if (route === 'search') return { title: titleFor(lang, d.search_results), alternates: await langAlternates(lang, '/search') };
  if (route === 'compare') return { title: titleFor(lang, d.compare_title), description: d.compare_sub, alternates: await langAlternates(lang, '/compare') };
  if (route === 'how-it-works') return { title: titleFor(lang, d.nav_how), alternates: await langAlternates(lang, '/how-it-works') };
  if (route === 'trust') return { title: titleFor(lang, d.nav_trust), alternates: await langAlternates(lang, '/trust') };
  if (route === 'become-a-provider') return { title: titleFor(lang, d.become_title), alternates: await langAlternates(lang, '/become-a-provider') };
  if (route === 'about') return { title: titleFor(lang, d.nav_about), alternates: await langAlternates(lang, '/about') };
  if (route === 'complain') return { title: titleFor(lang, d.nav_complain), alternates: await langAlternates(lang, '/complain') };

  if (route === 'category') {
    const [locations, categories] = await Promise.all([apiGet('/public/locations'), apiGet('/public/categories')]);
    const district = (locations || []).find((x) => x.slug === p.district);
    const category = (categories || []).find((x) => x.slug === p.category);
    if (!district || !category) return { title: titleFor(lang, d.not_found_title), robots: { index: false } };
    const dName = pick(lang, district, 'name');
    const cName = pick(lang, category, 'name');
    const title = lang === 'bn' ? `${dName} ${cName}` : `${cName} in ${dName}`;
    let thin = false;
    if (category.flow_type === 'material') {
      const prices = await apiGet(`/public/prices?category=${category.slug}&district=${district.slug}`);
      thin = !prices || prices.rows.filter((r) => r.is_current).length === 0;
    } else {
      const provs = await apiGet(`/public/providers?category=${category.slug}&district=${district.slug}`);
      thin = !provs || provs.length === 0;
    }
    return {
      title: titleFor(lang, title),
      description: category.flow_type === 'material' ? d.price_list_sub : `${title} — ${d.cats_sub}`,
      alternates: await langAlternates(lang, `/${district.slug}/${category.slug}`),
      robots: thin ? { index: false, follow: true } : { index: true, follow: true },
    };
  }

  if (route === 'provider') {
    const prov = await apiGet(`/public/providers/${encodeURIComponent(p.slug)}`);
    if (!prov) return { title: titleFor(lang, d.not_found_title), robots: { index: false } };
    const cat = prov.categories[0];
    const catName = cat ? pick(lang, cat, 'name') : '';
    const place = pick(lang, prov.area || {}, 'name') + (prov.area ? ', ' : '') + pick(lang, prov.district, 'name');
    return {
      title: titleFor(lang, `${prov.name} — ${catName}, ${place}`),
      description: pick(lang, prov, 'about').slice(0, 155),
      alternates: await langAlternates(lang, `/provider/${prov.slug}`),
      openGraph: { title: prov.name, description: pick(lang, prov, 'about').slice(0, 155) },
    };
  }

  if (route === 'prices') {
    const data = await loadPrices({ lang, districtSlug: p.district, materialSlug: p.material, query: {} });
    if (!data || !data.material || !data.district) return { title: titleFor(lang, d.not_found_title), robots: { index: false } };
    const title = lang === 'bn'
      ? `${pick(lang, data.material, 'name')}র দাম ${pick(lang, data.district, 'name')}`
      : `${pick(lang, data.material, 'name')} price in ${pick(lang, data.district, 'name')}`;
    const thin = data.rows.filter((r) => r.is_current).length === 0;
    return {
      title: titleFor(lang, title.replace('সিমেন্টর', 'সিমেন্টের')),
      description: lang === 'bn'
        ? `${pick(lang, data.district, 'name')}ে ${pick(lang, data.material, 'name')}র আজকের দাম, দোকান অনুযায়ী তুলনা ও শেষ হালনাগাদের সময়।`.replace('সিমেন্টর', 'সিমেন্টের')
        : `Today's ${pick(lang, data.material, 'name')} prices in ${pick(lang, data.district, 'name')}, compared by seller with last update time.`,
      alternates: await langAlternates(lang, `/${data.district.slug}/prices/${data.material.slug}`),
      robots: thin ? { index: false, follow: true } : { index: true, follow: true },
    };
  }

  if (route === 'book') {
    return { title: titleFor(lang, d.book_title), robots: { index: false, follow: true } };
  }
  return { title: titleFor(lang, d.not_found_title), robots: { index: false } };
}

export default async function CatchAll({ params, searchParams }) {
  const { slug } = await params;
  const query = (await searchParams) || {};
  const { lang, route, params: p } = parseSegments(slug);

  let body;
  if (route === 'home') body = <Home lang={lang} />;
  else if (route === 'search') body = <SearchView lang={lang} query={query} />;
  else if (route === 'category') body = <CategoryView lang={lang} districtSlug={p.district} categorySlug={p.category} query={query} />;
  else if (route === 'provider') body = <ProviderView lang={lang} slug={p.slug} />;
  else if (route === 'prices') body = <PricesView lang={lang} districtSlug={p.district} materialSlug={p.material} query={query} />;
  else if (route === 'compare') body = <PricesView lang={lang} materialSlug={query.material || ''} districtSlug={query.district || ''} query={query} mode="compare" />;
  else if (route === 'book') body = <BookView lang={lang} slug={p.slug} />;
  else if (route === 'how-it-works') body = <HowItWorksView lang={lang} />;
  else if (route === 'trust') body = <TrustView lang={lang} />;
  else if (route === 'become-a-provider') body = <BecomeProviderView lang={lang} />;
  else if (route === 'about') body = <AboutView lang={lang} />;
  else if (route === 'complain') body = <ComplainView lang={lang} providerSlug={query.provider || ''} />;
  else body = <NotFoundView lang={lang} />;

  return (
    <div lang={lang}>
      <Header lang={lang} />
      <main>{body}</main>
      <Footer lang={lang} />
    </div>
  );
}
