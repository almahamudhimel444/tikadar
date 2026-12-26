import { t as dict, pick, href } from '@/lib/i18n';
import { money, dateTime, toBnDigits } from '@/lib/format';

export function Stars({ rating, d, lang }) {
  if (!rating || !rating.count) {
    return <span className="muted tiny">{d.rating_none}</span>;
  }
  const avg = lang === 'bn' ? toBnDigits(rating.avg.toFixed(1)) : rating.avg.toFixed(1);
  return (
    <span className="stars">
      ★ {avg} <span className="muted" style={{ fontWeight: 500 }}>({lang === 'bn' ? toBnDigits(rating.count) : rating.count})</span>
    </span>
  );
}

export function VerifiedBadge({ verified, d }) {
  return verified
    ? <span className="badge b-verified">✓ {d.verified}</span>
    : <span className="badge b-grey">{d.unverified}</span>;
}

export function ProviderCard({ p, lang }) {
  const d = dict(lang);
  const cats = p.categories.map((c) => pick(lang, c, 'name')).join(' · ');
  const tel = `tel:${p.phone}`;
  const wa = `https://wa.me/88${p.phone}`;
  return (
    <article className="card prov-card">
      <div className="prov-top">
        <span className="avatar" aria-hidden="true">{p.name.trim().charAt(0)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <a href={href(lang, `/provider/${p.slug}`)}>
            <div className="prov-name">{p.name} <VerifiedBadge verified={p.verified} d={d} /></div>
          </a>
          <div className="prov-meta">
            <span>{pick(lang, p.area, 'name')}, {pick(lang, p.district, 'name')}</span>
            <Stars rating={p.rating} d={d} lang={lang} />
          </div>
        </div>
      </div>
      <div className="prov-cats">
        {p.categories.map((c) => (
          <a key={c.slug} className="chip" href={href(lang, `/${p.district.slug}/${c.slug}`)}>{c.icon} {pick(lang, c, 'name')}</a>
        ))}
      </div>
      <div className="prov-meta">
        <span>{lang === 'bn' ? toBnDigits(p.experience_years) : p.experience_years} {d.years_exp}</span>
        <span>{lang === 'bn' ? toBnDigits(p.completed_jobs) : p.completed_jobs} {d.jobs_done}</span>
      </div>
      <div className="prov-actions">
        <a className="btn sm primary" href={href(lang, `/provider/${p.slug}`)}>{d.view_profile}</a>
        <a className="btn sm" href={tel}>📞 {d.call}</a>
        <a className="btn sm whatsapp" href={wa} target="_blank" rel="noopener noreferrer">{d.whatsapp}</a>
      </div>
    </article>
  );
}

function unitText(row, lang) {
  return lang === 'bn' ? row.unit_bn : row.unit_en;
}

function PhoneIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

// Material price table. An expired price never displays a number.
export function PriceTable({ rows, lang, showArea = false, rank = false, showTotal = false }) {
  const d = dict(lang);
  if (!rows.length) return <div className="empty">{d.providers_none}</div>;
  return (
    <div className="table-wrap price-table">
      <table>
        <thead>
          <tr>
            {rank && <th className="col-rank">#</th>}
            <th>{d.material}</th>
            <th>{d.seller}</th>
            <th>{d.price}</th>
            {showTotal && <th>{d.delivered_total}</th>}
            <th>{d.last_updated}</th>
            <th className="col-actions" aria-label="Actions"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            return (
              <tr key={r.id}>
                {rank && (
                  <td className="col-rank">
                    <span className={`rank${r.is_current && r.rank === 1 ? ' first' : ''}`}>
                      {lang === 'bn' ? toBnDigits(i + 1) : i + 1}
                    </span>
                  </td>
                )}
                <td>
                  <div className="cell-title">{pick(lang, r.material, 'name')}</div>
                  {r.brand ? <div className="small muted">{r.brand}</div> : null}
                  <div className="tiny muted">
                    {d.unit}: {unitText(r.material, lang)}
                    {r.min_qty > 1 ? ` · ${lang === 'bn' ? 'সর্বনিম্ন' : 'min'} ${lang === 'bn' ? toBnDigits(r.min_qty) : r.min_qty}` : ''}
                  </div>
                </td>
                <td>
                  <div className="seller-name">
                    <a className="cell-title" href={href(lang, `/provider/${r.provider.slug}`)}>{r.provider.name}</a>
                    {r.provider.verified ? <span className="badge b-verified">✓ {d.verified}</span> : null}
                  </div>
                  <div className="tiny muted">{pick(lang, r.area || {}, 'name')}{r.area ? ', ' : ''}{pick(lang, r.district, 'name')}</div>
                </td>
                <td>
                  {r.is_current ? (
                    <>
                      <div className="price-big">{money(r.price_paisa, lang)}</div>
                      <div className="tiny muted">{d.valid_until}: {dateTime(r.valid_until, lang, false)}</div>
                    </>
                  ) : (
                    <>
                      <div className="price-call">{d.call_for_price}</div>
                      <div className="tiny muted">{d.expired_price} · {dateTime(r.valid_until, lang, false)}</div>
                    </>
                  )}
                </td>
                {showTotal && (
                  <td>
                    {r.is_current && r.delivered_total_paisa !== null ? (
                      <>
                        <div className="price-total">{money(r.delivered_total_paisa, lang)}</div>
                        <div className="tiny muted">+{money(r.delivery_charge_paisa, lang)} {d.delivery.toLowerCase()}</div>
                      </>
                    ) : (
                      <span className="tiny muted">{d.transport_unknown}</span>
                    )}
                  </td>
                )}
                <td>
                  <div className="small num">{dateTime(r.updated_at, lang, true)}</div>
                </td>
                <td className="col-actions">
                  <div className="row-actions">
                    <a className="btn sm" href={href(lang, `/provider/${r.provider.slug}`)}>{d.view_profile}</a>
                    <a className="icon-action" href={`tel:${r.provider.phone || ''}`} aria-label={d.call} title={d.call}><PhoneIcon /></a>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function SectionHead({ kicker, title, sub, moreHref, moreLabel }) {
  return (
    <div className="section-head">
      <div>
        {kicker ? <span className="kicker">{kicker}</span> : null}
        <h2>{title}</h2>
        {sub ? <p>{sub}</p> : null}
      </div>
      {moreHref ? <a className="more" href={moreHref}>{moreLabel || '→'}</a> : null}
    </div>
  );
}
