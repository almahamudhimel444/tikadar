'use client';
import { useRouter } from 'next/navigation';
import { t as dict, pick, href, groupByDivision } from '@/lib/i18n';

export default function CompareFilters({ lang, materials, districts, material = '', district = '', area = '', fixedMaterial = false }) {
  const d = dict(lang);
  const router = useRouter();
  const selectedDistrict = districts.find((x) => x.slug === district);

  function go(next) {
    const state = { material, district, area, ...next };
    const qs = new URLSearchParams();
    if (state.material) qs.set('material', state.material);
    if (state.district) qs.set('district', state.district);
    if (state.area) qs.set('area', state.area);
    if (fixedMaterial) {
      const base = `/${state.district || 'rajshahi'}/prices/${state.material}`;
      const onlyArea = new URLSearchParams();
      if (state.area) onlyArea.set('area', state.area);
      const q = onlyArea.toString();
      router.push(href(lang, base + (q ? '?' + q : '')));
    } else {
      const q = qs.toString();
      router.push(href(lang, '/compare' + (q ? '?' + q : '')));
    }
  }

  return (
    <div className="filters">
      {!fixedMaterial && (
        <div className="field">
          <label htmlFor="cf-mat">{d.material}</label>
          <select id="cf-mat" className="select" value={material} onChange={(e) => go({ material: e.target.value, area: '' })}>
            <option value="">{d.all_materials}</option>
            {materials.map((m) => (
              <option key={m.slug} value={m.slug}>{pick(lang, m, 'name')} ({lang === 'bn' ? m.unit_bn : m.unit_en})</option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="cf-dist">{d.search_district}</label>
        <select id="cf-dist" className="select" value={district} onChange={(e) => go({ district: e.target.value, area: '' })}>
          <option value="">{d.all_districts}</option>
          {groupByDivision(districts).map((g) => (
            <optgroup key={g.key} label={pick(lang, g, 'division')}>
              {g.districts.map((x) => <option key={x.slug} value={x.slug}>{pick(lang, x, 'name')}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="cf-area">{d.your_area}</label>
        <select id="cf-area" className="select" value={area} onChange={(e) => go({ area: e.target.value })}>
          <option value="">{d.all_areas}</option>
          {(selectedDistrict?.areas || []).map((a) => <option key={a.slug} value={a.slug}>{pick(lang, a, 'name')}</option>)}
        </select>
      </div>
    </div>
  );
}
