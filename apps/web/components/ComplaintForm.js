'use client';
import { useState } from 'react';
import { apiPost } from '@/lib/api';
import { t as dict } from '@/lib/i18n';

export default function ComplaintForm({ lang, providerSlug = '' }) {
  const d = dict(lang);
  const [form, setForm] = useState({ name: '', phone: '', booking_ref: '', body: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [ref, setRef] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const local = {};
    if (form.name.trim().length < 2) local.name = 'invalid_length';
    if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/[০-৯]/g, (x) => '০১২৩৪৫৬৭৮৯'.indexOf(x)))) local.phone = 'invalid_phone';
    if (form.body.trim().length < 10) local.body = 'invalid_length';
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    const { status, json } = await apiPost('/public/complaints', { ...form, provider_slug: providerSlug });
    setBusy(false);
    if (status === 201 && json?.ok) setRef(json.data.ref);
    else if (json?.error?.fields) setErrors(json.error.fields);
    else setErrors({ _: 'err_server' });
  }

  if (ref) {
    return (
      <div className="ok-box" role="status">
        <h3>{d.complaint_ok}</h3>
        <div className="ref">{ref}</div>
        <p className="small" style={{ margin: '8px 0 0' }}>
          {lang === 'bn' ? 'আমাদের টিম বিষয়টি দেখে আপনাকে ফোন করবে।' : 'Our team will review this and call you.'}
        </p>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="cf-name">{d.your_name} *</label>
          <input id="cf-name" className="input" value={form.name} onChange={set('name')} maxLength={80} autoComplete="name" />
          {errors.name ? <span className="err">{d.err_name}</span> : null}
        </div>
        <div className="field">
          <label htmlFor="cf-phone">{d.your_phone} *</label>
          <input id="cf-phone" className="input" value={form.phone} onChange={set('phone')} inputMode="tel" placeholder="017XXXXXXXX" maxLength={14} autoComplete="tel" />
          {errors.phone ? <span className="err">{d.err_phone}</span> : null}
        </div>
        <div className="field full">
          <label htmlFor="cf-ref">{d.booking_ref}</label>
          <input id="cf-ref" className="input" value={form.booking_ref} onChange={set('booking_ref')} placeholder="TK-XXXXXX" maxLength={12} />
          {errors.booking_ref ? <span className="err">{d.please_fix}</span> : null}
        </div>
        <div className="field full">
          <label htmlFor="cf-body">{d.complain_body} *</label>
          <textarea id="cf-body" className="textarea" value={form.body} onChange={set('body')} maxLength={1500} />
          {errors.body ? <span className="err">{lang === 'bn' ? 'অন্তত ১০ অক্ষর লিখুন।' : 'Write at least 10 characters.'}</span> : null}
        </div>
      </div>
      {errors._ ? <p style={{ color: 'var(--red)', fontWeight: 700, margin: '10px 0 0' }}>{d.err_server}</p> : null}
      <div style={{ marginTop: 16 }}>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? (lang === 'bn' ? 'পাঠানো হচ্ছে…' : 'Sending…') : d.submit_complaint}
        </button>
      </div>
    </form>
  );
}
