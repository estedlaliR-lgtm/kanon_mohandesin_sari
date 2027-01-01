// تنها منبع منوی پنل اعضا (ترتیب مطابق بخش ۵ سند).
const i = (id, label, icon) => ({ id, label, icon, href: `/member/${id}/` });
export const NAV = [
  { title: '', items: [i('dashboard', 'پیشخوان', 'home')] },
  { title: 'حساب من', items: [i('profile', 'پروفایل و اطلاعات شخصی', 'user'), i('membership', 'عضویت و کارت عضویت', 'card')] },
  { title: 'خدمات', items: [i('requests', 'درخواست‌های من', 'check'), i('payments', 'پرداخت‌ها', 'wallet'), i('courses', 'دوره‌ها و سوابق آموزشی', 'cap'),
    i('events', 'رویدادها', 'ticket'), i('calendar', 'تقویم شخصی', 'calendar'), i('documents', 'مدارک و فایل‌های من', 'folder')] },
  { title: 'ارتباط', items: [i('messages', 'پیام‌ها و ارتباط با کانون', 'mail'), i('notifications', 'اعلان‌ها و اطلاعیه‌ها', 'bell'), i('settings', 'تنظیمات حساب کاربری', 'gear')] },
];
