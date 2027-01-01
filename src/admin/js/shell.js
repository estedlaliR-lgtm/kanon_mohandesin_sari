// قاب پنل: سایدبار (اقتباس از sidebar.js مرجع)، هدر، حساب، جست‌وجو و پنجرهٔ تأیید.
import { NAV_GROUPS } from './nav.js';
import { load, send, demoMode, connected } from './api.js';

const KEYS = { open: 'kanoon-admin-sidebar-open', collapsed: 'kanoon-admin-sidebar-collapsed', theme: 'kanoon-admin-theme' };
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* ذخیره‌سازی اختیاری است */ } };

const ALL_LINKS = NAV_GROUPS.flatMap((g) => g.items.flatMap((i) => (i.sub || [i]).map((x) => ({ href: x.href, label: i.sub ? `${i.label} › ${x.label}` : x.label, perm: i.perm }))));

export function registerShell(Alpine) {
  Alpine.store('app', {
    me: null,
    demo: demoMode,
    connected: connected(),
    // پنهان‌کردن در رابط کاربری امنیت نیست؛ سرور باید همین مجوزها را اعمال کند.
    can(perm) { return !this.me?.permissions || this.me.permissions.includes(perm); },
  });
  Alpine.store('confirm', {
    open: false, title: '', message: '', irreversible: false, okLabel: 'تأیید', resolve: null,
    ask({ title, message, irreversible = false, okLabel = 'تأیید' }) {
      Object.assign(this, { title, message, irreversible, okLabel, open: true });
      return new Promise((resolve) => { this.resolve = resolve; });
    },
    answer(v) { this.open = false; this.resolve?.(v); this.resolve = null; },
  });

  Alpine.data('shell', () => ({
    isMobile: false, isOpen: true, isCollapsed: false, openGroup: 'main', openItem: '', activeItem: 'dashboard',
    isDark: true, accountOpen: false, query: '', unread: 0, pageTitle: 'پیشخوان',
    get adminName() { return this.$store.app.me?.name || 'مدیر سامانه'; },
    get results() {
      const q = this.query.trim().replace(/ي/g, 'ی').replace(/ك/g, 'ک');
      return q ? ALL_LINKS.filter((l) => l.label.includes(q) && this.can(l.perm)).slice(0, 8) : [];
    },
    can(perm) { return !perm || this.$store.app.can(perm); },
    async init() {
      this.activeItem = document.body.dataset.nav || 'dashboard';
      this.pageTitle = document.body.dataset.title || 'پیشخوان';
      this.openGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.id === this.activeItem))?.id || 'main';
      this.isDark = read(KEYS.theme) !== 'light';
      this.applyTheme();
      const mq = window.matchMedia('(max-width: 767px)');
      const onViewport = () => {
        this.isMobile = mq.matches;
        this.isCollapsed = !mq.matches && read(KEYS.collapsed) === 'true';
        this.isOpen = mq.matches ? false : read(KEYS.open) !== 'false';
        this.openItem = mq.matches ? this.activeItem : '';
      };
      onViewport();
      mq.addEventListener('change', onViewport);
      window.addEventListener('resize', () => { if (!this.isMobile) this.openItem = ''; });
      const me = await load('/me');
      if (me.state === 'ready') this.$store.app.me = me.data;
      const stats = await load('/dashboard/stats');
      const u = stats.data?.messages_unread;
      this.unread = Number(u?.value ?? u ?? 0);
    },
    isCurrent(href) {
      const u = new URL(href, location.origin);
      return u.pathname === location.pathname && (u.searchParams.get('view') || '') === (new URLSearchParams(location.search).get('view') || '');
    },
    toggleSidebar() {
      this.isOpen = !this.isOpen;
      if (!this.isMobile) save(KEYS.open, this.isOpen);
      this.openItem = this.isMobile && this.isOpen ? this.activeItem : '';
    },
    closeSidebar() { this.isOpen = false; this.openItem = ''; },
    closeOnMobile() { if (this.isMobile) this.closeSidebar(); },
    toggleCollapsed() { this.isCollapsed = !this.isCollapsed; this.openItem = ''; save(KEYS.collapsed, this.isCollapsed); },
    toggleGroup(id) {
      this.openItem = '';
      if (this.isCollapsed) { this.isCollapsed = false; save(KEYS.collapsed, false); this.openGroup = id; return; }
      this.openGroup = this.openGroup === id ? '' : id;
    },
    toggleSub(event, id) {
      if (this.openItem === id) { this.openItem = ''; return; }
      this.openItem = id;
      if (this.isMobile) return;
      const li = event.currentTarget.closest('li');
      const panel = li.querySelector('.sidebar-submenu-collapse');
      this.$nextTick(() => {
        const top = Math.max(8, Math.min(li.getBoundingClientRect().top - 10, window.innerHeight - panel.offsetHeight - 8));
        panel.style.setProperty('--fly-top', `${top}px`);
      });
    },
    // کلیک روی عنوان منو زیرمنو را باز می‌کند؛ کلیک دوم (یا Ctrl) به صفحهٔ اصلی بخش می‌رود.
    openSub(event, id) {
      if (event.ctrlKey || event.metaKey || this.openItem === id) return;
      event.preventDefault();
      this.toggleSub(event, id);
    },
    outsideClick(e) { if (!this.isMobile && !e.target.closest('.nav-item-flyout')) this.openItem = ''; },
    goFirstResult() { if (this.results[0]) location.href = this.results[0].href; },
    toggleTheme() { this.isDark = !this.isDark; this.applyTheme(); save(KEYS.theme, this.isDark ? 'dark' : 'light'); },
    applyTheme() {
      document.documentElement.classList.toggle('dark', this.isDark);
      document.documentElement.classList.toggle('light', !this.isDark);
    },
    async logout() {
      this.accountOpen = false;
      const ok = await this.$store.confirm.ask({ title: 'خروج از حساب', message: connected() && !demoMode ? 'از حساب مدیریت خارج می‌شوید؟' : 'احراز هویت هنوز متصل نیست و نشست فعالی وجود ندارد. به صفحهٔ ورود منتقل می‌شوید.', okLabel: 'خروج' });
      if (!ok) return;
      if (connected() && !demoMode) {
        const res = await send('POST', '/auth/logout');
        if (!res.ok) { await this.$store.confirm.ask({ title: 'خروج انجام نشد', message: res.message, okLabel: 'باشه' }); return; }
      }
      location.href = '/login/';
    },
  }));
}
