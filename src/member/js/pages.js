import { load, send, demoMode, connected } from './api.js';
import { validate } from '../../admin/js/forms.js';
import { today, addDays, toISO, fromISO, parts, monthStart, monthDays, monthLabel, longDate, greeting } from '../../admin/js/jalali.js';
import * as F from './format.js';
import { startPayment, verifyReturn } from './payment.js';

const qs = () => new URLSearchParams(location.search);
const changed = () => window.dispatchEvent(new Event('member:changed'));
const f = (name, label, type = 'text', extra = {}) => ({ name, label, type, ...extra });
const view = { fa: F.fa, date: F.shortDate, dateTime: F.dateTime, label: F.label, tone: F.tone, toman: F.toman, size: F.size, digits: F.faDigits, safeUrl: F.safeUrl, safeImg: F.safeImg };

// بارگذاری چند منبع با حالت‌های مشترک (loading / ready / disconnected / error).
const resource = (paths) => ({
  ...view, state: 'loading', error: '', data: {}, flash: null, busy: false,
  async refresh() {
    const keys = Object.keys(paths);
    const res = await Promise.all(keys.map((k) => load(paths[k])));
    const bad = res.find((r) => r.state !== 'ready');
    if (bad) { this.state = bad.state; this.error = bad.message || ''; return false; }
    this.data = Object.fromEntries(keys.map((k, i) => [k, res[i].data]));
    this.state = 'ready';
    return true;
  },
  list(key) { return this.data[key]?.items || []; },
  async act(method, path, body, ask) {
    if (ask && !(await this.$store.confirm.ask(ask))) return null;
    this.busy = true;
    this.flash = await send(method, path, body);
    this.busy = false;
    if (this.flash.ok) { await this.refresh(); changed(); }
    return this.flash;
  },
});

// فرم‌ها: همان اعتبارسنجی و partial فیلدهای پنل مدیریت.
const form = () => ({
  values: {}, files: {}, errors: {}, result: null, sources: {},
  mediaState: '', mediaItems: [], // partial فیلدهای مشترک پنل مدیریت این دو را می‌خواند
  optionsFor(x) { return x.options || []; },
  resetForm(record = {}, fields = []) {
    this.errors = {}; this.result = null; this.files = {};
    this.values = Object.fromEntries(fields.filter((x) => x.type !== 'file').map((x) => {
      const v = record[x.name];
      return [x.name, x.type === 'checkbox' ? Boolean(v) : x.type === 'date' && v ? F.shortDate(v) : v ?? ''];
    }));
    this.$root.querySelectorAll('input[type="file"]').forEach((el) => { el.value = ''; });
  },
  check(fields) {
    const { errors, out } = validate(fields, this.values, this.files);
    for (const x of fields.filter((y) => y.type === 'file')) { const msg = F.fileError(this.files[x.name]); if (msg) errors[x.name] = msg; }
    this.errors = errors;
    this.result = Object.keys(errors).length ? { kind: 'error', message: 'لطفاً خطاهای فرم را برطرف کنید.' } : null;
    if (this.result) this.$nextTick(() => this.$root.querySelector('[aria-invalid="true"]')?.focus());
    return this.result ? null : out;
  },
  body(out) {
    const files = Object.entries(this.files).filter(([, l]) => l?.length);
    if (!files.length) return out;
    const fd = new FormData();
    fd.append('data', JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k]) => !this.files[k]))));
    files.forEach(([k, l]) => l.forEach((file) => fd.append(k, file)));
    return fd;
  },
});

const upcoming = (items) => items.filter((x) => x.date >= F.todayISO()).sort((a, b) => a.date.localeCompare(b.date));

