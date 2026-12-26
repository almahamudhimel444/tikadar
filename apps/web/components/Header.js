'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { t, href } from '@/lib/i18n';

export default function Header({ lang }) {
  const d = t(lang);
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || '/';
  const other = lang === 'bn' ? 'en' : 'bn';
  let base = pathname;
  if (other === 'bn') base = pathname === '/en' ? '/' : pathname.replace(/^\/en/, '') || '/';
  else base = pathname === '/' ? '' : pathname;
  const switchHref = other === 'en' ? '/en' + (base === '/' ? '' : base) : base === '' ? '/' : base;

  const links = [
    [href(lang, '/'), d.nav_home],
    [href(lang, '/compare'), d.nav_materials],
    [href(lang, '/how-it-works'), d.nav_how],
    [href(lang, '/trust'), d.nav_trust],
    [href(lang, '/become-a-provider'), d.nav_provider],
  ];

  return (
    <header className="site-header">
      <div className="wrap hdr">
        <a className="logo" href={href(lang, '/')} aria-label={d.brand}>
          <span className="logo-mark" aria-hidden="true">ঠি</span>
          <span>
            {d.brand}
            <small>{d.brandSub}</small>
          </span>
        </a>
        <nav className={`nav${open ? ' open' : ''}`} onClick={() => setOpen(false)} aria-label="Main">
          {links.map(([h, label]) => (
            <a key={h} href={h}>{label}</a>
          ))}
        </nav>
        <div className="hdr-right">
          <a className="lang-btn" href={switchHref} hrefLang={other} lang={other}>{d.lang_switch}</a>
          <button
            type="button"
            className="btn sm nav-toggle"
            aria-expanded={open}
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  );
}
