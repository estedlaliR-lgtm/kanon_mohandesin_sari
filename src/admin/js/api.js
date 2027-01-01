// تنها نقطهٔ اتصال به بک‌اند. تا VITE_ADMIN_API_BASE تنظیم نشده، هیچ عملیاتی «موفق» گزارش نمی‌شود.
const BASE = (import.meta.env.VITE_ADMIN_API_BASE || '').replace(/\/$/, '');

// حالت دادهٔ آزمایشی فقط در محیط توسعه (npm run dev) و با ?demo=1 ؛ از Build حذف می‌شود.
let mock = null;
export let demoMode = false;
export async function initApi() {
  if (import.meta.env.DEV) {
    const flag = new URLSearchParams(location.search).get('demo');
    try {
      if (flag !== null) sessionStorage.setItem('kanoon-admin-demo', flag);
      demoMode = sessionStorage.getItem('kanoon-admin-demo') === '1';
    } catch { demoMode = flag === '1'; }
    if (demoMode) mock = await import('./mock.js');
  }
}
export const connected = () => Boolean(BASE) || demoMode;

async function request(method, path, { params, body } = {}) {
  const url = new URL(BASE + path, location.origin);
  Object.entries(params || {}).forEach(([k, v]) => { if (v !== '' && v != null) url.searchParams.set(k, v); });
  const isForm = body instanceof FormData;
  const headers = { Accept: 'application/json' };
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const csrf = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  if (csrf && method !== 'GET') headers['X-XSRF-TOKEN'] = decodeURIComponent(csrf[1]);
  const res = await fetch(url, { method, headers, credentials: 'include', body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  let data = null;
  if (res.status !== 204) { try { data = await res.json(); } catch { if (res.ok) throw new Error('پاسخ سرور قابل خواندن نیست.'); } }
  if (!res.ok) {
    if (res.status === 401) throw new Error('نشست شما معتبر نیست؛ دوباره وارد شوید.');
    if (res.status === 403) throw new Error('مجوز انجام این کار را ندارید.');
    throw new Error(data?.message || `خطای سرور (${res.status})`);
  }
  return data;
}

/** خواندن: { state: 'disconnected' | 'ready' | 'error', data, message } */
export async function load(path, params) {
  if (!connected()) return { state: 'disconnected', data: null };
  try {
    const data = mock ? mock.get(path, params) : await request('GET', path, { params });
    return { state: 'ready', data };
  } catch (e) { return { state: 'error', data: null, message: e.message }; }
}

/** نوشتن: { ok, kind: 'success' | 'pending' | 'error', message, data } */
export async function send(method, path, body) {
  if (demoMode) return { ok: false, kind: 'pending', message: 'دادهٔ آزمایشی: هیچ تغییری ذخیره نشد.' };
  if (!BASE) return { ok: false, kind: 'pending', message: 'آماده اتصال: بک‌اند متصل نیست و هیچ تغییری ذخیره نشد.' };
  try {
    const data = await request(method, path, { body });
    return { ok: true, kind: 'success', message: 'عملیات با موفقیت انجام شد.', data };
  } catch (e) { return { ok: false, kind: 'error', message: e.message }; }
}
