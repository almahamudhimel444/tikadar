import { apiGet } from '@/lib/api';
import { t as dict, pick, href } from '@/lib/i18n';
import { money, toBnDigits } from '@/lib/format';
import { ProviderCard, PriceTable, SectionHead } from '@/components/ui';
import SearchForm from '@/components/SearchForm';

export default async function Home({ lang }) {
  const d = dict(lang);
  const [locations, categories, featured, prices, materials] = await Promise.all([
    apiGet('/public/locations'),
    apiGet('/public/categories'),
    apiGet('/public/providers?district=rajshahi&sort=verified'),
    apiGet('/public/prices?district=rajshahi'),
    apiGet('/public/materials'),
  ]);
  const locs = locations || [];
  const cats = categories || [];
  const launch = cats.filter((c) => c.is_launch);
  const cards = (featured || []).slice(0, 3);
  const priceRows = (prices?.rows || []).filter((r) => r.is_current).slice(0, 6);

  return (
    <>
      <section className="hero">
        <div className="wrap hero-inner">
          <div>
            <span className="eyebrow">📍 {d.launch_note}</span>
            <h1>{d.hero_title}</h1>
            <p className="lead">{d.hero_sub}</p>
          </div>
          <SearchForm lang={lang} locations={locs} />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead title={d.cats_title} sub={d.cats_sub} />
          <div className="cat-grid">
            {launch.map((c) => (
              <a key={c.slug} className="cat-card" href={href(lang, `/rajshahi/${c.slug}`)}>
                <span className="cat-icon" aria-hidden="true">{c.icon}</span>
                <b>{pick(lang, c, 'name')}</b>
                <span className="tiny">
                  {lang === 'bn' ? toBnDigits(c.provider_count) : c.provider_count} {d.providers_in}
                </span>
                <span className="from">
                  {c.flow_type === 'material'
                    ? d.see_prices + ' →'
                    : c.visit_charge_paisa > 0
                      ? `${d.visit_charge}: ${money(c.visit_charge_paisa, lang)}`
                      : d.book + ' →'}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {cards.length > 0 && (
        <section className="section">
          <div className="wrap">
            <SectionHead
              title={d.featured_title}
              sub={d.featured_sub}
              moreHref={href(lang, '/search?district=rajshahi')}
              moreLabel={d.view_all + ' →'}
            />
            <div className="grid-3">
              {cards.map((p) => <ProviderCard key={p.id} p={p} lang={lang} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <SectionHead
            title={d.materials_title}
            sub={d.materials_sub}
            moreHref={href(lang, '/compare?district=rajshahi')}
            moreLabel={d.compare_title + ' →'}
          />
          {priceRows.length > 0 ? (
            <PriceTable rows={priceRows} lang={lang} />
          ) : (
            <div className="empty">{d.providers_none}</div>
          )}
          <div className="search-hint" style={{ marginTop: 12 }}>
            {(materials || []).map((m) => (
              <a key={m.slug} className="chip" href={href(lang, `/rajshahi/prices/${m.slug}`)}>
                {pick(lang, m, 'name')}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead title={d.how_title} />
          <div className="steps">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card step">
                <div className="step-num">{lang === 'bn' ? toBnDigits(n) : n}</div>
                <h3>{d[`how_${n}_t`]}</h3>
                <p>{d[`how_${n}_d`]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead title={d.trust_title} moreHref={href(lang, '/trust')} moreLabel={d.nav_trust + ' →'} />
          <div className="grid-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="card step">
                <h3>{d[`trust_${n}_t`]}</h3>
                <p>{d[`trust_${n}_d`]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', background: 'linear-gradient(135deg, #0b6e5d, #0a5145)', color: '#fff', border: 0 }}>
            <div>
              <h2 style={{ fontSize: 24 }}>{d.become_title}</h2>
              <p style={{ margin: '6px 0 0', color: '#d4ede5', maxWidth: 520 }}>{d.become_sub}</p>
            </div>
            <a className="btn" href={href(lang, '/become-a-provider')} style={{ color: '#0b5145' }}>{d.provider_cta_join} →</a>
          </div>
        </div>
      </section>
    </>
  );
}
