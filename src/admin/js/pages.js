import { load, send, demoMode } from './api.js';
import { formState } from './forms.js';
import { calendar } from './calendar.js';
import { LISTS, FORMS, DETAILS, STATUS, ROLES } from './schemas.js';
import { fa, shortDate, dateTime, parseJalali, today, toISO, addDays } from './jalali.js';

const qs = () => new URLSearchParams(location.search);
const show = (v, type, statuses) => {
  if (v == null || v === '') return '—';
  if (type === 'date') return shortDate(v);
  if (type === 'datetime') return dateTime(v);
  if (type === 'status') return statuses?.[v] || v;
  if (type === 'role') return ROLES[v] || v;
  if (type === 'bool') return v ? 'بله' : 'خیر';
  if (type === 'number') return fa(v);
  if (STATUS[type]) return STATUS[type][v] || v;
  return String(v);
};
const nameOf = (r) => r.name || r.title || r.subject || `رکورد ${r.id}`;

// اجرای اقدام‌های حساس: همیشه با تأیید و نام رکورد.
async function runAction(ctx, a, row, resource, extra = '') {
  const isDelete = a.type === 'delete';
  const ok = await ctx.$store.confirm.ask({
    title: `${a.label} — ${nameOf(row)}`,
    message: isDelete ? `رکورد «${nameOf(row)}» حذف شود؟ ${extra}` : `«${a.label}» برای «${nameOf(row)}» انجام شود؟`,
    irreversible: isDelete, okLabel: a.label,
  });
  if (!ok) return null;
  return send(isDelete ? 'DELETE' : 'PATCH', `${resource}/${encodeURIComponent(row.id)}`, isDelete ? undefined : { [a.field]: a.value });
}
const visibleActions = (ctx, list, row) => list.filter((a) => (!a.perm || ctx.$store.app.can(a.perm)) && (!a.when || a.when(row)));

