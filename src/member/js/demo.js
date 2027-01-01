// بک‌اند آزمایشیِ داخل مرورگر. همهٔ مقادیر ساختگی و برچسب‌دارند و با بستن برگه پاک می‌شوند.
// مسیرها دقیقاً همان قرارداد API هستند تا جایگزینی با سرور بدون تغییر صفحه‌ها انجام شود.
import { today, addDays, toISO } from '../../admin/js/jalali.js';

const d = (n) => toISO(addDays(today(), n));
const KEY = 'kanoon-member-demo-db';

const seed = () => ({
  day: d(0), seq: 100,
  profile: { first_name: 'عضو', last_name: 'آزمایشی', national_id: '**********', birth_date: null, mobile: '09000000000', email: 'test@example.com', address: 'نشانی آزمایشی',
    degree: 'bachelor', field: 'رشتهٔ آزمایشی', specialty: 'گرایش آزمایشی', job_title: 'عنوان شغلی آزمایشی', workplace: 'محل کار آزمایشی', skills: '', avatar_url: '' },
  membership: { number: 'TEST-1001', type: 'عضویت پیوسته (آزمایشی)', status: 'active', started_at: d(-340), expires_at: d(25),
    renewals: [{ date: d(-340), expires_at: d(25), note: 'سابقهٔ آزمایشی' }] },
  requests: [
    { id: 1, type: 'certificate', title: 'درخواست معرفی‌نامه (آزمایشی)', body: 'متن آزمایشی', created_at: d(-6), updated_at: d(-2), status: 'reviewing', reply: '', attachments: [] },
    { id: 2, type: 'correction', title: 'اصلاح نشانی (آزمایشی)', body: 'متن آزمایشی', created_at: d(-15), updated_at: d(-9), status: 'needs_documents', reply: 'پاسخ آزمایشی: لطفاً شرح درخواست را کامل کنید.', attachments: [] },
    { id: 3, type: 'card', title: 'صدور کارت (آزمایشی)', body: 'متن آزمایشی', created_at: d(-90), updated_at: d(-70), status: 'approved', reply: 'پاسخ آزمایشی.', attachments: [] },
  ],
  payments: [
    { id: 1, title: 'حق عضویت سال آینده (آزمایشی)', amount: 1500000, date: null, due_date: d(25), status: 'pending', ref: '', kind: 'membership' },
    { id: 2, title: 'حق عضویت دورهٔ جاری (نمونه)', amount: 1200000, date: d(-340), status: 'paid', ref: 'TEST-REF-1', kind: 'membership' },
    { id: 3, title: 'ثبت‌نام دوره (آزمایشی)', amount: 800000, date: d(-40), status: 'failed', ref: '', kind: 'course' },
  ],
  courses: [
    { id: 1, title: 'دورهٔ آزمایشی مقررات ملی', description: 'توضیحات آزمایشی دوره.', teacher: 'مدرس آزمایشی', start_date: d(12), time: '16:00', location: 'سالن آزمایشی', capacity: 30, remaining: 8, fee: 0, deadline: d(8), conditions: 'ویژهٔ اعضای فعال', members_only: true, cancellable: true },
    { id: 2, title: 'دورهٔ آزمایشی نرم‌افزار تخصصی', description: 'توضیحات آزمایشی دوره.', teacher: 'مدرس آزمایشی', start_date: d(20), time: '09:00', location: 'برخط', capacity: 25, remaining: 3, fee: 800000, deadline: d(15), conditions: 'ویژهٔ اعضای فعال', members_only: true, cancellable: true },
    { id: 3, title: 'دورهٔ آزمایشی تکمیل‌ظرفیت', description: 'توضیحات آزمایشی دوره.', teacher: '', start_date: d(18), time: '10:00', location: 'سالن آزمایشی', capacity: 20, remaining: 0, fee: 0, deadline: d(10), conditions: 'بدون شرط', cancellable: false },
    { id: 4, title: 'دورهٔ آزمایشی گذرانده‌شده', description: 'توضیحات آزمایشی دوره.', teacher: 'مدرس آزمایشی', start_date: d(-60), time: '10:00', location: 'سالن آزمایشی', fee: 0, deadline: d(-70), conditions: '', registration: { status: 'completed', certificate_url: null } },
  ],
  events: [
    { id: 1, title: 'همایش آزمایشی مهندسین', description: 'توضیحات آزمایشی رویداد.', start_date: d(5), time: '10:00', location: 'سالن آزمایشی', capacity: 100, remaining: 40, fee: 0, deadline: d(4), cancellable: true, registration: { status: 'approved' } },
    { id: 2, title: 'نشست تخصصی آزمایشی', description: 'توضیحات آزمایشی رویداد.', start_date: d(16), time: '17:00', location: 'دفتر کانون (آزمایشی)', capacity: 40, remaining: 12, fee: 300000, deadline: d(14), cancellable: true, notice: 'اطلاعیهٔ آزمایشی: ساعت برگزاری تغییر کرده است.' },
    { id: 3, title: 'برنامهٔ آزمایشی لغوشده', description: 'توضیحات آزمایشی رویداد.', start_date: d(9), time: '09:00', location: '—', fee: 0, deadline: d(7), cancelled: true, notice: 'اطلاعیهٔ آزمایشی: این برنامه لغو شده است.' },
  ],
  meetings: [{ id: 1, date: d(2), time: '11:00', title: 'جلسهٔ اختصاصی آزمایشی', location: 'دفتر کانون (آزمایشی)' }],
  documents: [
    { id: 1, type: 'national_card', name: 'sample-card.jpg', size: 240000, created_at: d(-300), status: 'approved', note: '' },
    { id: 2, type: 'degree', name: 'sample-degree.pdf', size: 900000, created_at: d(-8), status: 'needs_fix', note: 'توضیح آزمایشی: تصویر خوانا نیست.' },
  ],
  issued: [{ id: 1, name: 'گواهی عضویت (آزمایشی)', created_at: d(-30), url: null }],
  messages: [
    { id: 1, department: 'membership', subject: 'پرسش دربارهٔ تمدید (آزمایشی)', status: 'answered', created_at: d(-4), unread: true,
      thread: [{ from: 'member', text: 'متن آزمایشی پرسش', at: d(-4), attachments: [] }, { from: 'kanoon', text: 'پاسخ آزمایشی کانون', at: d(-3), attachments: [] }] },
  ],
  notifications: [
    ['message', 'پاسخ تازه برای پیام شما', '/member/messages/?id=1', 0], ['request', 'درخواست «اصلاح نشانی» نیازمند تکمیل است', '/member/requests/?id=2', -1],
    ['document', 'مدرک تحصیلی نیازمند اصلاح است', '/member/documents/', -2], ['membership', 'اعتبار عضویت رو به پایان است', '/member/membership/', -2],
    ['payment', 'یادآوری پرداخت حق عضویت', '/member/payments/', -3], ['event', 'یادآوری همایش پیش‌رو', '/member/events/?id=1', -3],
    ['change', 'زمان نشست تخصصی تغییر کرد', '/member/events/?id=2', -5], ['course', 'ثبت‌نام دورهٔ جدید باز شد', '/member/courses/?id=1', -7],
    ['announcement', 'اطلاعیهٔ عمومی آزمایشی کانون', '', -10],
  ].map(([type, title, href, n], i) => ({ id: i + 1, type, title: `${title} (آزمایشی)`, body: 'متن آزمایشی اعلان.', href, at: d(n), read: i > 3 })),
  preferences: { sms: true, email: false, payment_reminders: true, event_reminders: true },
});

