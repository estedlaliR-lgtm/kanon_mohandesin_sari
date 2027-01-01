// محل اتصال درگاه پرداخت. هیچ اطلاعات کارت بانکی در این پروژه دریافت یا ذخیره نمی‌شود.
// جریان: POST /me/payments/{id}/start → { redirect_url } → درگاه → بازگشت به
// /member/payments/?return={id} → وضعیت فقط از GET /me/payments/{id} خوانده می‌شود (نه از پارامترهای نشانی).
import { send, load, demoMode, connected } from './api.js';

export const GATEWAY_ENABLED = import.meta.env.VITE_PAYMENT_ENABLED === 'true';

export async function startPayment(id) {
  if (!GATEWAY_ENABLED || demoMode || !connected()) {
    return { kind: 'pending', message: 'پرداخت آنلاین هنوز فعال نیست. هیچ مبلغی کسر نشد و وضعیت این مورد تغییر نکرد.' };
  }
  const res = await send('POST', `/me/payments/${encodeURIComponent(id)}/start`);
  if (!res.ok) return res;
  const url = String(res.data?.redirect_url || '');
  if (!url.startsWith('https://')) return { kind: 'error', message: 'نشانی درگاه از سرور دریافت نشد.' };
  location.assign(url);
  return { kind: 'pending', message: 'در حال انتقال به درگاه…' };
}

export const verifyReturn = (id) => load(`/me/payments/${encodeURIComponent(id)}`);
