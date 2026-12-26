import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api';
import { t as dict, pick, href } from '@/lib/i18n';
import { PriceTable, SectionHead } from '@/components/ui';
import CompareFilters from '@/components/CompareFilters';

export async function loadPrices({ lang, districtSlug, materialSlug, query }) {
  const [materials, locations] = await Promise.all([apiGet('/public/materials'), apiGet('/public/locations')]);
  const material = materialSlug ? (materials || []).find((m) => m.slug === materialSlug) : null;
  if (materialSlug && !material) return null;
  const district = districtSlug ? (locations || []).find((x) => x.slug === districtSlug) : null;
  if (districtSlug && !district) return null;
  const area = district ? (query.area || '').trim() : '';
  const validArea = district && district.areas.some((a) => a.slug === area) ? area : '';
  const qs = new URLSearchParams();
  if (material) qs.set('material', material.slug);
  if (district) qs.set('district', district.slug);
  if (validArea) qs.set('area', validArea);
  const prices = await apiGet(`/public/prices?${qs.toString()}`);
  return { materials: materials || [], locations: locations || [], material, district, area: validArea, rows: prices?.rows || [] };
}

export default async function PricesView({ lang, districtSlug, materialSlug, query, mode = 'material' }) {
  const data = await loadPrices({ lang, districtSlug, materialSlug, query });
  if (!data) notFound();
  const d = dict(lang);
  const { materials, locations, material, district, area, rows } = data;

  let title;
  if (mode === 'compare' && !material) title = d.compare_title;
  else if (district && material) {
    title = lang === 'bn'
      ? `${pick(lang, material, 'name')}র দাম ${pick(lang, district, 'name')}`.replace('সিমেন্টর', 'সিমেন্টের').replace('টাইলসর', 'টাইলসের').replace('বালুর', 'বালুর').replace('রডর', 'রডের').replace('পাথর কুচির', 'পাথর কুচির').replace('রঙর', 'রঙের').replace('ইটর', 'ইটের').replace('তারর', 'তারর')
      : `${pick(lang, material, 'name')} price in ${pick(lang, district, 'name')}`;
  } else if (material) {
    title = lang === 'bn' ? `${pick(lang, material, 'name')}` : pick(lang, material, 'name');
  } else {
    title = d.compare_title;
  }

  const fixedMaterial = !!material;

  return (
    <div className="wrap" style={{ paddingTop: 14, paddingBottom: 20 }}>
      <nav className="breadcrumb" aria-label="Breadcrumb" style={{ paddingTop: 0 }}>
        <a href={href(lang, '/')}>{d.breadcrumb_home}</a> <span>/</span>
        <span>{d.compare_title}</span>
        {material ? (<><span>/</span><span>{pick(lang, material, 'name')}</span></>) : null}
      </nav>
      <h1 style={{ fontSize: 'clamp(24px, 3.4vw, 34px)', marginTop: 12 }}>{title}</h1>
      {district ? <p className="small" style={{ margin: '6px 0 0' }}>📍 {pick(lang, district, 'division')} {d.division_label}</p> : null}
      <p className="muted" style={{ margin: '8px 0 14px', maxWidth: 720 }}>{d.compare_sub}</p>

      <CompareFilters
        lang={lang}
        materials={materials}
        districts={locations}
        material={material?.slug || ''}
        district={district?.slug || ''}
        area={area}
        fixedMaterial={fixedMaterial}
      />

      {area ? <div className="callout" style={{ marginBottom: 14 }}>{lang === 'bn' ? 'ডেলিভারিসহ মোট দাম অনুযায়ী সাজানো হয়েছে। যেসব দোকান ডেলিভারি খরচ জানায়নি সেগুলো নিচে আছে।' : 'Sorted by total price with delivery. Sellers without a delivery charge are listed last.'}</div> : null}
      <div className="notice" style={{ marginBottom: 14 }}>{d.call_for_price_note}</div>

      <PriceTable rows={rows} lang={lang} rank showTotal={!!area} />

      <div style={{ marginTop: 24 }}>
        <SectionHead title={d.all_materials} />
        <div className="search-hint">
          {materials.map((m) => (
            <a key={m.slug} className={`chip${material?.slug === m.slug ? ' on' : ''}`} href={href(lang, `/${district?.slug || 'rajshahi'}/prices/${m.slug}${area ? `?area=${area}` : ''}`)}>
              {pick(lang, m, 'name')}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
