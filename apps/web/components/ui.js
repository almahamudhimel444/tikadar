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

// Material price table. An expired price never displays a number.
export function PriceTable({ rows, lang, showArea = false, rank = false, showTotal = false }) {
  const d = dict(lang);
  if (!rows.length) return <div className="empty">{d.providers_none}</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {rank && <th>#</th>}
            <th>{d.material}</th>
            <th>{d.seller}</th>
            <th>{d.price}</th>
            {showTotal && <th>{d.delivered_total}</th>}
            <th>{d.last_updated}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const wa = `https://wa.me/88${r.provider.phone || ''}`;
            return (
              <tr key={r.id}>
                {rank && (
                  <td>
                    <span className={`rank${r.is_current && r.rank === 1 ? ' first' : ''}`}>
                      {lang === 'bn' ? toBnDigits(i + 1) : i + 1}
                    </span>
                  </td>
                )}
                <td>
                  <b>{pick(lang, r.material, 'name')}</b>
                  {r.brand ? <div className="small muted">{r.brand}</div> : null}
                  <div className="tiny muted">
                    {d.unit}: {unitText(r.material, lang)}
                    {r.min_qty > 1 ? ` · min ${lang === 'bn' ? toBnDigits(r.min_qty) : r.min_qty}` : ''}
                  </div>
                </td>
                <td>
                  <a href={href(lang, `/provider/${r.provider.slug}`)}><b>{r.provider.name}</b></a>
                  <div className="small">{r.provider.verified ? <span className="badge b-verified">✓ {d.verified}</span> : null}</div>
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
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <a className="btn sm" href={href(lang, `/provider/${r.provider.slug}`)}>{d.view_profile}</a>
                    <a className="btn sm" href={`tel:${r.provider.phone || ''}`}>📞 {d.call}</a>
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
