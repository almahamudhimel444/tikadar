import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api';
import { t as dict, pick, href } from '@/lib/i18n';
import BookingForm from '@/components/BookingForm';
import { VerifiedBadge, Stars } from '@/components/ui';

export default async function BookView({ lang, slug }) {
  const p = await apiGet(`/public/providers/${encodeURIComponent(slug)}`);
  if (!p) notFound();
  const d = dict(lang);
  const locations = (await apiGet('/public/locations')) || [];
  const bookable = p.categories.filter((c) => c.flow_type === 'service_booking');

  return (
    <div className="wrap" style={{ paddingTop: 14, paddingBottom: 20, maxWidth: 860 }}>
      <nav className="breadcrumb" aria-label="Breadcrumb" style={{ paddingTop: 0 }}>
        <a href={href(lang, '/')}>{d.breadcrumb_home}</a> <span>/</span>
        <a href={href(lang, `/provider/${p.slug}`)}>{p.name}</a> <span>/</span>
        <span>{d.book}</span>
      </nav>
      <h1 style={{ fontSize: 'clamp(24px, 3.4vw, 32px)', marginTop: 12 }}>{d.book_title}</h1>
      <p className="muted" style={{ margin: '8px 0 14px' }}>{d.book_sub}</p>

      <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
        <span className="avatar" aria-hidden="true">{p.name.trim().charAt(0)}</span>
        <div style={{ flex: 1, minWidth: 180 }}>
          <a href={href(lang, `/provider/${p.slug}`)}><b style={{ fontSize: 17 }}>{p.name}</b></a>
          <div className="prov-meta">
            <VerifiedBadge verified={p.verified} d={d} />
            <Stars rating={p.rating} d={d} lang={lang} />
            <span>{pick(lang, p.area || {}, 'name')}, {pick(lang, p.district, 'name')}</span>
          </div>
        </div>
        <a className="btn sm" href={`tel:${p.phone}`}>📞 {d.call}</a>
      </div>

      {bookable.length === 0 ? (
        <div className="notice">
          {lang === 'bn' ? 'এই প্রতিষ্ঠান সামগ্রী বিক্রি করে, সার্ভিস বুকিং নেই। দাম জানতে সরাসরি কল করুন।' : 'This provider sells materials, so online booking is not available. Call directly for prices.'}
        </div>
      ) : (
        <BookingForm
          lang={lang}
          provider={{ slug: p.slug, name: p.name }}
          categories={bookable}
          services={p.services}
          districts={locations}
          defaultDistrict={p.district.slug}
        />
      )}
    </div>
  );
}
