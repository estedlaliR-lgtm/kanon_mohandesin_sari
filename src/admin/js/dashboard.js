import { load } from './api.js';
import { calendar } from './calendar.js';
import { fa, today, longDate, greeting, clockTime, shortDate, dateTime, monthName, fromISO, toISO } from './jalali.js';
import { STATUS } from './schemas.js';

const CHARTS = {
  members: { label: 'اعضا', title: 'روند ثبت‌نام و تأیید اعضا', series: ['ثبت‌نام', 'تأیید'] },
  content: { label: 'مطالب', title: 'مطالب منتشرشده در هر ماه', series: ['مطالب منتشرشده'] },
  events: { label: 'رویدادها', title: 'ثبت‌نام رویدادها در طول زمان', series: ['ثبت‌نام'] },
  requests: { label: 'درخواست‌ها', title: 'وضعیت درخواست‌های عضویت', series: ['تعداد'], fixed: ['در انتظار بررسی', 'تأییدشده', 'ردشده'] },
};
const TABS = {
  requests: { label: 'درخواست‌های عضویت', path: '/membership-requests', params: {}, href: '/admin/members/requests/', row: '/admin/members/requests/detail/', head: ['نام و نام خانوادگی', 'تاریخ ثبت', 'نوع درخواست', 'وضعیت بررسی'], cells: (r) => [r.name, shortDate(r.created_at), r.type || '—', STATUS.request[r.status] || '—'], action: 'مشاهده و تعیین تکلیف' },
  messages: { label: 'پیام‌های جدید', path: '/messages', params: { status: 'new' }, href: '/admin/messages/?view=unread', row: '/admin/messages/detail/', head: ['فرستنده', 'تاریخ دریافت', 'موضوع', 'وضعیت'], cells: (r) => [r.name, shortDate(r.created_at), r.subject, STATUS.message[r.status] || '—'], action: 'مشاهده' },
  content: { label: 'مطالب در انتظار', path: '/posts', params: { status: 'pending' }, href: '/admin/content/', row: '/admin/content/create/', head: ['عنوان', 'تاریخ', 'دسته‌بندی', 'وضعیت'], cells: (r) => [r.title, shortDate(r.publish_date), r.category || '—', STATUS.content[r.status] || '—'], action: 'بازبینی' },
  events: { label: 'رویدادهای نزدیک', path: '/events', params: { from: toISO(today()), sort: 'start_date' }, href: '/admin/events/', row: '/admin/events/create/', head: ['عنوان', 'تاریخ برگزاری', 'محل', 'وضعیت'], cells: (r) => [r.title, shortDate(r.start_date), r.location || '—', STATUS.event[r.status] || '—'], action: 'مشاهده' },
};

const withCalendar = (own) => Object.defineProperties(calendar(), Object.getOwnPropertyDescriptors(own));

export function registerDashboard(Alpine) {
  // Object.assign روی خروجی calendar() ؛ spread مقدارِ getterها را ثابت می‌کرد.
  Alpine.data('dashboard', () => withCalendar({
    todayLabel: longDate(today()), todayISO: toISO(today()), greet: greeting(), clock: clockTime(),
    statsState: 'loading', stats: {}, range: 6, newRange: 30,
    charts: CHARTS, chartKey: 'members', chartState: 'loading', chartError: '', chartData: null,
    tabs: TABS, tab: 'requests', tableState: 'loading', tableError: '', tableRows: [],
    activityState: 'loading', activities: [],
    init() {
      setInterval(() => { this.clock = clockTime(); }, 15000);
      this.loadStats(); this.loadEvents(); this.loadChart(); this.loadTable(); this.loadActivity();
    },
    async loadStats() {
      const res = await load('/dashboard/stats', { new_days: this.newRange });
      this.statsState = res.state; this.stats = res.data || {};
    },
    // مقدار ناموجود «---» است و با صفر واقعی فرق دارد.
    value(key) {
      const raw = this.stats[key]; const v = raw?.value ?? raw;
      return typeof v === 'number' ? fa(v) : '---';
    },
    note(key, fallback) {
      if (this.statsState === 'loading') return 'در حال دریافت…';
      if (this.statsState === 'disconnected') return 'پس از اتصال به بک‌اند';
      if (this.value(key) === '---') return 'داده در دسترس نیست';
      const s = this.stats[key];
      if (typeof s?.previous === 'number' && s.previous > 0) {
        const pct = Math.round(((s.value - s.previous) / s.previous) * 100);
        return `${pct >= 0 ? '▲' : '▼'} ${fa(Math.abs(pct))}٪ نسبت به بازهٔ قبل`;
      }
      return fallback;
    },
    async loadChart() {
      const res = await load('/dashboard/charts', { range: this.range });
      this.chartState = res.state; this.chartError = res.message || ''; this.chartData = res.data;
    },
    get chart() {
      const meta = CHARTS[this.chartKey];
      const d = this.chartData?.[this.chartKey];
      let labels = meta.fixed || [];
      let units = [];
      if (d?.series?.length) {
        if (meta.fixed) units = d.series.map((v) => [v]);
        else { labels = (d.labels || []).map((l) => monthName(fromISO(l))); units = labels.map((_, i) => d.series.map((s) => s[i] ?? 0)); }
      }
      const max = Math.max(0, ...units.flat());
      const top = max ? Math.ceil(max / 4) * 4 : 0;
      return {
        meta, labels,
        hasData: units.length > 0,
        scale: top ? [4, 3, 2, 1, 0].map((i) => fa((top / 4) * i)) : ['', '', '', '', fa(0)],
        units: units.map((u, i) => ({ key: i, bars: u.map((v, j) => ({ j, h: top ? (v / top) * 100 : 0, text: `${labels[i]}: ${fa(v)}` })) })),
      };
    },
    barClass: (j) => ['bar-submitted', 'bar-completed', 'bar-pending'][j % 3],
    async loadTable() {
      const t = TABS[this.tab]; const asked = this.tab;
      this.tableState = 'loading';
      const res = await load(t.path, { ...t.params, per_page: 5 });
      if (asked !== this.tab) return;
      this.tableError = res.message || '';
      this.tableRows = (res.data?.items || []).map((r) => ({ id: r.id, cells: t.cells(r) }));
      this.tableState = res.state;
    },
    setTab(k) { this.tab = k; this.loadTable(); },
    async loadActivity() {
      const res = await load('/activities', { per_page: 4 });
      this.activityState = res.state;
      this.activities = (res.data?.items || []).map((a) => ({ ...a, time: dateTime(a.created_at) }));
    },
  }));
}
