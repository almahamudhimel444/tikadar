import { apiGet } from '@/lib/api';
import { t as dict, pick, href } from '@/lib/i18n';
import { money, toBnDigits } from '@/lib/format';
import { ProviderCard, PriceTable, SectionHead } from '@/components/ui';
import SearchForm from '@/components/SearchForm';

export default async function Home({ lang }) {
  const d = dict(lang);
  const [locations, categories, providers, prices, materials] = await Promise.all([
    apiGet('/public/locations'),
    apiGet('/public/categories'),
    apiGet('/public/providers?district=rajshahi&sort=verified'),
    apiGet('/public/prices?district=rajshahi'),
    apiGet('/public/materials'),
  ]);
  const locs = locations || [];
  const cats = categories || [];
  const launch = cats.filter((c) => c.is_launch);
  const cards = (providers || []).slice(0, 3);
  const priceRows = (prices?.rows || []).filter((r) => r.is_current).slice(0, 6);
  const areaCount = locs.reduce((sum, x) => sum + (x.areas?.length || 0), 0);
  const num = (n) => (lang === 'bn' ? toBnDigits(n) : n);

  return (
    <>
      <section className="hero">
        <div className="wrap hero-inner">
          <span className="eyebrow"><i aria-hidden="true" />{lang === 'bn' ? 'বাংলাদেশের সার্ভিস মার্কেটপ্লেস · ৬৪ জেলা' : "Bangladesh's service marketplace · 64 districts"}</span>
          <h1>{d.hero_title}</h1>
          <p className="lead">{d.hero_sub}</p>
          <SearchForm lang={lang} locations={locs} />
          <div className="hero-stats">
            <div><b>{num(locs.length)}</b><span>{lang === 'bn' ? 'জেলা' : 'Districts'}</span></div>
            <div><b>{num(areaCount)}</b><span>{lang === 'bn' ? 'থানা ও উপজেলা' : 'Thanas & upazilas'}</span></div>
            <div><b>{num(launch.length)}</b><span>{lang === 'bn' ? 'সার্ভিস ক্যাটাগরি' : 'Service categories'}</span></div>
            <div><b>{num((providers || []).length)}</b><span>{lang === 'bn' ? 'রাজশাহীতে ঠিকাদার' : 'Providers in Rajshahi'}</span></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead kicker={lang === 'bn' ? 'সার্ভিস' : 'Services'} title={d.cats_title} sub={d.cats_sub} />
          <div className="cat-grid">
            {launch.map((c) => (
              <a key={c.slug} className="cat-card" href={href(lang, `/rajshahi/${c.slug}`)}>
                <span className="cat-icon" aria-hidden="true">{c.icon}</span>
                <b>{pick(lang, c, 'name')}</b>
                <span className="tiny">
                  {num(c.provider_count)} {d.providers_in}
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
              kicker={lang === 'bn' ? 'জনপ্রিয় ঠিকাদার' : 'Popular providers'}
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
            kicker={lang === 'bn' ? 'দাম তুলনা' : 'Compare prices'}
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
          <div className="search-hint" style={{ marginTop: 14, justifyContent: 'flex-start' }}>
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
          <SectionHead kicker={lang === 'bn' ? 'প্রক্রিয়া' : 'Process'} title={d.how_title} />
          <div className="steps">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card step">
                <div className="step-num">{num(n)}</div>
                <h3>{d[`how_${n}_t`]}</h3>
                <p>{d[`how_${n}_d`]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead
            kicker={lang === 'bn' ? 'বিশ্বাস' : 'Trust'}
            title={d.trust_title}
            moreHref={href(lang, '/trust')}
            moreLabel={d.nav_trust + ' →'}
          />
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

      <section className="section" style={{ borderBottom: '1px solid var(--line-soft)', paddingBottom: 66 }}>
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>{d.become_title}</h2>
              <p>{d.become_sub}</p>
            </div>
            <a className="btn primary" href={href(lang, '/become-a-provider')}>{d.provider_cta_join} →</a>
          </div>
        </div>
      </section>
    </>
  );
}
