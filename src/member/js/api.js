// تنها نقطهٔ اتصال پنل اعضا به بک‌اند. سرور کاربر را از نشست می‌شناسد؛ هیچ شناسهٔ عضوی از مرورگر فرستاده نمی‌شود.
const BASE = (import.meta.env.VITE_MEMBER_API_BASE || '').replace(/\/$/, '');
const DEMO_KEY = 'kanoon-member-demo';

// تا بک‌اند تنظیم نشده، دادهٔ آزمایشیِ برچسب‌دار نمایش داده می‌شود؛ با ?demo=0 خاموش و حالت «آماده اتصال» دیده می‌شود.
export let demoMode = false;
let demo = null;
export async function initApi() {
  if (BASE) return;
  let flag = new URLSearchParams(location.search).get('demo');
  try {
    if (flag !== null) sessionStorage.setItem(DEMO_KEY, flag);
    flag = sessionStorage.getItem(DEMO_KEY);
  } catch { /* ذخیره‌سازی اختیاری است */ }
  demoMode = flag !== '0' && import.meta.env.VITE_MEMBER_DEMO !== 'off';
  if (demoMode) demo = await import('./demo.js');
}
export const connected = () => Boolean(BASE) || demoMode;

async function request(method, path, body) {
  const isForm = body instanceof FormData;
  const headers = { Accept: 'application/json' };
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const csrf = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  if (csrf && method !== 'GET') headers['X-XSRF-TOKEN'] = decodeURIComponent(csrf[1]);
  const res = await fetch(new URL(BASE + path, location.origin), { method, headers, credentials: 'include', body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  let data = null;
  if (res.status !== 204) { try { data = await res.json(); } catch { if (res.ok) throw new Error('پاسخ سرور قابل خواندن نیست.'); } }
  if (!res.ok) {
    if (res.status === 401) throw new Error('نشست شما معتبر نیست؛ دوباره وارد شوید.');
    if (res.status === 403) throw new Error('اجازهٔ دسترسی به این مورد را ندارید.');
    throw new Error(data?.message || `خطای سرور (${res.status})`);
  }
  return data;
}

/** خواندن: { state: 'disconnected' | 'ready' | 'error', data, message } */
export async function load(path) {
  if (!connected()) return { state: 'disconnected', data: null };
  try {
    const data = demo ? demo.handle('GET', path) : await request('GET', path);
    return { state: 'ready', data };
  } catch (e) { return { state: 'error', data: null, message: e.message }; }
}

/** نوشتن: { ok, kind: 'success' | 'pending' | 'error', message, data } */
export async function send(method, path, body) {
  if (demo) {
    try {
      const data = demo.handle(method, path, body);
      return { ok: true, kind: 'pending', message: 'نمایشی: فقط در همین برگهٔ مرورگر ثبت شد و به سرور ارسال نشد.', data };
    } catch (e) { return { ok: false, kind: 'error', message: e.message }; }
  }
  if (!BASE) return { ok: false, kind: 'pending', message: 'آماده اتصال: بک‌اند متصل نیست و هیچ تغییری ذخیره نشد.' };
  try {
    const data = await request(method, path, body);
    return { ok: true, kind: 'success', message: 'با موفقیت انجام شد.', data };
  } catch (e) { return { ok: false, kind: 'error', message: e.message }; }
}
