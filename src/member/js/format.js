import { fa, shortDate, dateTime, today, fromISO, toISO } from '../../admin/js/jalali.js';
export { fa, shortDate, dateTime };

// کلیدها با STATUS پنل مدیریت هماهنگ‌اند (بخش ۱۷ سند)؛ فقط برچسب‌ها از دید عضو است.
export const LABELS = {
  membership: { pending: 'در انتظار بررسی', active: 'فعال', inactive: 'غیرفعال', suspended: 'تعلیق‌شده', expired: 'منقضی‌شده', needs_documents: 'نیازمند تکمیل مدارک' },
  request: { new: 'ثبت‌شده', reviewing: 'در حال بررسی', needs_documents: 'نیازمند اصلاح اطلاعات', approved: 'تأییدشده', rejected: 'ردشده', closed: 'بسته‌شده' },
  requestType: { membership: 'عضویت یا تمدید عضویت', card: 'صدور یا اصلاح کارت عضویت', certificate: 'گواهی و معرفی‌نامه', correction: 'اصلاح اطلاعات شخصی', support: 'پشتیبانی و سایر امور' },
  payment: { paid: 'پرداخت‌شده', pending: 'در انتظار پرداخت', failed: 'ناموفق', cancelled: 'لغوشده', verifying: 'در حال بررسی' },
  registration: { registered: 'ثبت‌نام‌شده', awaiting_approval: 'در انتظار تأیید', awaiting_payment: 'در انتظار پرداخت', approved: 'تأییدشده', cancelled: 'لغوشده', completed: 'تکمیل‌شده' },
  document: { uploaded: 'بارگذاری‌شده', reviewing: 'در انتظار بررسی', approved: 'تأییدشده', needs_fix: 'نیازمند اصلاح', rejected: 'ردشده' },
  documentType: { national_card: 'کارت ملی', degree: 'مدرک تحصیلی', photo: 'عکس پرسنلی', license: 'پروانه یا گواهی حرفه‌ای', other: 'سایر' },
  message: { new: 'ارسال‌شده', read: 'دریافت‌شده', following: 'در حال بررسی', answered: 'پاسخ‌داده‌شده', archived: 'بسته‌شده' },
  department: { membership: 'امور عضویت', finance: 'امور مالی', education: 'آموزش', events: 'رویدادها', support: 'پشتیبانی' },
  degree: { associate: 'کاردانی', bachelor: 'کارشناسی', master: 'کارشناسی ارشد', phd: 'دکتری' },
  notification: { request: 'درخواست', document: 'مدارک', membership: 'اعتبار عضویت', payment: 'پرداخت', course: 'دوره', event: 'رویداد', change: 'تغییر برنامه', message: 'پیام', announcement: 'اطلاعیه کانون' },
};
export const label = (group, key) => LABELS[group]?.[key] || key || '—';
export const options = (group) => Object.entries(LABELS[group]).map(([value, text]) => ({ value, label: text }));
const TONES = { active: 'good', approved: 'good', paid: 'good', answered: 'good', completed: 'good', registered: 'good',
  pending: 'warn', reviewing: 'warn', following: 'warn', needs_documents: 'warn', needs_fix: 'warn', awaiting_payment: 'warn', awaiting_approval: 'warn', verifying: 'warn',
  rejected: 'bad', failed: 'bad', expired: 'bad', suspended: 'bad', inactive: 'bad' };
export const tone = (key) => `tone-${TONES[key] || 'plain'}`;

export const toman = (n) => (n == null ? '—' : n === 0 ? 'رایگان' : `${fa(n)} تومان`);
export const size = (b) => (b == null ? '—' : b < 1048576 ? `${fa(Math.ceil(b / 1024))} کیلوبایت` : `${fa(Math.round(b / 104857.6) / 10)} مگابایت`);
export const faDigits = (s) => String(s ?? '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
export const todayISO = () => toISO(today());
export const daysUntil = (iso) => (iso ? Math.round((fromISO(iso) - today()) / 86400000) : null);
/** عضویت فعالی که تاریخش گذشته، منقضی نمایش داده می‌شود. */
export const membershipStatus = (m) => (!m ? '' : m.status === 'active' && m.expires_at && m.expires_at < todayISO() ? 'expired' : m.status);
// فقط نشانی‌های هم‌مبدأ یا https از دادهٔ سرور پذیرفته می‌شوند.
export const safeUrl = (u) => (typeof u === 'string' && /^(https:\/\/|\/(?!\/))/.test(u) ? u : null);
export const safeImg = (u) => (typeof u === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(u) ? u : safeUrl(u));
export const panelHref = (u) => (typeof u === 'string' && u.startsWith('/member/') ? u : null);

export const FILE_RULES = { max: 5 * 1024 * 1024, types: ['application/pdf', 'image/jpeg', 'image/png'], accept: '.pdf,.jpg,.jpeg,.png' };
export function fileError(files) {
  if ((files || []).length > 3) return 'حداکثر ۳ فایل انتخاب کنید.';
  for (const f of files || []) {
    if (!FILE_RULES.types.includes(f.type)) return `نوع فایل «${f.name}» مجاز نیست؛ فقط PDF، JPG یا PNG.`;
    if (f.size > FILE_RULES.max) return `حجم «${f.name}» بیش از ۵ مگابایت است.`;
  }
  return '';
}
