import { apiGet } from '@/lib/api';
import { t as dict, pick, href } from '@/lib/i18n';
import { ProviderCard, SectionHead } from '@/components/ui';
import SearchForm from '@/components/SearchForm';

export default async function SearchView({ lang, query }) {
  const d = dict(lang);
  const q = (query.q || '').trim();
  const district = (query.district || '').trim();
  const [locations, data] = await Promise.all([
    apiGet('/public/locations'),
    q || district ? apiGet(`/public/search?q=${encodeURIComponent(q)}&district=${encodeURIComponent(district)}`) : Promise.resolve(null),
  ]);
  const locs = locations || [];
  const districtRow = locs.find((x) => x.slug === district);

  return (
    <div className="wrap" style={{ paddingTop: 22, paddingBottom: 20 }}>
      <h1 style={{ fontSize: 'clamp(22px, 3vw, 30px)' }}>{d.search_results}</h1>
      <div style={{ marginTop: 14, maxWidth: 720 }}>
        <SearchForm lang={lang} locations={locs} q={q} district={district} />
      </div>

      {q || district ? (
        <>
          <p className="muted" style={{ margin: '18px 0 0' }}>
            {q ? <>{d.search_for}: <b style={{ color: 'var(--ink)' }}>{q}</b></> : null}
            {districtRow ? <> · {d.in_area}: <b style={{ color: 'var(--ink)' }}>{pick(lang, districtRow, 'name')}</b></> : null}
          </p>

          {data && (data.categories.length > 0 || data.materials.length > 0) && (
            <div className="search-hint" style={{ marginTop: 12 }}>
              {data.categories.map((c) => (
                <a key={c.slug} className="chip" href={href(lang, `/${district || 'rajshahi'}/${c.slug}`)}>
                  {c.icon} {pick(lang, c, 'name')}
                </a>
              ))}
              {data.materials.map((m) => (
                <a key={m.slug} className="chip" href={href(lang, `/${district || 'rajshahi'}/prices/${m.slug}`)}>
                  {pick(lang, m, 'name')} — {d.see_prices}
                </a>
              ))}
            </div>
          )}

          <div style={{ marginTop: 22 }}>
            {data && data.providers.length > 0 ? (
              <>
                <SectionHead title={`${lang === 'bn' ? toBn(data.providers.length) : data.providers.length} ${d.providers_in}`} />
                <div className="grid-3">
                  {data.providers.map((p) => <ProviderCard key={p.id} p={p} lang={lang} />)}
                </div>
              </>
            ) : (
              <div className="empty">
                <p style={{ margin: '0 0 8px' }}>{d.search_none}</p>
                <a className="btn sm" href={href(lang, '/')}>{d.back_home}</a>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="empty" style={{ marginTop: 20 }}>
          <p style={{ margin: 0 }}>{d.search_ph}</p>
        </div>
      )}
    </div>
  );
}

function toBn(n) {
  return String(n).replace(/\d/g, (x) => '০১২৩৪৫৬৭৮৯'[Number(x)]);
}
