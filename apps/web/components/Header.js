'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { t, href } from '@/lib/i18n';

export default function Header({ lang }) {
  const d = t(lang);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState('dark');
  const pathname = usePathname() || '/';

  // Keep <html lang> in sync with the page language.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Read the saved theme after mount.
  useEffect(() => {
    const saved = document.documentElement.getAttribute('data-theme');
    setTheme(saved === 'light' ? 'light' : 'dark');
  }, []);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('tikadar-theme', next); } catch { /* ignore */ }
  }

  // Language-neutral path (no /en prefix).
  const neutral = lang === 'en' ? (pathname.replace(/^\/en/, '') || '/') : pathname;
  const bnHref = neutral;
  const enHref = '/en' + (neutral === '/' ? '' : neutral);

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
          <a className="btn sm primary" href={href(lang, '/search')}>{d.search_btn}</a>
          <div className="lang-seg" role="group" aria-label="Language">
            <a href={bnHref} hrefLang="bn" lang="bn" className={lang === 'bn' ? 'on' : ''} aria-current={lang === 'bn' ? 'true' : undefined}>বাংলা</a>
            <a href={enHref} hrefLang="en" lang="en" className={lang === 'en' ? 'on' : ''} aria-current={lang === 'en' ? 'true' : undefined}>EN</a>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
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
