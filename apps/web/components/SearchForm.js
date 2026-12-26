import { t as dict, pick, href, groupByDivision } from '@/lib/i18n';

export default function SearchForm({ lang, locations = [], q = '', district = '', compact = false }) {
  const d = dict(lang);
  return (
    <form className={compact ? 'search-compact' : 'search-card'} action={href(lang, '/search')} method="get" role="search">
      <div className="search-row">
        <div className="search-loc">
          <span aria-hidden="true">📍</span>
          <select name="district" className="select" defaultValue={district} aria-label={d.search_district}>
            <option value="">{d.all_districts}</option>
            {groupByDivision(locations).map((g) => (
              <optgroup key={g.key} label={pick(lang, g, 'division')}>
                {g.districts.map((x) => (
                  <option key={x.slug} value={x.slug}>{pick(lang, x, 'name')}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <input
          id="sf-q"
          name="q"
          className="input"
          defaultValue={q}
          placeholder={d.search_ph}
          aria-label={d.search_label}
          maxLength={60}
        />
        <button type="submit" className="btn primary">🔍 {d.search_btn}</button>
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
            <a key={term} className="chip" href={href(lang, `/search?q=${encodeURIComponent(lang === 'bn' ? label : term.replace('-', ' '))}`)}>{label}</a>
          ))}
        </div>
      )}
    </form>
  );
}