export function registerPages(Alpine) {
  Alpine.data('listPage', (key) => ({
    ...formState(),
    cfg: LISTS[key], state: 'loading', error: '', rows: [], total: 0, page: 1, perPage: 10,
    q: '', status: '', from: '', to: '', extra: {}, sort: '', dir: 'asc', dateError: '', flash: null, editing: null, viewKey: '',
    init() {
      const views = this.cfg.views || {};
      this.viewKey = views[qs().get('view')] ? qs().get('view') : Object.keys(views)[0] || '';
      if (this.cfg.form) this.resetForm({}, this.cfg.form);
      this.fetch();
    },
    get pages() { return Math.max(1, Math.ceil(this.total / this.perPage)); },
    get filtered() { return Boolean(this.q || this.status || this.from || this.to || Object.values(this.extra).some(Boolean)); },
    async fetch() {
      this.dateError = '';
      const from = this.from ? parseJalali(this.from) : ''; const to = this.to ? parseJalali(this.to) : '';
      if (from === null || to === null) { this.dateError = 'تاریخ فیلتر را به شکل ۱۴۰۵/۱۰/۰۲ وارد کنید.'; return; }
      const params = { ...(this.cfg.views?.[this.viewKey]?.params || {}), q: this.q.trim(), from, to, ...this.extra, sort: this.sort, dir: this.sort ? this.dir : '', page: this.page, per_page: this.perPage };
      if (this.status) params.status = this.status;
      (this.cfg.passParams || []).forEach((p) => { if (qs().get(p)) params[p === 'id' ? 'event_id' : p] = qs().get(p); });
      const ticket = (this.ticket = (this.ticket || 0) + 1);
      this.state = 'loading';
      const res = await load(this.cfg.resource, params);
      if (ticket !== this.ticket) return;
      this.rows = res.data?.items || []; this.total = res.data?.total ?? this.rows.length;
      this.error = res.message || ''; this.state = res.state;
    },
    refilter() { this.page = 1; this.fetch(); },
    reset() { Object.assign(this, { q: '', status: '', from: '', to: '', extra: {}, sort: '' }); this.refilter(); },
    sortBy(k) { this.dir = this.sort === k && this.dir === 'asc' ? 'desc' : 'asc'; this.sort = k; this.refilter(); },
    go(p) { this.page = Math.min(this.pages, Math.max(1, p)); this.fetch(); },
    cell(row, c) { return show(row[c.key], c.type, this.cfg.statuses); },
    actionsFor(row) { return visibleActions(this, this.cfg.actions, row); },
    hrefFor(a, row) { return `${a.href}?id=${encodeURIComponent(row.id)}`; },
    async act(a, row) {
      if (a.type === 'edit') return this.openForm(row);
      const res = await runAction(this, a, row, this.cfg.resource, this.cfg.deleteNote || '');
      if (res) { this.flash = res; if (res.ok) this.fetch(); }
      return null;
    },
    openForm(row = null) { this.editing = row; this.resetForm(row || {}, this.cfg.form); this.$refs.formDialog.showModal(); },
    async saveDialog() {
      const ok = await this.submitForm(this.cfg.form, this.editing ? 'PATCH' : 'POST', this.editing ? `${this.cfg.resource}/${this.editing.id}` : this.cfg.resource);
      if (ok) { this.flash = this.result; this.$refs.formDialog.close(); this.fetch(); }
    },
  }));

  Alpine.data('formPage', (key) => ({
    ...formState(),
    cfg: FORMS[key], tab: '', state: 'ready', error: '', id: null,
    get tabCfg() { return this.cfg.tabs[this.tab] || Object.values(this.cfg.tabs)[0]; },
    get fields() { return this.tabCfg.fields; },
    get resource() { return this.tabCfg.resource || this.cfg.resource; },
    get editable() { return this.$store.app.can(`${this.cfg.module}.${this.id || this.cfg.singleton ? 'edit' : 'create'}`); },
    async init() {
      this.tab = this.cfg.tabs[qs().get('view')] ? qs().get('view') : Object.keys(this.cfg.tabs)[0];
      this.id = qs().get('id');
      this.resetForm({}, this.fields);
      if (this.id || this.cfg.singleton) {
        this.state = 'loading';
        const res = await load(this.cfg.singleton ? this.resource : `${this.resource}/${encodeURIComponent(this.id)}`);
        if (res.state === 'ready') this.resetForm(res.data || {}, this.fields);
        this.state = res.state; this.error = res.message || '';
      }
    },
    async submit() {
      if (this.cfg.singleton) return this.submitForm(this.fields, 'PATCH', this.resource);
      const ok = await this.submitForm(this.fields, this.id ? 'PATCH' : 'POST', this.id ? `${this.resource}/${this.id}` : this.resource);
      if (ok && !this.id && this.result.data?.id) { this.id = this.result.data.id; history.replaceState(null, '', `?id=${this.id}`); }
      return ok;
    },
  }));

  Alpine.data('detailPage', (key) => ({
    cfg: DETAILS[key], record: null, state: 'loading', error: '', flash: null, note: '', reply: '',
    init() { this.fetch(); },
    async fetch() {
      const id = qs().get('id');
      if (!id) { this.state = demoMode || this.$store.app.connected ? 'missing' : 'disconnected'; return; }
      const res = await load(`${this.cfg.resource}/${encodeURIComponent(id)}`);
      this.record = res.data; this.error = res.message || ''; this.state = res.state;
    },
    value(k, type) {
      if (!this.record) return this.state === 'disconnected' ? '---' : '—';
      if (type === 'sensitive') return this.$store.app.can('members.sensitive') ? show(this.record[k]) : 'محدودشده';
      return show(this.record[k], type);
    },
    items(k) { return this.record?.[k] || []; },
    get actions() { return this.record ? visibleActions(this, this.cfg.actions, this.record) : []; },
    hrefFor(a) { return `${a.href}?id=${encodeURIComponent(this.record.id)}`; },
    async act(a) {
      const res = await runAction(this, a, this.record, this.cfg.resource);
      if (!res) return;
      this.flash = res;
      if (res.ok) { if (a.type === 'delete') location.href = this.cfg.back; else this.fetch(); }
    },
    async addText(kind) {
      const text = (kind === 'notes' ? this.note : this.reply).trim();
      if (!text) { this.flash = { kind: 'error', message: 'متن را وارد کنید.' }; return; }
      if (!this.record) { this.flash = { kind: 'pending', message: kind === 'notes' ? 'آماده اتصال: یادداشت ذخیره نشد.' : 'آماده اتصال: پیام ارسال نشد.' }; return; }
      const res = await send('POST', `${this.cfg.resource}/${this.record.id}/${kind}`, { text });
      this.flash = res;
      if (res.ok) { this.note = ''; this.reply = ''; this.fetch(); }
    },
  }));

  Alpine.data('calendarPage', () => Object.assign(calendar(), { init() { this.loadEvents(); } }));

  Alpine.data('mediaPage', () => ({
    state: 'loading', error: '', items: [], q: '', type: '', limits: null, picked: [], uploadError: '', flash: null,
    init() {
      const view = qs().get('view');
      this.type = view === 'images' ? 'image' : view === 'documents' ? 'document' : '';
      this.fetch(); this.loadLimits();
      if (view === 'upload') this.$nextTick(() => this.$refs.upload.scrollIntoView());
    },
    async loadLimits() { const res = await load('/media/limits'); if (res.state === 'ready' && res.data?.max_bytes) this.limits = res.data; },
    async fetch() {
      this.state = 'loading';
      const res = await load('/media', { q: this.q.trim(), type: this.type, per_page: 60 });
      this.items = (res.data?.items || []).filter((m) => !this.type || (this.type === 'image') === String(m.type).startsWith('image/'));
      this.error = res.message || ''; this.state = res.state;
    },
    size(b) { return b == null ? '—' : b < 1048576 ? `${fa(Math.ceil(b / 1024))} کیلوبایت` : `${fa(Math.round(b / 104857.6) / 10)} مگابایت`; },
    date: shortDate,
    isImage: (m) => String(m.type).startsWith('image/'),
    pick(e) {
      this.picked.forEach((p) => p.url && URL.revokeObjectURL(p.url));
      this.uploadError = ''; this.flash = null;
      const files = [...e.target.files];
      // محدودیت‌ها فقط از سرور خوانده می‌شوند.
      if (this.limits) {
        const bad = files.find((f) => f.size > this.limits.max_bytes || (this.limits.types && !this.limits.types.includes(f.type)));
        if (bad) { this.uploadError = `نوع یا حجم «${bad.name}» مجاز نیست.`; this.picked = []; e.target.value = ''; return; }
      }
      this.picked = files.map((file) => ({ file, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : '' }));
    },
    async upload() {
      if (!this.picked.length) { this.uploadError = 'ابتدا فایلی انتخاب کنید.'; return; }
      const body = new FormData();
      this.picked.forEach((p) => body.append('files', p.file));
      this.flash = await send('POST', '/media', body);
      if (this.flash.ok) { this.picked = []; this.$refs.file.value = ''; this.fetch(); }
    },
    async remove(m) {
      const res = await runAction(this, { type: 'delete', label: 'حذف فایل' }, m, '/media');
      if (res) { this.flash = res; if (res.ok) this.fetch(); }
    },
  }));

  Alpine.data('reportsPage', () => ({
    types: { members: 'اعضا و روند تغییرات', new_members: 'اعضای جدید', requests: 'درخواست‌های عضویت و رسیدگی', content: 'مطالب منتشرشده', events: 'رویدادها و ثبت‌نام‌ها', messages: 'پیام‌ها و پاسخ‌گویی', activity: 'فعالیت مدیران' },
    type: 'members', from: shortDate(toISO(addDays(today(), -90))), to: shortDate(toISO(today())), state: 'idle', error: '', data: null, dateError: '',
    init() { this.run(); },
    async run() {
      const from = parseJalali(this.from); const to = parseJalali(this.to);
      this.dateError = !from || !to ? 'تاریخ‌ها را به شکل ۱۴۰۵/۱۰/۰۲ وارد کنید.' : from > to ? 'تاریخ شروع نباید پس از پایان باشد.' : '';
      if (this.dateError) return;
      this.state = 'loading';
      const res = await load(`/reports/${this.type}`, { from, to });
      this.data = res.data; this.error = res.message || ''; this.state = res.state;
    },
    get hasRows() { return Boolean(this.data?.rows?.length); },
    get bars() {
      const v = this.data?.values || []; const max = Math.max(1, ...v);
      return v.map((n, i) => ({ i, h: (n / max) * 100, label: this.data.labels?.[i] || '', text: fa(n) }));
    },
    cellText: (c) => (typeof c === 'number' ? fa(c) : c),
    exportCsv() {
      const esc = (c) => { let s = String(c ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replaceAll('"', '""')}"`; };
      const csv = [this.data.columns, ...this.data.rows].map((r) => r.map(esc).join(',')).join('\r\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
      a.download = `${demoMode ? 'TEST-' : ''}report-${this.type}.csv`; a.click(); URL.revokeObjectURL(a.href);
    },
    print: () => window.print(),
  }));

  Alpine.data('rolesPage', () => ({
    roles: ROLES, role: 'super_admin', flash: null, grants: {},
    modules: { members: 'اعضا', content: 'محتوا', events: 'رویدادها', messages: 'پیام‌ها', media: 'رسانه', reports: 'گزارش‌ها', admins: 'مدیران', settings: 'تنظیمات' },
    perms: { view: 'مشاهده', create: 'ایجاد', edit: 'ویرایش', delete: 'حذف', publish: 'انتشار', approve: 'تأیید درخواست' },
    state: 'loading',
    async init() { const res = await load('/roles'); this.state = res.state; this.grants = res.data?.grants || {}; },
    has(m, p) { return this.role === 'super_admin' || (this.grants[this.role] || []).includes(`${m}.${p}`); },
    toggle(m, p) {
      const set = new Set(this.grants[this.role] || []);
      const k = `${m}.${p}`; if (set.has(k)) set.delete(k); else set.add(k);
      this.grants = { ...this.grants, [this.role]: [...set] };
    },
    async save() {
      if (!(await this.$store.confirm.ask({ title: 'تغییر مجوزها', message: `مجوزهای نقش «${ROLES[this.role]}» ذخیره شود؟`, okLabel: 'ذخیره' }))) return;
      this.flash = await send('PUT', `/roles/${this.role}`, { permissions: this.grants[this.role] || [] });
    },
  }));
}
