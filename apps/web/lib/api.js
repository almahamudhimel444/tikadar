const API_BASE = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';

export async function apiGet(path) {
  try {
    const res = await fetch(`${API_BASE}/api/v1${path}`, { cache: 'no-store' });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || json.ok === false) return null;
    return json.data;
  } catch {
    return null;
  }
}

export async function apiPost(path, body) {
  try {
    const res = await fetch(`${API_BASE}/api/v1${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, json };
  } catch {
    return { status: 0, json: null };
  }
}

export { API_BASE };
