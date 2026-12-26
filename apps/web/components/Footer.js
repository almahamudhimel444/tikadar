import { t, href } from '@/lib/i18n';

export default function Footer({ lang }) {
  const d = t(lang);
  const year = new Date().toLocaleDateString('en-US', { timeZone: 'Asia/Dhaka', year: 'numeric' });
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <div className="foot-brand">
              <span className="logo-mark" aria-hidden="true">ঠি</span>
              {d.brand} <span className="muted" style={{ fontWeight: 500, fontSize: 14 }}>· {d.brandSub}</span>
            </div>
            <p>{d.footer_about}</p>
            <span className="under-badge">{d.under}</span>
          </div>
          <div>
            <h4>{d.footer_links}</h4>
            <a href={href(lang, '/compare')}>{d.nav_materials}</a>
            <a href={href(lang, '/how-it-works')}>{d.nav_how}</a>
            <a href={href(lang, '/trust')}>{d.nav_trust}</a>
            <a href={href(lang, '/become-a-provider')}>{d.nav_provider}</a>
            <a href={href(lang, '/about')}>{d.nav_about}</a>
          </div>
          <div>
            <h4>{d.footer_contact}</h4>
            <a href={href(lang, '/complain')}>{d.nav_complain}</a>
            <a href={href(lang, '/about')}>{d.nav_about}</a>
          </div>
        </div>
        <div className="foot-bottom">
          <span>© {year} {d.brand} · {d.brandSub}. {d.footer_rights}</span>
          <span>{d.under}</span>
        </div>
      </div>
    </footer>
  );
}
