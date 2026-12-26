import { t as dict, href } from '@/lib/i18n';
import { toBnDigits } from '@/lib/format';
import ComplaintForm from '@/components/ComplaintForm';

export function HowItWorksView({ lang }) {
  const d = dict(lang);
  return (
    <div className="wrap" style={{ paddingTop: 26, paddingBottom: 20, maxWidth: 900 }}>
      <h1 style={{ fontSize: 'clamp(26px, 3.6vw, 36px)' }}>{d.how_title}</h1>
      <div className="steps" style={{ marginTop: 20 }}>
        {[1, 2, 3].map((n) => (
          <div key={n} className="card step">
            <div className="step-num">{lang === 'bn' ? toBnDigits(n) : n}</div>
            <h3>{d[`how_${n}_t`]}</h3>
            <p>{d[`how_${n}_d`]}</p>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: 20, marginBottom: 8 }}>{d.trust_title}</h2>
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="kv" style={{ display: 'block', padding: '10px 0' }}>
            <b>{d[`trust_${n}_t`]}</b>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: 14.5 }}>{d[`trust_${n}_d`]}</p>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <a className="btn primary" href={href(lang, '/')}>{d.search_btn}</a>
        <a className="btn" href={href(lang, '/become-a-provider')}>{d.provider_cta_join}</a>
      </div>
    </div>
  );
}

export function TrustView({ lang }) {
  const d = dict(lang);
  return (
    <div className="wrap" style={{ paddingTop: 26, paddingBottom: 20, maxWidth: 900 }}>
      <h1 style={{ fontSize: 'clamp(26px, 3.6vw, 36px)' }}>{d.trust_page_title}</h1>
      <div className="grid-2" style={{ marginTop: 20 }}>
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="card step">
            <div className="step-num">{lang === 'bn' ? toBnDigits(n) : n}</div>
            <h3>{d[`trust_${n}_t`]}</h3>
            <p>{d[`trust_${n}_d`]}</p>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: 20, marginBottom: 8 }}>{d.nav_complain}</h2>
        <p className="muted" style={{ margin: '0 0 12px' }}>{d.complain_sub}</p>
        <a className="btn primary" href={href(lang, '/complain')}>{d.complain_title}</a>
      </div>
    </div>
  );
}

export function BecomeProviderView({ lang }) {
  const d = dict(lang);
  return (
    <div className="wrap" style={{ paddingTop: 26, paddingBottom: 20, maxWidth: 900 }}>
      <h1 style={{ fontSize: 'clamp(26px, 3.6vw, 36px)' }}>{d.become_title}</h1>
      <p className="muted" style={{ margin: '10px 0 20px', fontSize: 17, maxWidth: 680 }}>{d.become_sub}</p>
      <div className="steps">
        {[1, 2, 3].map((n) => (
          <div key={n} className="card step">
            <div className="step-num">{lang === 'bn' ? toBnDigits(n) : n}</div>
            <p style={{ color: 'var(--ink)', fontWeight: 600 }}>{d[`become_${n}`]}</p>
          </div>
        ))}
      </div>
      <div className="notice" style={{ marginTop: 18 }}>{d.become_note}</div>
    </div>
  );
}

export function AboutView({ lang }) {
  const d = dict(lang);
  return (
    <div className="wrap" style={{ paddingTop: 26, paddingBottom: 20, maxWidth: 820 }}>
      <h1 style={{ fontSize: 'clamp(26px, 3.6vw, 36px)' }}>{d.about_title}</h1>
      <div className="card" style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ margin: 0 }}>{d.about_body_1}</p>
        <p style={{ margin: 0 }}>{d.about_body_2}</p>
        <p style={{ margin: 0, fontWeight: 700, color: 'var(--teal-dark)' }}>{d.about_body_3}</p>
      </div>
      <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <a className="btn primary" href={href(lang, '/')}>{d.back_home}</a>
        <a className="btn" href={href(lang, '/complain')}>{d.nav_complain}</a>
      </div>
    </div>
  );
}

export function ComplainView({ lang, providerSlug }) {
  const d = dict(lang);
  return (
    <div className="wrap" style={{ paddingTop: 26, paddingBottom: 20, maxWidth: 820 }}>
      <h1 style={{ fontSize: 'clamp(26px, 3.6vw, 36px)' }}>{d.complain_title}</h1>
      <p className="muted" style={{ margin: '10px 0 18px', fontSize: 16 }}>{d.complain_sub}</p>
      <ComplaintForm lang={lang} providerSlug={providerSlug || ''} />
    </div>
  );
}

export function NotFoundView({ lang }) {
  const d = dict(lang);
  return (
    <div className="wrap" style={{ paddingTop: 50, paddingBottom: 40, textAlign: 'center' }}>
      <div style={{ fontSize: 56 }} aria-hidden="true">🧱</div>
      <h1 style={{ fontSize: 'clamp(24px, 3.4vw, 34px)', marginTop: 8 }}>{d.not_found_title}</h1>
      <p className="muted" style={{ margin: '10px 0 18px' }}>{d.not_found_body}</p>
      <a className="btn primary" href={href(lang, '/')}>{d.back_home}</a>
    </div>
  );
}
