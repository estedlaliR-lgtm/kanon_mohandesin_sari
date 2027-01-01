// قاب پنل اعضا: منو، هدر، تم، شمارنده‌ها، خروج و پنجرهٔ تأیید.
import { load, send, demoMode, connected } from './api.js';
import { fa, safeImg } from './format.js';

const KEYS = { open: 'kanoon-member-sidebar-open', collapsed: 'kanoon-member-sidebar-collapsed', theme: 'kanoon-member-theme' };
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* اختیاری */ } };

export function registerShell(Alpine) {
  Alpine.store('app', { demo: demoMode, connected: connected() });
  Alpine.store('confirm', {
    open: false, title: '', message: '', okLabel: 'تأیید', single: false, resolve: null,
    ask({ title, message, okLabel = 'تأیید', single = false }) {
      Object.assign(this, { title, message, okLabel, single, open: true });
      return new Promise((resolve) => { this.resolve = resolve; });
    },
    answer(v) { this.open = false; this.resolve?.(v); this.resolve = null; },
  });

  Alpine.data('shell', () => ({
    isMobile: false, isOpen: true, isCollapsed: false, activeItem: 'dashboard', pageTitle: '', isDark: true,
    accountOpen: false, me: null, unreadNotes: 0, unreadMessages: 0, fa, safeImg,
    get name() { return this.me?.name || 'عضو کانون'; },
    init() {
      this.activeItem = document.body.dataset.nav;
      this.pageTitle = document.body.dataset.title;
      this.isDark = read(KEYS.theme) !== 'light';
      this.applyTheme();
      const mq = window.matchMedia('(max-width: 767px)');
      const onViewport = () => {
        this.isMobile = mq.matches;
        this.isCollapsed = !mq.matches && read(KEYS.collapsed) === 'true';
        this.isOpen = mq.matches ? false : read(KEYS.open) !== 'false';
      };
      onViewport();
      mq.addEventListener('change', onViewport);
      window.addEventListener('member:changed', () => this.counts());
      this.counts();
    },
    async counts() {
      const [me, notes, msgs] = await Promise.all([load('/me'), load('/me/notifications'), load('/me/messages')]);
      this.me = me.data;
      this.unreadNotes = (notes.data?.items || []).filter((n) => !n.read).length;
      this.unreadMessages = (msgs.data?.items || []).filter((m) => m.unread).length;
    },
    toggleSidebar() { this.isOpen = !this.isOpen; if (!this.isMobile) save(KEYS.open, this.isOpen); },
    closeSidebar() { this.isOpen = false; },
    closeOnMobile() { if (this.isMobile) this.closeSidebar(); },
    toggleCollapsed() { this.isCollapsed = !this.isCollapsed; save(KEYS.collapsed, this.isCollapsed); },
    toggleTheme() { this.isDark = !this.isDark; this.applyTheme(); save(KEYS.theme, this.isDark ? 'dark' : 'light'); },
    applyTheme() { document.documentElement.classList.toggle('dark', this.isDark); document.documentElement.classList.toggle('light', !this.isDark); },
    async logout() {
      this.accountOpen = false;
      const real = connected() && !demoMode;
      const ok = await this.$store.confirm.ask({ title: 'خروج از حساب', okLabel: 'خروج', message: real ? 'از حساب خود خارج می‌شوید؟' : 'احراز هویت هنوز متصل نیست و نشست واقعی وجود ندارد. به صفحهٔ ورود منتقل می‌شوید و دادهٔ آزمایشی این برگه پاک می‌شود.' });
      if (!ok) return;
      const res = await send('POST', '/auth/logout');
      if (real && !res.ok) { await this.$store.confirm.ask({ title: 'خروج انجام نشد', message: res.message, okLabel: 'باشه', single: true }); return; }
      location.href = '/login/';
    },
  }));
}
