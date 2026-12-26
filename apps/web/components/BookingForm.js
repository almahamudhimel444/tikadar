'use client';
import { useMemo, useState } from 'react';
import { apiPost } from '@/lib/api';
import { t as dict, pick, href, groupByDivision } from '@/lib/i18n';
import { money, niceDate } from '@/lib/format';

export default function BookingForm({ lang, provider, categories, services, districts, defaultDistrict }) {
  const d = dict(lang);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  const [form, setForm] = useState({
    category_slug: categories[0]?.slug || '',
    service_id: '',
    customer_name: '',
    customer_phone: '',
    district_slug: defaultDistrict || districts[0]?.slug || '',
    area_slug: '',
    address: '',
    preferred_date: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const district = districts.find((x) => x.slug === form.district_slug);
  const cat = categories.find((c) => c.slug === form.category_slug);
  const catServices = useMemo(
    () => services.filter((s) => !cat || s.category_id === cat.category_id || !s.category_id),
    [services, cat]
  );
  const filteredServices = useMemo(() => {
    if (!cat) return services;
    const byCat = services.filter((s) => s.category_slug === cat.slug);
    return byCat.length ? byCat : services;
  }, [services, cat]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const errText = (code) => {
    if (code === 'in_past' || code === 'invalid_date') return d.err_date;
    if (code === 'invalid_phone') return d.err_phone;
    if (code === 'invalid_length' || code === 'too_long') return d.err_desc;
    return d.please_fix;
  };

  async function submit(e) {
    e.preventDefault();
    const local = {};
    if (form.customer_name.trim().length < 2) local.customer_name = 'invalid_length';
    if (!/^01[3-9]\d{8}$/.test(form.customer_phone.replace(/[০-৯]/g, (x) => '০১২৩৪৫৬৭৮৯'.indexOf(x)))) local.customer_phone = 'invalid_phone';
    if (form.description.trim().length < 5) local.description = 'invalid_length';
    if (!form.preferred_date || form.preferred_date < today) local.preferred_date = 'in_past';
    if (!form.area_slug) local.area_slug = 'required';
    setErrors(local);
    if (Object.keys(local).length) return;

    setBusy(true);
    const { status, json } = await apiPost('/public/bookings', { ...form, provider_slug: provider.slug });
    setBusy(false);
    if (status === 201 && json?.ok) {
      setResult(json.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (json?.error?.fields && Object.keys(json.error.fields).length) {
      setErrors(Object.fromEntries(Object.entries(json.error.fields).map(([k, v]) => [k, v])));
    } else {
      setErrors({ _: 'err_server' });
    }
  }

  if (result) {
    return (
      <div className="ok-box" role="status">
        <h3>{d.booking_ok_title}</h3>
        <p style={{ margin: '8px 0 2px' }}>{d.booking_ok_body}</p>
        <div className="ref">{result.ref}</div>
        <p className="small" style={{ margin: '10px 0' }}>{d.booking_ok_note}</p>
        <div className="kv"><span>{d.seller}</span><b>{result.provider.name}</b></div>
        <div className="kv"><span>{d.date}</span><b>{niceDate(result.preferred_date, lang)}</b></div>
        {result.visit_charge_paisa > 0 ? (
          <div className="kv"><span>{d.visit_charge}</span><b>{money(result.visit_charge_paisa, lang)}</b></div>
        ) : null}
        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          <a className="btn primary" href={`tel:${result.provider.phone}`}>📞 {d.call} {result.provider.name}</a>
          <button type="button" className="btn" onClick={() => { setResult(null); setForm((f) => ({ ...f, description: '', preferred_date: '', service_id: '' })); }}>
            {d.booking_more}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="bf-cat">{d.service}</label>
          <select id="bf-cat" className="select" value={form.category_slug} onChange={(e) => setForm((f) => ({ ...f, category_slug: e.target.value, service_id: '' }))}>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{pick(lang, c, 'name')}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bf-svc">{d.service_optional}</label>
          <select id="bf-svc" className="select" value={form.service_id} onChange={set('service_id')}>
            <option value="">—</option>
            {filteredServices.map((s) => (
              <option key={s.id} value={s.id}>
                {pick(lang, s, 'name')} — {money(s.price_paisa, lang)}/{lang === 'bn' ? s.unit_bn : s.unit_en}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bf-name">{d.your_name} *</label>
          <input id="bf-name" className="input" value={form.customer_name} onChange={set('customer_name')} autoComplete="name" maxLength={80} />
          {errors.customer_name ? <span className="err">{d.err_name}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="bf-phone">{d.your_phone} *</label>
          <input id="bf-phone" className="input" value={form.customer_phone} onChange={set('customer_phone')} inputMode="tel" placeholder="017XXXXXXXX" autoComplete="tel" maxLength={14} />
          {errors.customer_phone ? <span className="err">{errText(errors.customer_phone)}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="bf-dist">{d.search_district} *</label>
          <select id="bf-dist" className="select" value={form.district_slug} onChange={(e) => setForm((f) => ({ ...f, district_slug: e.target.value, area_slug: '' }))}>
            {groupByDivision(districts).map((g) => (
              <optgroup key={g.key} label={pick(lang, g, 'division')}>
                {g.districts.map((x) => <option key={x.slug} value={x.slug}>{pick(lang, x, 'name')}</option>)}
              </optgroup>
            ))}
          </select>
          {errors.district_slug ? <span className="err">{d.err_server}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="bf-area">{d.in_area} *</label>
          <select id="bf-area" className="select" value={form.area_slug} onChange={set('area_slug')}>
            <option value="">{d.any_area}</option>
            {(district?.areas || []).map((a) => <option key={a.slug} value={a.slug}>{pick(lang, a, 'name')}</option>)}
          </select>
          {errors.area_slug ? <span className="err">{d.please_fix}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="bf-date">{d.date} *</label>
          <input id="bf-date" type="date" className="input" value={form.preferred_date} min={today} onChange={set('preferred_date')} />
          {errors.preferred_date ? <span className="err">{errText(errors.preferred_date)}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="bf-addr">{d.address}</label>
          <input id="bf-addr" className="input" value={form.address} onChange={set('address')} maxLength={300} placeholder={d.address_ph} autoComplete="street-address" />
        </div>
        <div className="field full">
          <label htmlFor="bf-desc">{d.desc} *</label>
          <textarea id="bf-desc" className="textarea" value={form.description} onChange={set('description')} maxLength={800} placeholder={d.desc_ph} />
          {errors.description ? <span className="err">{errText(errors.description)}</span> : null}
        </div>
      </div>
      {cat && cat.visit_charge_paisa > 0 ? (
        <p className="small muted" style={{ margin: '12px 0 0' }}>
          {d.visit_charge}: <b>{money(cat.visit_charge_paisa, lang)}</b> — {lang === 'bn' ? 'কাজ নিলে বিল থেকে বাদ যাবে।' : 'deducted from the bill if you take the work.'}
        </p>
      ) : null}
      {errors._ ? <p className="err" style={{ color: 'var(--red)', fontWeight: 700, margin: '10px 0 0' }}>{d.err_server}</p> : null}
      <div style={{ marginTop: 16 }}>
        <button type="submit" className="btn primary block" disabled={busy}>
          {busy ? (lang === 'bn' ? 'পাঠানো হচ্ছে…' : 'Sending…') : d.submit_booking}
        </button>
      </div>
      <p className="tiny muted" style={{ margin: '10px 0 0' }}>
        {lang === 'bn' ? 'প্ল্যাটফর্ম আপনার টাকা নেয় না। টাকা সরাসরি ঠিকাদারকে দেবেন।' : 'The platform does not take your money. You pay the provider directly.'}
      </p>
    </form>
  );
}
