// مدیریت یکپارچهٔ تاریخ: ذخیره/ارسال به‌صورت ISO میلادی، نمایش همیشه شمسی (منطقهٔ زمانی تهران).
const TZ = 'Asia/Tehran';
const DAY = 86400000;
const partsFmt = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
const fmt = (o) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'UTC', ...o });
const longF = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthF = fmt({ month: 'long' });
const numF = new Intl.NumberFormat('fa-IR', { useGrouping: false });

export const fa = (n) => new Intl.NumberFormat('fa-IR').format(n);
export const toLatinDigits = (v) => String(v).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

// یک «روز» را با Date ساعت ۱۲ UTC نمایش می‌دهیم تا اختلاف منطقهٔ زمانی روز را جابه‌جا نکند.
export function today() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return new Date(`${p}T12:00:00Z`);
}
export const fromISO = (iso) => {
  if (!iso) return null;
  const s = String(iso);
  const day = s.length === 10 ? s : new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(s));
  return new Date(`${day}T12:00:00Z`);
};
export const toISO = (d) => d.toISOString().slice(0, 10);
export const addDays = (d, n) => new Date(d.getTime() + n * DAY);
export function parts(d) {
  const o = {};
  for (const p of partsFmt.formatToParts(d)) if (['year', 'month', 'day'].includes(p.type)) o[p.type] = Number(p.value);
  return o;
}
export const monthStart = (d) => addDays(d, 1 - parts(d).day);
export function monthDays(d) {
  const start = monthStart(d);
  const m = parts(start).month;
  const days = [];
  for (let i = 0; i < 32 && parts(addDays(start, i)).month === m; i += 1) days.push(addDays(start, i));
  return days;
}
export const monthName = (d) => monthF.format(d);
export const monthLabel = (d) => `${monthF.format(d)} ${numF.format(parts(d).year)}`;
export function longDate(d) {
  const p = Object.fromEntries(longF.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.weekday}، ${p.day} ${p.month} ${p.year}`;
}
export function shortDate(iso) {
  const d = fromISO(iso);
  if (!d || Number.isNaN(d.getTime())) return '—';
  const p = parts(d);
  return toFaPad(p.year) + '/' + toFaPad(p.month, 2) + '/' + toFaPad(p.day, 2);
}
const toFaPad = (n, len = 1) => String(n).padStart(len, '0').replace(/\d/g, (x) => '۰۱۲۳۴۵۶۷۸۹'[x]);

/** «۱۴۰۵/۱۰/۰۲» → '2026-12-23' ؛ تاریخ نامعتبر → null */
export function parseJalali(text) {
  const m = toLatinDigits(text).trim().match(/^(1[34]\d\d)[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!m) return null;
  const [y, mo, da] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  let d = new Date(Date.UTC(y + 621, 2, 21, 12));
  d = addDays(d, (mo <= 7 ? (mo - 1) * 31 : (mo - 1) * 30 + 6) + da - 1);
  for (let off = -3; off <= 3; off += 1) {
    const c = addDays(d, off);
    const p = parts(c);
    if (p.year === y && p.month === mo && p.day === da) return toISO(c);
  }
  return null;
}
export function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(new Date()));
  if (h >= 5 && h < 12) return 'صبح بخیر';
  if (h >= 12 && h < 17) return 'روز بخیر';
  if (h >= 17 && h < 21) return 'عصر بخیر';
  return 'شب بخیر';
}
export const clockTime = () => new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ }).format(new Date());
export const dateTime = (iso) => {
  if (!iso) return '—';
  const t = String(iso).length > 10 ? new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ }).format(new Date(iso)) : '';
  return shortDate(iso) + (t ? ` — ${t}` : '');
};
