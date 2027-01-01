// دادهٔ آزمایشی — فقط محیط توسعه (?demo=1). همهٔ مقادیر برچسب «آزمایشی» دارند.
import { today, addDays, toISO } from './jalali.js';
const d = (n) => toISO(addDays(today(), n));
const rows = (n, make) => Array.from({ length: n }, (_, i) => ({ id: i + 1, ...make(i) }));
const pick = (a, i) => a[i % a.length];
const who = (i) => `کاربر آزمایشی ${new Intl.NumberFormat('fa-IR').format(i + 1)}`;
const DB = {
  '/members': rows(23, (i) => ({ name: who(i), membership_no: `TEST-${100 + i}`, mobile: '---', joined_at: d(-i * 9), created_at: d(-i * 9), status: pick(['active', 'active', 'inactive', 'suspended'], i), field: 'آزمایشی' })),
  '/membership-requests': rows(6, (i) => ({ name: who(i), created_at: d(-i), type: 'عضویت جدید (آزمایشی)', status: pick(['new', 'reviewing', 'approved', 'rejected'], i) })),
  '/posts': rows(7, (i) => ({ title: `مطلب آزمایشی ${i + 1}`, category: 'آزمایشی', author: 'آزمایشی', publish_date: d(-i * 3), status: pick(['published', 'draft', 'pending'], i) })),
  '/events': rows(5, (i) => ({ title: `رویداد آزمایشی ${i + 1}`, start_date: d(i * 3 - 3), start_time: '10:00', location: 'محل آزمایشی', registrations_count: i * 4, capacity: 40, status: pick(['published', 'registering', 'held'], i) })),
  '/messages': rows(8, (i) => ({ name: who(i), contact: '---', subject: `پیام آزمایشی ${i + 1}`, body: 'متن آزمایشی', created_at: d(-i), status: pick(['new', 'read', 'answered', 'new'], i), source: 'contact' })),
  '/activities': rows(6, (i) => ({ actor: 'مدیر آزمایشی', action: pick(['ویرایش مطلب (آزمایشی)', 'ایجاد رویداد (آزمایشی)'], i), target: 'آزمایشی', created_at: d(-i) })),
  '/media': rows(6, (i) => ({ name: pick(['تصویر-آزمایشی.png', 'سند-آزمایشی.pdf'], i), type: pick(['image/png', 'application/pdf'], i), size: 120000 * (i + 1), created_at: d(-i), url: pick(['/pwa-icons/icon-192.png', '#'], i) })),
};
const STATS = { members_total: { value: 23, previous: 20 }, members_active: 12, members_inactive: 11, requests_pending: { value: 2 }, members_new: { value: 4, previous: 5 }, content_published: { value: 3 }, content_drafts: 2, content_scheduled: 0, events_upcoming: { value: 3 }, event_registrations: 40, messages_unread: { value: 4 } };
export function get(path, params = {}) {
  if (path === '/me') return { name: 'مدیر آزمایشی' };
  if (path === '/dashboard/stats') return STATS;
  if (path === '/dashboard/charts') {
    const n = Number(params.range || 6);
    const labels = Array.from({ length: n }, (_, i) => d(-(n - 1 - i) * 30));
    const s = (k) => labels.map((_, i) => ((i * k) % 9) + 2);
    return { members: { labels, series: [s(3), s(5)] }, content: { labels, series: [s(4)] }, events: { labels, series: [s(2)] }, requests: { series: [2, 1, 1] } };
  }
  if (path.startsWith('/reports/')) return { labels: ['۱', '۲', '۳'], values: [4, 7, 5], columns: ['بازه آزمایشی', 'تعداد'], rows: [['۱', 4], ['۲', 7], ['۳', 5]] };
  const one = path.match(/^(\/[\w-]+)\/(\d+)$/);
  if (one && DB[one[1]]) return DB[one[1]].find((r) => r.id === Number(one[2])) || {};
  let items = [...(DB[path] || [])];
  if (params.status) items = items.filter((r) => r.status === params.status);
  if (params.view === 'inactive') items = items.filter((r) => r.status !== 'active');
  if (params.view === 'new') items = items.filter((r) => r.joined_at >= d(-30));
  if (params.view === 'past') items = items.filter((r) => r.start_date < d(0));
  if (params.q) items = items.filter((r) => Object.values(r).join(' ').includes(params.q));
  if (params.sort) items.sort((a, b) => String(a[params.sort]).localeCompare(String(b[params.sort]), 'fa', { numeric: true }) * (params.dir === 'desc' ? -1 : 1));
  const per = Number(params.per_page || 10); const page = Number(params.page || 1);
  return { total: items.length, items: items.slice((page - 1) * per, page * per) };
}