let db = null;
try { db = JSON.parse(sessionStorage.getItem(KEY)); } catch { db = null; }
if (!db || db.day !== d(0)) db = seed();
const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify(db)); } catch { /* حجم زیاد: فقط در همین صفحه می‌ماند */ } };

const fail = (m) => { throw new Error(m); };
const byId = (list, id) => list.find((x) => x.id === Number(id)) || fail('مورد یافت نشد.');
const nextId = () => (db.seq += 1);
// ورودی فرم ممکن است FormData باشد (data + فایل‌ها)؛ از فایل فقط نام و حجم نگه داشته می‌شود.
const read = (body) => {
  if (!(body instanceof FormData)) return { data: body || {}, files: [] };
  const files = [...body.entries()].filter(([k]) => k !== 'data').map(([, f]) => ({ name: f.name, size: f.size }));
  return { data: JSON.parse(body.get('data') || '{}'), files };
};
const clone = (x) => JSON.parse(JSON.stringify(x));
const active = (r) => r && r.status !== 'cancelled';

function calendarItems() {
  const items = [{ id: 'exp', date: db.membership.expires_at, type: 'membership', title: 'پایان اعتبار عضویت', href: '/member/membership/' }];
  for (const [kind, type] of [['courses', 'course'], ['events', 'event']]) {
    db[kind].filter((o) => active(o.registration)).forEach((o) => items.push({ id: type + o.id, date: o.start_date, time: o.time, type, title: o.title, location: o.location, href: `/member/${kind}/?id=${o.id}` }));
  }
  db.meetings.forEach((m) => items.push({ ...m, id: 'm' + m.id, type: 'meeting', href: '' }));
  return items;
}

