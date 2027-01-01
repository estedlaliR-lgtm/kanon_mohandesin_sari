// تنها منبع منوی پنل؛ هم در زمان Build (vite-plugin) و هم در مرورگر استفاده می‌شود.
const s = (label, href) => ({ label, href });
export const NAV_GROUPS = [
  { id: 'main', title: 'منوی اصلی', icon: 'home', items: [
    { id: 'dashboard', label: 'پیشخوان', href: '/admin/', icon: 'home' },
  ] },
  { id: 'kanoon', title: 'مدیریت کانون', icon: 'building', items: [
    { id: 'members', label: 'مدیریت اعضا', href: '/admin/members/', icon: 'users', perm: 'members.view', sub: [
      s('فهرست اعضا', '/admin/members/'), s('درخواست‌های عضویت', '/admin/members/requests/'), s('اعضای جدید', '/admin/members/?view=new'),
      s('غیرفعال یا تعلیق‌شده', '/admin/members/?view=inactive'), s('دسته‌بندی و فیلتر اعضا', '/admin/members/?view=filters') ] },
    { id: 'content', label: 'مدیریت محتوا', href: '/admin/content/', icon: 'doc', perm: 'content.view', sub: [
      s('همه مطالب و اخبار', '/admin/content/'), s('افزودن مطلب جدید', '/admin/content/create/'), s('دسته‌بندی‌ها و برچسب‌ها', '/admin/content/categories/'),
      s('صفحات سایت', '/admin/content/pages/'), s('اطلاعیه‌ها', '/admin/content/notices/'), s('پیش‌نویس‌ها', '/admin/content/?view=drafts'), s('مطالب منتشرشده', '/admin/content/?view=published') ] },
    { id: 'events', label: 'رویدادها و برنامه‌ها', href: '/admin/events/', icon: 'calendar', perm: 'events.view', sub: [
      s('همه رویدادها', '/admin/events/'), s('افزودن رویداد', '/admin/events/create/'), s('تقویم رویدادها', '/admin/events/calendar/'),
      s('ثبت‌نام‌کنندگان', '/admin/events/registrations/'), s('رویدادهای گذشته', '/admin/events/?view=past') ] },
    { id: 'messages', label: 'پیام‌ها و ارتباطات', href: '/admin/messages/', icon: 'mail', perm: 'messages.view', sub: [
      s('پیام‌های دریافتی', '/admin/messages/'), s('خوانده‌نشده‌ها', '/admin/messages/?view=unread'), s('پاسخ‌داده‌شده‌ها', '/admin/messages/?view=answered'),
      s('فرم تماس با ما', '/admin/messages/?view=contact'), s('آرشیو پیام‌ها', '/admin/messages/?view=archive') ] },
    { id: 'media', label: 'رسانه و فایل‌ها', href: '/admin/media/', icon: 'image', perm: 'media.view', sub: [
      s('کتابخانه رسانه', '/admin/media/'), s('تصاویر', '/admin/media/?view=images'), s('اسناد و فایل‌ها', '/admin/media/?view=documents'), s('بارگذاری فایل', '/admin/media/?view=upload') ] },
  ] },
  { id: 'oversight', title: 'گزارش و دسترسی', icon: 'chart', items: [
    { id: 'reports', label: 'گزارش‌ها و آمار', href: '/admin/reports/', icon: 'chart', perm: 'reports.view' },
    { id: 'admins', label: 'مدیران و دسترسی‌ها', href: '/admin/admins/', icon: 'shield', perm: 'admins.view', sub: [
      s('فهرست مدیران', '/admin/admins/'), s('افزودن مدیر', '/admin/admins/create/'), s('نقش‌ها و مجوزها', '/admin/admins/roles/'), s('سوابق فعالیت مدیران', '/admin/admins/activity/') ] },
  ] },
  { id: 'system', title: 'سیستم', icon: 'gear', items: [
    { id: 'settings', label: 'تنظیمات سایت', href: '/admin/settings/', icon: 'gear', perm: 'settings.view' },
  ] },
];
