import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api';
import { t as dict, pick, href } from '@/lib/i18n';
import { money, toBnDigits } from '@/lib/format';
import { ProviderCard, PriceTable, SectionHead } from '@/components/ui';
import CompareFilters from '@/components/CompareFilters';

export async function loadCategory({ lang, districtSlug, categorySlug, query }) {
  const [locations, categories] = await Promise.all([apiGet('/public/locations'), apiGet('/public/categories')]);
  const district = (locations || []).find((x) => x.slug === districtSlug);
  const category = (categories || []).find((x) => x.slug === categorySlug);
  if (!district || !category) return null;
  const isMaterial = category.flow_type === 'material';
  if (isMaterial) {
    const area = (query.area || '').trim();
    const [prices, materials] = await Promise.all([
      apiGet(`/public/prices?category=${category.slug}&district=${district.slug}&area=${encodeURIComponent(area)}`),
      apiGet('/public/materials'),
    ]);
    return { district, category, locations, isMaterial: true, prices, materials, area };
  }
  const providers = await apiGet(`/public/providers?category=${category.slug}&district=${district.slug}`);
  return { district, category, locations, isMaterial: false, providers: providers || [] };
}

export default async function CategoryView({ lang, districtSlug, categorySlug, query }) {
  const data = await loadCategory({ lang, districtSlug, categorySlug, query });
  if (!data) notFound();
  const d = dict(lang);
  const { district, category, isMaterial } = data;
  const dName = pick(lang, district, 'name');
  const cName = pick(lang, category, 'name');
  const title = lang === 'bn' ? `${dName} ${cName}` : `${cName} in ${dName}`;

  return (
    <div className="wrap" style={{ paddingTop: 14, paddingBottom: 20 }}>
      <nav className="breadcrumb" aria-label="Breadcrumb" style={{ paddingTop: 0 }}>
        <a href={href(lang, '/')}>{d.breadcrumb_home}</a> <span>/</span>
        <a href={href(lang, `/${district.slug}/${category.slug}`)}>{dName}</a> <span>/</span>
        <span>{cName}</span>
      </nav>

      <div style={{ marginTop: 12 }}>
        <h1 style={{ fontSize: 'clamp(24px, 3.4vw, 34px)' }}>{category.icon} {title}</h1>
        <p className="small" style={{ margin: '6px 0 0' }}>📍 {pick(lang, district, 'division')} {d.division_label}</p>
        <p className="muted" style={{ margin: '8px 0 0', maxWidth: 700 }}>
          {isMaterial ? d.price_list_sub : d.cats_sub}
        </p>
      </div>

      {isMaterial ? (
        <>
          <div className="notice" style={{ marginTop: 16 }}>{d.call_for_price_note}</div>
          <div style={{ marginTop: 16 }}>
            <CompareFilters
              lang={lang}
              materials={data.materials || []}
              districts={data.locations}
              district={district.slug}
              area={data.area}
              fixedMaterial={false}
            />
          </div>
          <div className="search-hint" style={{ marginBottom: 14 }}>
            {(data.materials || []).map((m) => (
              <a key={m.slug} className="chip" href={href(lang, `/${district.slug}/prices/${m.slug}`)}>
                {pick(lang, m, 'name')} · {pick(lang, m, 'name') && (lang === 'bn' ? m.unit_bn : m.unit_en)}
              </a>
            ))}
          </div>
          <PriceTable rows={data.prices?.rows || []} lang={lang} rank showTotal={!!data.area} />
        </>
      ) : (
        <>
          {category.visit_charge_paisa > 0 || category.guarantee_days > 0 ? (
            <div className="search-hint" style={{ marginTop: 14 }}>
              {category.visit_charge_paisa > 0 ? (
                <span className="chip">{d.visit_charge}: {money(category.visit_charge_paisa, lang)}</span>
              ) : null}
              {category.guarantee_days > 0 ? (
                <span className="chip">{d.guarantee}: {lang === 'bn' ? toBnDigits(category.guarantee_days) : category.guarantee_days} {d.days}</span>
              ) : null}
            </div>
          ) : null}
          <div style={{ marginTop: 18 }}>
            {data.providers.length > 0 ? (
              <>
                <SectionHead title={`${lang === 'bn' ? toBnDigits(data.providers.length) : data.providers.length} ${d.providers_in} · ${dName}`} />
                <div className="grid-3">
                  {data.providers.map((p) => <ProviderCard key={p.id} p={p} lang={lang} />)}
                </div>
              </>
            ) : (
              <div className="empty">
                <p style={{ margin: '0 0 6px' }}>{d.providers_none}</p>
                <p style={{ margin: '0 0 12px' }}>{d.providers_none_cta}</p>
                <a className="btn sm primary" href={href(lang, '/become-a-provider')}>{d.provider_cta_join}</a>
              </div>
            )}
          </div>
        </>
      )}

      <div className="search-hint" style={{ marginTop: 22 }}>
        {(data.locations || []).find((x) => x.slug === district.slug)?.areas.slice(0, 6).map((a) => (
          <span key={a.slug} className="chip">{pick(lang, a, 'name')}</span>
        ))}
      </div>
    </div>
  );
}