function route(method, path, body) {
  const { data, files } = read(body);
  const [, a, b, c, e] = path.split('/');
  if (method === 'GET') {
    if (path === '/me') return { name: `${db.profile.first_name} ${db.profile.last_name}`, avatar_url: db.profile.avatar_url };
    if (a === 'courses' || a === 'events') return { items: db[a] };
    if (path === '/me/profile') return db.profile;
    if (path === '/me/membership') return db.membership;
    if (path === '/me/preferences') return db.preferences;
    if (path === '/me/calendar') return { items: calendarItems() };
    if (path === '/me/documents') return { items: db.documents, issued: db.issued };
    if (a === 'me' && db[b]) return c ? byId(db[b], c) : { items: db[b] };
  }
  if (path === '/auth/logout') { db = seed(); return null; }
  if (path === '/me/profile') return Object.assign(db.profile, data);
  if (path === '/me/avatar') return Object.assign(db.profile, { avatar_url: data.data_url || '' });
  if (path === '/me/preferences') return Object.assign(db.preferences, data);
  if (path === '/me/password') fail('تغییر رمز به سرویس احراز هویت نیاز دارد و در حالت آزمایشی انجام نمی‌شود.');
  if (a === 'courses' || a === 'events') {
    const o = byId(db[a], b);
    if (c !== 'registration') fail('مسیر نامعتبر است.');
    const payTitle = `ثبت‌نام: ${o.title}`;
    if (method === 'DELETE') {
      if (!o.cancellable || !active(o.registration)) fail('لغو این ثبت‌نام مجاز نیست.');
      o.registration = { status: 'cancelled' };
      if (o.remaining != null) o.remaining += 1;
      db.payments.filter((p) => p.title === payTitle && p.status === 'pending').forEach((p) => { p.status = 'cancelled'; });
      return o;
    }
    if (active(o.registration)) fail('قبلاً ثبت‌نام کرده‌اید.');
    if (o.cancelled || o.deadline < d(0)) fail('ثبت‌نام این مورد بسته است.');
    if (o.remaining === 0) fail('ظرفیت تکمیل است.');
    if (o.members_only && (db.membership.status !== 'active' || db.membership.expires_at < d(0))) fail('ثبت‌نام ویژهٔ اعضای فعال است.');
    o.registration = { status: o.fee ? 'awaiting_payment' : 'registered' };
    if (o.remaining != null) o.remaining -= 1;
    if (o.fee) db.payments.unshift({ id: nextId(), title: payTitle, amount: o.fee, date: null, due_date: o.deadline, status: 'pending', ref: '', kind: a });
    return o;
  }
  if (b === 'requests') {
    if (method === 'POST') {
      const r = { id: nextId(), ...data, attachments: files, status: 'new', reply: '', created_at: d(0), updated_at: d(0) };
      db.requests.unshift(r); return r;
    }
    const r = byId(db.requests, c);
    if (r.status !== 'needs_documents') fail('این درخواست در وضعیت قابل اصلاح نیست.');
    return Object.assign(r, { body: data.body, attachments: [...r.attachments, ...files], status: 'new', updated_at: d(0) });
  }
  if (b === 'documents') {
    if (method === 'DELETE') { if (byId(db.documents, c).status === 'approved') fail('مدرک تأییدشده حذف نمی‌شود.'); db.documents = db.documents.filter((x) => x.id !== Number(c)); return null; }
    const file = files[0] || fail('فایلی انتخاب نشده است.');
    if (c) return Object.assign(byId(db.documents, c), file, { status: 'uploaded', note: '', created_at: d(0) });
    const doc = { id: nextId(), type: data.type, ...file, status: 'uploaded', note: '', created_at: d(0) };
    db.documents.unshift(doc); return doc;
  }
  if (b === 'messages') {
    if (method === 'PATCH') return Object.assign(byId(db.messages, c), { unread: false });
    if (e === 'replies') {
      const m = byId(db.messages, c);
      m.thread.push({ from: 'member', text: data.text, at: d(0), attachments: files }); m.status = 'new'; return m;
    }
    const m = { id: nextId(), department: data.department, subject: data.subject, status: 'new', created_at: d(0), unread: false, thread: [{ from: 'member', text: data.text, at: d(0), attachments: files }] };
    db.messages.unshift(m); return m;
  }
  if (b === 'notifications') {
    if (c === 'read-all') { db.notifications.forEach((n) => { n.read = true; }); return null; }
    return Object.assign(byId(db.notifications, c), { read: true });
  }
  return fail('مسیر آزمایشی تعریف نشده است.');
}

export function handle(method, path, body) {
  const out = route(method, path, body);
  if (method !== 'GET') persist();
  return out == null ? out : clone(out);
}