export function registerPages(Alpine) {
  /* ───── پیشخوان ───── */
  Alpine.data('dashboardPage', () => ({
    ...resource({ me: '/me', membership: '/me/membership', requests: '/me/requests', payments: '/me/payments', calendar: '/me/calendar', notifications: '/me/notifications', messages: '/me/messages', courses: '/courses', events: '/events' }),
    greet: greeting(), todayLabel: longDate(today()),
    init() { this.refresh(); },
    get name() { return this.data.me?.name || 'عضو گرامی'; },
    get membership() { return this.data.membership; },
    get status() { return F.membershipStatus(this.membership); },
    get openRequests() { return this.list('requests').filter((r) => ['new', 'reviewing', 'needs_documents'].includes(r.status)).length; },
    get debt() { return this.list('payments').filter((p) => ['pending', 'failed'].includes(p.status) && p.kind === 'membership').reduce((s, p) => s + p.amount, 0); },
    get registrations() { return [...this.list('courses'), ...this.list('events')].filter((o) => o.registration && !['cancelled', 'completed'].includes(o.registration.status)).length; },
    get unread() { return this.list('notifications').filter((n) => !n.read).length + this.list('messages').filter((m) => m.unread).length; },
    get stats() {
      const ready = this.state === 'ready';
      const v = (x) => (ready ? x : '---');
      return [
        { label: 'وضعیت عضویت', value: v(F.label('membership', this.status)), href: '/member/membership/', small: true },
        { label: 'شماره عضویت', value: v(this.membership?.number || '—'), href: '/member/membership/', small: true },
        { label: 'پایان اعتبار', value: v(F.shortDate(this.membership?.expires_at)), href: '/member/membership/', small: true },
        { label: 'درخواست‌های در جریان', value: v(F.fa(this.openRequests)), href: '/member/requests/' },
        { label: 'بدهی حق عضویت', value: v(this.debt ? F.toman(this.debt) : 'ندارید'), href: '/member/payments/', small: true },
        { label: 'ثبت‌نام‌های فعال', value: v(F.fa(this.registrations)), href: '/member/calendar/' },
        { label: 'پیام و اعلان تازه', value: v(F.fa(this.unread)), href: '/member/notifications/' },
      ];
    },
    get recentRequests() { return this.list('requests').slice(0, 3); },
    get recentPayments() { return this.list('payments').slice(0, 3); },
    get offerings() { return upcoming(this.list('calendar').filter((x) => ['course', 'event'].includes(x.type))).slice(0, 4); },
    get near() { return upcoming(this.list('calendar')).filter((x) => F.daysUntil(x.date) <= 30).slice(0, 4); },
    get news() {
      return [...this.list('notifications').filter((n) => !n.read).map((n) => ({ key: 'n' + n.id, title: n.title, at: n.at, href: '/member/notifications/' })),
        ...this.list('messages').filter((m) => m.unread).map((m) => ({ key: 'm' + m.id, title: 'پیام: ' + m.subject, at: m.created_at, href: `/member/messages/?id=${m.id}` }))].slice(0, 4);
    },
  }));

  /* ───── پروفایل ───── */
  const GROUPS = [
    { title: 'اطلاعات تماس', fields: [f('mobile', 'شماره تلفن همراه', 'mobile', { required: true }), f('email', 'ایمیل', 'email'), f('address', 'نشانی محل سکونت', 'textarea', { wide: true })] },
    { title: 'تحصیلات و رشتهٔ مهندسی', fields: [f('degree', 'مقطع تحصیلی', 'select', { options: F.options('degree') }), f('field', 'رشتهٔ مهندسی'), f('specialty', 'گرایش')] },
    { title: 'اطلاعات شغلی و تخصصی', fields: [f('job_title', 'عنوان شغلی'), f('workplace', 'محل کار'), f('skills', 'تخصص‌ها و مهارت‌ها', 'textarea', { wide: true })] },
  ];
  const PROFILE = GROUPS.flatMap((g) => g.fields);
  const profileForm = (fields) => ({
    ...resource({ profile: '/me/profile' }), ...form(), initial: '',
    async init() {
      this.resetForm({}, fields);
      await this.load();
      // هشدار خروج با تغییرات ذخیره‌نشده
      window.addEventListener('beforeunload', (e) => { if (this.dirty) e.preventDefault(); });
    },
    async load() { if (await this.refresh()) this.cancel(); },
    cancel() { this.resetForm(this.data.profile, fields); this.initial = JSON.stringify(this.values); },
    get dirty() { return this.initial !== '' && JSON.stringify(this.values) !== this.initial; },
    async save() {
      const out = this.check(fields);
      if (!out) return;
      this.busy = true;
      this.result = await send('PATCH', '/me/profile', out);
      this.busy = false;
      if (this.result.ok) { this.initial = JSON.stringify(this.values); if (await this.refresh()) changed(); }
    },
  });
  Alpine.data('profilePage', () => Object.assign(profileForm(PROFILE), {
    groups: GROUPS, avatarError: '',
    pickAvatar(e) {
      const file = e.target.files[0];
      this.avatarError = '';
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1048576) { this.avatarError = 'تصویر JPG، PNG یا WebP تا ۱ مگابایت انتخاب کنید.'; e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onload = async () => {
        let body = { data_url: reader.result };
        if (!demoMode) { body = new FormData(); body.append('avatar', file); }
        const res = await send('POST', '/me/avatar', body);
        this.result = res;
        if (res.ok) { const p = await load('/me/profile'); this.data = { profile: p.data }; changed(); }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    },
  }));

  /* ───── عضویت و کارت ───── */
  Alpine.data('membershipPage', () => ({
    ...resource({ membership: '/me/membership', me: '/me', requests: '/me/requests', documents: '/me/documents' }),
    init() { this.refresh(); },
    get m() { return this.data.membership || {}; },
    get status() { return F.membershipStatus(this.data.membership); },
    get valid() { return this.status === 'active'; },
    get renewal() { return this.list('requests').find((r) => r.type === 'membership'); },
    get remaining() {
      const n = F.daysUntil(this.m.expires_at);
      if (n == null) return '';
      return n < 0 ? `اعتبار ${F.fa(-n)} روز پیش به پایان رسیده است.` : `${F.fa(n)} روز تا پایان اعتبار مانده است.`;
    },
    // الگوی تزئینی و غیرقابل‌اسکن؛ QR واقعی باید تصویر امضاشدهٔ سرور باشد (qr_url).
    cells: Array.from({ length: 121 }, (_, i) => (((i + 3) * 2654435761) >>> 27) % 2 === 0),
    print() { window.print(); },
  }));

  /* ───── درخواست‌ها ───── */
  const attach = f('attachments', 'پیوست (PDF/JPG/PNG تا ۵ مگابایت، حداکثر ۳ فایل)', 'file', { wide: true, multiple: true, accept: F.FILE_RULES.accept });
  const BODY = f('body', 'شرح درخواست', 'textarea', { required: true, wide: true, minlength: 10 });
  const title = f('title', 'عنوان', 'text', { required: true, wide: true });
  const select = (name, text, o) => f(name, text, 'select', { required: true, options: o.map((x) => ({ value: x, label: x })) });
  const TYPE_FIELDS = {
    membership: [select('subtype', 'نوع', ['تمدید عضویت', 'درخواست عضویت']), title, BODY, attach],
    card: [select('subtype', 'نوع', ['صدور کارت', 'اصلاح کارت', 'المثنی']), title, BODY, attach],
    certificate: [select('subtype', 'نوع سند', ['گواهی عضویت', 'معرفی‌نامه']), f('recipient', 'خطاب به (سازمان یا شخص)', 'text', { required: true }), title, BODY],
    correction: [select('subtype', 'کدام مورد؟', ['نام یا نام خانوادگی', 'کد ملی', 'تاریخ تولد', 'سایر']), title, BODY, { ...attach, label: 'مدرک اثبات (PDF/JPG/PNG)' }],
    support: [title, BODY, attach],
  };
  Alpine.data('requestsPage', () => ({
    ...resource({ requests: '/me/requests' }), ...form(),
    q: '', type: '', status: '', selectedId: null, formType: '',
    async init() {
      this.selectedId = Number(qs().get('id')) || null;
      const wanted = qs().get('new');
      await this.refresh();
      if (this.selected) this.prepareFix();
      if (wanted !== null) this.open(TYPE_FIELDS[wanted] ? wanted : '');
    },
    get rows() {
      const q = this.q.trim();
      return this.list('requests').filter((r) => (!this.type || r.type === this.type) && (!this.status || r.status === this.status) && (!q || r.title.includes(q)));
    },
    types: F.options('requestType'), statuses: F.options('request'),
    get fields() { return TYPE_FIELDS[this.formType] || []; },
    get selected() { return this.list('requests').find((r) => r.id === this.selectedId); },
    open(type = '') { this.formType = type; this.resetForm({}, this.fields); this.$refs.newDialog.showModal(); },
    changeType() { this.resetForm({}, this.fields); },
    async submit() {
      if (!this.formType) { this.result = { kind: 'error', message: 'نوع درخواست را انتخاب کنید.' }; return; }
      const out = this.check(this.fields);
      if (!out) return;
      const res = await this.act('POST', '/me/requests', this.body({ ...out, type: this.formType }));
      if (res.ok) this.$refs.newDialog.close(); else this.result = res;
    },
    show(r) { this.selectedId = r.id; this.flash = null; history.replaceState(null, '', `?id=${r.id}`); this.prepareFix(); this.$nextTick(() => this.$refs.detail.scrollIntoView({ behavior: 'smooth' })); },
    hide() { this.selectedId = null; history.replaceState(null, '', location.pathname); },
    fixFields: [BODY, attach],
    prepareFix() { this.resetForm(this.selected, this.fixFields); },
    async submitFix() {
      const out = this.check(this.fixFields);
      if (!out) return;
      const res = await this.act('PATCH', `/me/requests/${this.selectedId}`, this.body(out), { title: 'ارسال اصلاحیه', message: 'اطلاعات اصلاح‌شده برای بررسی دوباره ارسال شود؟', okLabel: 'ارسال' });
      if (res && !res.ok) this.result = res;
    },
  }));

  /* ───── پرداخت‌ها ───── */
  Alpine.data('paymentsPage', () => ({
    ...resource({ payments: '/me/payments', courses: '/courses', events: '/events' }),
    status: '', receipt: null,
    async init() {
      const back = qs().get('return');
      if (back) {
        const res = await verifyReturn(back);
        this.flash = res.state === 'ready' ? { kind: 'pending', message: `وضعیت ثبت‌شده در سامانه برای «${res.data.title}»: ${F.label('payment', res.data.status)}` } : { kind: 'error', message: 'وضعیت پرداخت از سرور دریافت نشد.' };
      }
      await this.refresh();
    },
    statuses: F.options('payment'),
    get rows() { return this.list('payments').filter((p) => !this.status || p.status === this.status); },
    get debt() { return this.list('payments').filter((p) => ['pending', 'failed'].includes(p.status)).reduce((s, p) => s + p.amount, 0); },
    get membershipFee() { return this.list('payments').find((p) => p.kind === 'membership' && p.status !== 'paid'); },
    get fees() { return [...this.list('courses').map((o) => ({ ...o, kind: 'دوره', href: `/member/courses/?id=${o.id}` })), ...this.list('events').map((o) => ({ ...o, kind: 'رویداد', href: `/member/events/?id=${o.id}` }))].filter((o) => o.fee && !o.cancelled); },
    payable(p) { return ['pending', 'failed'].includes(p.status); },
    async pay(p) {
      const res = await startPayment(p.id);
      await this.$store.confirm.ask({ title: `پرداخت — ${p.title}`, message: res.message, okLabel: 'متوجه شدم', single: true });
    },
    openReceipt(p) { this.receipt = p; this.$refs.receipt.showModal(); },
    print() { window.print(); },
    statusText(p) { return F.label('payment', p.status) + (demoMode && p.status === 'paid' ? ' (نمونه)' : ''); },
  }));

  /* ───── دوره‌ها و رویدادها ───── */
  Alpine.data('offeringsPage', () => {
    const kind = document.body.dataset.nav; // courses | events
    const noun = kind === 'courses' ? 'دوره' : 'رویداد';
    return {
      ...resource({ items: `/${kind}` }),
      kind, noun, tab: 'open', selectedId: null,
      async init() {
        this.selectedId = Number(qs().get('id')) || null;
        this.tab = ['mine', 'history'].includes(qs().get('view')) ? qs().get('view') : 'open';
        if ((await this.refresh()) && this.selected) this.$refs.detail.showModal();
      },
      tabs: kind === 'courses' ? { open: 'دوره‌های قابل ثبت‌نام', mine: 'ثبت‌نام‌های من', history: 'سوابق آموزشی' } : { open: 'رویدادهای پیش‌رو', mine: 'ثبت‌نام‌های من', history: 'برگزارشده‌ها' },
      get rows() {
        const all = this.list('items');
        const t = F.todayISO();
        if (this.tab === 'mine') return all.filter((o) => o.registration && o.registration.status !== 'completed');
        if (this.tab === 'history') return all.filter((o) => (kind === 'courses' ? o.registration?.status === 'completed' : o.start_date < t));
        return all.filter((o) => o.start_date >= t);
      },
      get selected() { return this.list('items').find((o) => o.id === this.selectedId); },
      registered(o) { return Boolean(o?.registration) && o.registration.status !== 'cancelled'; },
      // دلیل غیرفعال بودن دکمه؛ سرور باید همین قواعد را اعمال کند.
      blocked(o) {
        if (!o || this.registered(o)) return '';
        if (o.cancelled) return 'لغو شده است';
        if (o.start_date < F.todayISO() || (o.deadline && o.deadline < F.todayISO())) return 'مهلت ثبت‌نام پایان یافته';
        if (o.remaining === 0) return 'ظرفیت تکمیل است';
        return '';
      },
      canCancel(o) { return o && o.cancellable && this.registered(o) && o.registration.status !== 'completed' && o.start_date >= F.todayISO(); },
      open(o) { this.selectedId = o.id; this.flash = null; this.$refs.detail.showModal(); },
      async register(o) {
        await this.act('POST', `/${kind}/${o.id}/registration`, undefined, { title: `ثبت‌نام — ${o.title}`, okLabel: 'ثبت‌نام', message: o.fee ? `هزینه ${F.toman(o.fee)} است. پرداخت آنلاین هنوز فعال نیست و ثبت‌نام «در انتظار پرداخت» می‌ماند.` : `در این ${noun} ثبت‌نام می‌کنید؟` });
      },
      async cancel(o) { await this.act('DELETE', `/${kind}/${o.id}/registration`, undefined, { title: 'لغو ثبت‌نام', message: `ثبت‌نام «${o.title}» لغو شود؟`, okLabel: 'لغو ثبت‌نام' }); },
    };
  });

  /* ───── تقویم شخصی ───── */
  Alpine.data('calendarPage', () => ({
    ...resource({ calendar: '/me/calendar' }),
    month: today(), selected: F.todayISO(),
    types: { course: 'دوره', event: 'رویداد', membership: 'عضویت', meeting: 'جلسهٔ اختصاصی' },
    init() { this.refresh(); },
    get monthTitle() { return monthLabel(this.month); },
    get selectedTitle() { return longDate(fromISO(this.selected)); },
    on(day) { return this.list('calendar').filter((x) => x.date === day); },
    get cells() {
      const days = monthDays(this.month);
      const lead = (days[0].getUTCDay() + 1) % 7; // هفته از شنبه
      return [
        ...Array.from({ length: lead }, (_, i) => ({ key: `b${toISO(days[0])}-${i}`, empty: true })),
        ...days.map((d) => { const key = toISO(d); return { key, day: F.fa(parts(d).day), label: longDate(d), isToday: key === F.todayISO(), types: [...new Set(this.on(key).map((x) => x.type))] }; }),
      ];
    },
    get monthItems() { const days = monthDays(this.month); const a = toISO(days[0]); const b = toISO(days.at(-1)); return this.list('calendar').filter((x) => x.date >= a && x.date <= b).sort((x, y) => x.date.localeCompare(y.date)); },
    move(n) { this.month = n < 0 ? monthStart(addDays(monthStart(this.month), -1)) : addDays(monthDays(this.month).at(-1), 1); this.selected = toISO(this.month); },
    goToday() { this.month = today(); this.selected = F.todayISO(); },
    panelHref: F.panelHref,
  }));

  /* ───── مدارک ───── */
  const docFields = [f('type', 'نوع مدرک', 'select', { required: true, options: F.options('documentType') }),
    f('file', 'فایل (PDF/JPG/PNG تا ۵ مگابایت)', 'file', { required: true, accept: F.FILE_RULES.accept })];
  Alpine.data('documentsPage', () => ({
    ...resource({ documents: '/me/documents' }), ...form(),
    replacing: null,
    async init() { await this.refresh(); this.resetForm({}, docFields); },
    get fields() { return this.replacing ? [docFields[1]] : docFields; },
    get issued() { return this.data.documents?.issued || []; },
    open(doc = null) { this.replacing = doc; this.resetForm({}, this.fields); this.$refs.upload.showModal(); },
    async submit() {
      const out = this.check(this.fields);
      if (!out) return;
      const path = this.replacing ? `/me/documents/${this.replacing.id}/file` : '/me/documents';
      const ask = this.replacing && { title: 'جایگزینی مدرک', message: `فایل «${this.replacing.name}» با فایل جدید جایگزین شود؟`, okLabel: 'جایگزین کن' };
      // تأیید روی پنجرهٔ بارگذاری نمایش داده می‌شود، پس ابتدا آن بسته می‌شود.
      if (ask) this.$refs.upload.close();
      const res = await this.act('POST', path, this.body(out), ask);
      if (res?.ok) this.$refs.upload.close(); else if (res) { this.result = res; if (ask) this.$refs.upload.showModal(); }
    },
    remove(doc) { return this.act('DELETE', `/me/documents/${doc.id}`, undefined, { title: 'حذف مدرک', message: `«${doc.name}» حذف شود؟`, okLabel: 'حذف' }); },
  }));

  /* ───── پیام‌ها ───── */
  const msgAttach = { ...attach, label: 'پیوست (PDF/JPG/PNG، حداکثر ۳ فایل)' };
  const msgFields = [f('department', 'واحد مربوط', 'select', { required: true, options: F.options('department') }), f('subject', 'موضوع', 'text', { required: true }),
    f('text', 'متن پیام', 'textarea', { required: true, wide: true, minlength: 5 }), msgAttach];
  const replyFields = [f('text', 'پیام پیگیری', 'textarea', { required: true, wide: true, minlength: 2 }), msgAttach];
  Alpine.data('messagesPage', () => ({
    ...resource({ messages: '/me/messages' }), ...form(),
    selectedId: null, msgFields, replyFields, composing: false,
    async init() {
      await this.refresh();
      const m = this.list('messages').find((x) => x.id === Number(qs().get('id')));
      if (m) this.show(m);
    },
    get selected() { return this.list('messages').find((m) => m.id === this.selectedId); },
    compose() { this.composing = true; this.selectedId = null; this.flash = null; this.resetForm({}, msgFields); },
    async show(m) {
      this.composing = false; this.selectedId = m.id; this.flash = null; this.resetForm({}, replyFields);
      history.replaceState(null, '', `?id=${m.id}`);
      if (m.unread) { const r = await send('PATCH', `/me/messages/${m.id}`, { unread: false }); if (r.ok) { await this.refresh(); changed(); } }
    },
    async submit(fields) {
      const out = this.check(fields);
      if (!out) return;
      const path = this.composing ? '/me/messages' : `/me/messages/${this.selectedId}/replies`;
      const res = await this.act('POST', path, this.body(out));
      if (!res.ok) { this.result = res; return; }
      if (this.composing && res.data?.id) { this.composing = false; this.selectedId = res.data.id; }
      this.resetForm({}, replyFields);
    },
  }));

  /* ───── اعلان‌ها ───── */
  Alpine.data('notificationsPage', () => ({
    ...resource({ notifications: '/me/notifications' }),
    filter: 'all',
    init() { this.refresh(); },
    get rows() { return this.list('notifications').filter((n) => this.filter === 'all' || n.read === (this.filter === 'read')); },
    get unread() { return this.list('notifications').filter((n) => !n.read).length; },
    markAll() { return this.act('POST', '/me/notifications/read-all'); },
    mark(n) { return this.act('PATCH', `/me/notifications/${n.id}`, { read: true }); },
    async open(n) {
      if (!n.read) await send('PATCH', `/me/notifications/${n.id}`, { read: true });
      const href = F.panelHref(n.href);
      if (href) location.href = href; else { await this.refresh(); changed(); }
    },
  }));

  /* ───── تنظیمات ───── */
  const passFields = [f('current_password', 'رمز فعلی', 'password', { required: true, autocomplete: 'current-password' }),
    f('new_password', 'رمز جدید (حداقل ۸ نویسه)', 'password', { required: true, minlength: 8, autocomplete: 'new-password' }),
    f('confirm_password', 'تکرار رمز جدید', 'password', { required: true, match: 'new_password', autocomplete: 'new-password' })];
  Alpine.data('passwordForm', () => ({
    ...form(), passFields, busy: false,
    init() { this.resetForm({}, passFields); },
    async submit() {
      const out = this.check(passFields);
      if (!out) return;
      delete out.confirm_password;
      this.busy = true;
      const res = await send('POST', '/me/password', out);
      this.busy = false;
      if (res.ok) this.resetForm({}, passFields);
      this.result = res;
    },
  }));
  Alpine.data('contactForm', () => profileForm(GROUPS[0].fields));
  Alpine.data('preferencesForm', () => ({
    ...resource({ preferences: '/me/preferences' }),
    values: {},
    labels: { sms: 'اعلان پیامکی', email: 'اعلان ایمیلی', payment_reminders: 'یادآوری پرداخت', event_reminders: 'یادآوری دوره‌ها و رویدادها' },
    async init() { if (await this.refresh()) this.values = { ...this.data.preferences }; },
    async save() { this.flash = await send('PATCH', '/me/preferences', this.values); },
  }));
  Alpine.data('accountInfo', () => ({ ...resource({ membership: '/me/membership', profile: '/me/profile' }), init() { this.refresh(); }, status: F.membershipStatus, connectedNow: connected() }));
}
