import { t as dict, pick, href } from '@/lib/i18n';

export default function SearchForm({ lang, locations = [], q = '', district = '', compact = false }) {
  const d = dict(lang);
  return (
    <form className={compact ? '' : 'search-card'} action={href(lang, '/search')} method="get" role="search">
      {!compact && <label htmlFor="sf-q">{d.search_label}</label>}
      <div className="search-row">
        <input
          id="sf-q"
          name="q"
          className="input"
          defaultValue={q}
          placeholder={d.search_ph}
          aria-label={d.search_label}
          maxLength={60}
        />
        <select name="district" className="select" defaultValue={district} aria-label={d.search_district}>
          <option value="">{d.all_districts}</option>
          {locations.map((x) => (
            <option key={x.slug} value={x.slug}>{pick(lang, x, 'name')}</option>
          ))}
        </select>
      </div>
      <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" className="btn primary" style={{ flex: 1 }}>🔍 {d.search_btn}</button>
      </div>
      {!compact && (
        <div className="search-hint">
          {[
            ['AC সার্ভিস', 'ac-service'],
            ['টাইলস', 'tiles'],
            ['রড', 'rod'],
            ['ইলেকট্রিশিয়ান', 'electrician'],
            ['প্লাম্বার', 'plumbing'],
          ].map(([label, term]) => (
            <a key={term} className="chip" href={href(lang, `/search?q=${encodeURIComponent(lang === 'bn' ? label : term.replace('-', ' '))}${lang === 'bn' ? '' : ''}`)}>{label}</a>
          ))}
        </div>
      )}
    </form>
  );
}
