import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api';
import { t as dict, pick, href } from '@/lib/i18n';
import { money, dateTime, toBnDigits } from '@/lib/format';
import { Stars, VerifiedBadge, PriceTable } from '@/components/ui';

export default async function ProviderView({ lang, slug }) {
  const p = await apiGet(`/public/providers/${encodeURIComponent(slug)}`);
  if (!p) notFound();
  const d = dict(lang);
  const primaryCat = p.categories[0];
  const tel = `tel:${p.phone}`;
  const wa = `https://wa.me/88${p.whatsapp || p.phone}`;
  const bookable = p.categories.some((c) => c.flow_type === 'service_booking');
  const priceRows = p.prices.map((x) => ({
    id: x.id,
    brand: x.brand,
    price_paisa: x.price_paisa,
    min_qty: x.min_qty,
    valid_until: x.valid_until,
    updated_at: x.updated_at,
    is_current: x.is_current,
    material: { slug: x.material_slug, name_bn: x.material_bn, name_en: x.material_en, unit_bn: x.unit_bn, unit_en: x.unit_en },
    provider: { slug: p.slug, name: p.name, phone: p.phone, verified: p.verified, rating: p.rating },
    district: p.district,
    area: p.area,
  }));

  return (
    <>
      <div className="wrap">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href={href(lang, '/')}>{d.breadcrumb_home}</a> <span>/</span>
          <a href={href(lang, `/${p.district.slug}`)}>{pick(lang, p.district, 'name')}</a>
          {primaryCat ? (<><span>/</span><a href={href(lang, `/${p.district.slug}/${primaryCat.slug}`)}>{pick(lang, primaryCat, 'name')}</a></>) : null}
          <span>/</span><span>{p.name}</span>
        </nav>
        <div className="profile-hero">
          <span className="avatar" aria-hidden="true">{p.name.trim().charAt(0)}</span>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1>{p.name}</h1>
            <div className="prov-meta" style={{ marginTop: 6 }}>
              <span>📍 {pick(lang, p.area || {}, 'name')}{p.area ? ', ' : ''}{pick(lang, p.district, 'name')}</span>
              <VerifiedBadge verified={p.verified} d={d} />
              <Stars rating={p.rating} d={d} lang={lang} />
            </div>
            <div className="prov-cats" style={{ marginTop: 8 }}>
              {p.categories.map((c) => (
                <a key={c.slug} className="chip" href={href(lang, `/${p.district.slug}/${c.slug}`)}>{c.icon} {pick(lang, c, 'name')}</a>
              ))}
            </div>
          </div>
        </div>

        <div className="profile-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="card">
              <h2 style={{ fontSize: 19, marginBottom: 8 }}>{d.provider_about}</h2>
              <p style={{ margin: 0 }}>{pick(lang, p, 'about') || '—'}</p>
              {p.verified && pick(lang, p, 'verification_note') ? (
                <p className="small" style={{ margin: '12px 0 0', color: 'var(--teal-dark)', fontWeight: 600 }}>
                  ✓ {pick(lang, p, 'verification_note')}
                </p>
              ) : null}
            </section>

            {p.services.length > 0 && (
              <section>
                <h2 style={{ fontSize: 19, marginBottom: 10 }}>{d.provider_services}</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{d.service}</th>
                        <th>{d.price}</th>
                        <th>{d.valid_until}</th>
                        <th>{d.last_updated}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.services.map((s) => (
                        <tr key={s.id}>
                          <td>
                            <b>{pick(lang, s, 'name')}</b>
                          </td>
                          <td>
                            {s.is_current ? (
                              <span className="price-big">{money(s.price_paisa, lang)}<span className="muted small" style={{ fontWeight: 500 }}> / {lang === 'bn' ? s.unit_bn : s.unit_en}</span></span>
                            ) : (
                              <><span className="price-call">{d.call_for_price}</span><div className="tiny muted">{d.expired_price}</div></>
                            )}
                          </td>
                          <td className="small num">{dateTime(s.valid_until, lang, false)}</td>
                          <td className="small num">{dateTime(s.updated_at, lang, false)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {p.prices.length > 0 && (
              <section>
                <h2 style={{ fontSize: 19, marginBottom: 10 }}>{d.provider_materials}</h2>
                <PriceTable rows={priceRows} lang={lang} />
              </section>
            )}

            {p.zones.length > 0 && (
              <section className="card">
                <h2 style={{ fontSize: 19, marginBottom: 8 }}>{d.provider_delivery}</h2>
                {p.zones.map((z) => (
                  <div key={z.area_id} className="kv">
                    <span>{pick(lang, z, 'area')}</span>
                    <b>{money(z.charge_paisa, lang)}</b>
                  </div>
                ))}
              </section>
            )}

            <section className="card" id="reviews">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <h2 style={{ fontSize: 19 }}>{d.reviews}</h2>
                <Stars rating={p.rating} d={d} lang={lang} />
              </div>
              {p.reviews.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>{d.no_reviews_yet}</p>
              ) : (
                p.reviews.map((r, i) => (
                  <div key={i} className="review">
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                      <b>{r.author_name}</b>
                      <span className="stars" aria-label={`${r.rating}/5`}>{'★'.repeat(r.rating)}<span style={{ color: 'var(--line)' }}>{'★'.repeat(5 - r.rating)}</span></span>
                      <span className="tiny muted num">{dateTime(r.created_at, lang, false)}</span>
                    </div>
                    <p>{r.body}</p>
                    {r.reply_body ? <div className="reply"><b>{p.name}:</b> {r.reply_body}</div> : null}
                  </div>
                ))
              )}
            </section>
          </div>

          <aside className="side-sticky">
            <div className="card">
              <div className="kv"><span>{d.years_exp}</span><b>{lang === 'bn' ? toBnDigits(p.experience_years) : p.experience_years}</b></div>
              <div className="kv"><span>{d.jobs_done}</span><b>{lang === 'bn' ? toBnDigits(p.completed_jobs) : p.completed_jobs}</b></div>
              <div className="kv"><span>{d.guarantee}</span><b>{primaryCat && primaryCat.guarantee_days > 0 ? `${lang === 'bn' ? toBnDigits(primaryCat.guarantee_days) : primaryCat.guarantee_days} ${d.days}` : '—'}</b></div>
              {primaryCat && primaryCat.visit_charge_paisa > 0 ? (
                <div className="kv"><span>{d.visit_charge}</span><b>{money(primaryCat.visit_charge_paisa, lang)}</b></div>
              ) : null}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                {bookable && <a className="btn primary" href={href(lang, `/book/${p.slug}`)}>📅 {d.book_this}</a>}
                <a className="btn" href={tel}>📞 {d.call}: {lang === 'bn' ? toBnDigits(p.phone) : p.phone}</a>
                <a className="btn whatsapp" href={wa} target="_blank" rel="noopener noreferrer">{d.whatsapp}</a>
              </div>
            </div>
            {p.is_demo ? (
              <div className="notice">
                <b>{d.demo_note}.</b> {d.demo_note_body}
              </div>
            ) : null}
            <a className="small muted" style={{ textAlign: 'center' }} href={href(lang, `/complain?provider=${p.slug}`)}>{d.nav_complain} →</a>
          </aside>
        </div>
      </div>

      <div className="mobile-bar">
        <a className="btn" href={tel}>📞 {d.call}</a>
        <a className="btn whatsapp" href={wa} target="_blank" rel="noopener noreferrer">{d.whatsapp}</a>
        {bookable && <a className="btn primary" href={href(lang, `/book/${p.slug}`)}>📅 {d.book}</a>}
      </div>
    </>
  );
}
