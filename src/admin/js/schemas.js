// تعریف ستون‌ها، فیلترها، فرم‌ها و جزئیات هر بخش.
const col = (key, label, type) => ({ key, label, type });
const f = (name, label, type = 'text', extra = {}) => ({ name, label, type, ...extra });
const opts = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));

export const STATUS = {
  member: { active: 'فعال', inactive: 'غیرفعال', suspended: 'تعلیق‌شده' },
  request: { new: 'در انتظار بررسی', reviewing: 'در حال بررسی', approved: 'تأییدشده', rejected: 'ردشده', needs_documents: 'نیازمند تکمیل مدارک' },
  content: { draft: 'پیش‌نویس', pending: 'در انتظار انتشار', published: 'منتشرشده', scheduled: 'زمان‌بندی‌شده', archived: 'بایگانی‌شده' },
  event: { draft: 'پیش‌نویس', published: 'منتشرشده', registering: 'در حال ثبت‌نام', full: 'تکمیل ظرفیت', held: 'برگزارشده', cancelled: 'لغوشده' },
  message: { new: 'جدید', read: 'خوانده‌شده', following: 'در حال پیگیری', answered: 'پاسخ‌داده‌شده', archived: 'آرشیوشده' },
  account: { active: 'فعال', inactive: 'غیرفعال' },
};
export const ROLES = { super_admin: 'مدیر ارشد', members_manager: 'مدیر اعضا', content_manager: 'مدیر محتوا', events_manager: 'مدیر رویدادها', communications_manager: 'مدیر ارتباطات', media_manager: 'مدیر رسانه', reports_manager: 'مدیر گزارش‌ها' };

const del = (perm) => ({ type: 'delete', label: 'حذف', perm });
const go = (label, href, perm) => ({ type: 'link', label, href, perm });
const patch = (label, field, value, perm, when) => ({ type: 'patch', label, field, value, perm, when });

const memberForm = [
  f('first_name', 'نام', 'text', { required: true }), f('last_name', 'نام خانوادگی', 'text', { required: true }),
  f('membership_no', 'شماره عضویت'), f('national_id', 'کد ملی', 'nationalId'),
  f('mobile', 'شماره موبایل', 'mobile', { required: true }), f('email', 'ایمیل', 'email'),
  f('field', 'رشته / تخصص'), f('grade', 'پایه یا سطح حرفه‌ای'),
  f('joined_at', 'تاریخ عضویت (شمسی)', 'date'), f('status', 'وضعیت عضویت', 'select', { options: opts(STATUS.member), required: true }),
  f('address', 'نشانی', 'textarea', { wide: true }), f('documents', 'مدارک', 'file', { wide: true, multiple: true }),
];
const contentForm = [
  f('title', 'عنوان', 'text', { required: true, wide: true }), f('summary', 'خلاصه', 'textarea', { wide: true }),
  f('body', 'متن', 'textarea', { required: true, wide: true, rows: 10 }),
  f('category', 'دسته‌بندی', 'select', { source: '/categories', options: [] }), f('tags', 'برچسب‌ها (با ویرگول)'),
  f('author', 'نویسنده'), f('image_id', 'تصویر شاخص', 'media'),
  f('status', 'وضعیت', 'select', { options: opts(STATUS.content), required: true }),
  f('publish_date', 'تاریخ انتشار (شمسی)', 'date', { requiredWhen: ['status', 'scheduled'] }),
];
const eventForm = [
  f('title', 'عنوان رویداد', 'text', { required: true, wide: true }), f('description', 'توضیحات', 'textarea', { wide: true }),
  f('start_date', 'تاریخ شروع (شمسی)', 'date', { required: true }), f('start_time', 'ساعت شروع', 'time', { required: true }),
  f('end_date', 'تاریخ پایان (شمسی)', 'date'), f('end_time', 'ساعت پایان', 'time'),
  f('location', 'محل برگزاری'), f('online_url', 'لینک آنلاین', 'url'),
  f('capacity', 'ظرفیت (اختیاری)', 'number'), f('image_id', 'تصویر', 'media'),
  f('status', 'وضعیت انتشار', 'select', { options: opts(STATUS.event), required: true }),
];
const adminForm = [
  f('name', 'نام و نام خانوادگی', 'text', { required: true }), f('mobile', 'شماره موبایل', 'mobile', { required: true }),
  f('email', 'ایمیل', 'email'), f('role', 'نقش', 'select', { options: opts(ROLES), required: true }),
  f('status', 'وضعیت حساب', 'select', { options: opts(STATUS.account), required: true }),
];

const memberViews = {
  list: { label: 'همه اعضا' }, new: { label: 'اعضای جدید', params: { view: 'new' } },
  inactive: { label: 'غیرفعال یا تعلیق‌شده', params: { view: 'inactive' } }, filters: { label: 'دسته‌بندی و فیلتر', params: {} },
};
const contentViews = { all: { label: 'همه مطالب' }, drafts: { label: 'پیش‌نویس‌ها', params: { status: 'draft' } }, published: { label: 'منتشرشده', params: { status: 'published' } } };

export const LISTS = {
  members: { resource: '/members', module: 'members', statuses: STATUS.member, search: 'نام، نام خانوادگی یا شماره عضویت', dates: 'تاریخ عضویت', views: memberViews,
    extraFilters: [f('field', 'رشته / تخصص')],
    columns: [col('name', 'نام و نام خانوادگی'), col('membership_no', 'شماره عضویت'), col('mobile', 'شماره تماس'), col('joined_at', 'تاریخ عضویت', 'date'), col('status', 'وضعیت عضویت', 'status')],
    create: { label: 'افزودن عضو', href: '/admin/members/create/', perm: 'members.create' },
    actions: [go('مشاهده', '/admin/members/detail/'), go('ویرایش', '/admin/members/create/', 'members.edit'),
      patch('غیرفعال‌سازی', 'status', 'inactive', 'members.edit', (r) => r.status === 'active'),
      patch('فعال‌سازی', 'status', 'active', 'members.edit', (r) => r.status !== 'active'),
      patch('تعلیق', 'status', 'suspended', 'members.edit', (r) => r.status === 'active'), del('members.delete')] },
  requests: { resource: '/membership-requests', module: 'members', statuses: STATUS.request, search: 'نام متقاضی', dates: 'تاریخ ثبت',
    columns: [col('name', 'نام و نام خانوادگی'), col('created_at', 'تاریخ ثبت درخواست', 'date'), col('type', 'نوع درخواست'), col('status', 'وضعیت بررسی', 'status'), col('reviewer', 'بررسی‌کننده')],
    actions: [go('مشاهده و بررسی', '/admin/members/requests/detail/')] },
  content: { resource: '/posts', module: 'content', statuses: STATUS.content, search: 'عنوان مطلب', dates: 'تاریخ', views: contentViews,
    columns: [col('title', 'عنوان'), col('category', 'دسته‌بندی'), col('author', 'نویسنده'), col('publish_date', 'تاریخ انتشار', 'date'), col('status', 'وضعیت', 'status')],
    create: { label: 'افزودن مطلب', href: '/admin/content/create/', perm: 'content.create' },
    actions: [go('ویرایش', '/admin/content/create/', 'content.edit'), patch('انتشار', 'status', 'published', 'content.publish', (r) => r.status !== 'published'), patch('بایگانی', 'status', 'archived', 'content.edit', (r) => r.status === 'published'), del('content.delete')] },
  categories: { resource: '/categories', module: 'content', search: 'نام دسته یا برچسب',
    columns: [col('name', 'نام'), col('kind', 'نوع'), col('description', 'توضیحات'), col('posts_count', 'تعداد مطالب', 'number')],
    create: { label: 'افزودن دسته یا برچسب', perm: 'content.create' },
    form: [f('name', 'نام', 'text', { required: true }), f('kind', 'نوع', 'select', { required: true, options: opts({ category: 'دسته‌بندی', tag: 'برچسب' }) }), f('description', 'توضیحات', 'textarea', { wide: true })],
    deleteNote: 'سرور پیش از حذف باید وابستگی مطالب را بررسی کند.', actions: [{ type: 'edit', label: 'ویرایش', perm: 'content.edit' }, del('content.delete')] },
  pages: { resource: '/pages', module: 'content', search: 'عنوان صفحه',
    columns: [col('title', 'عنوان'), col('path', 'مسیر'), col('updated_at', 'آخرین تغییر', 'date'), col('status', 'وضعیت', 'status')], statuses: STATUS.content,
    create: { label: 'افزودن صفحه', perm: 'content.create' },
    form: [f('title', 'عنوان', 'text', { required: true }), f('path', 'مسیر صفحه', 'text', { required: true }), f('body', 'محتوا', 'textarea', { wide: true, rows: 8, required: true }), f('image_id', 'تصویر صفحه', 'media'), f('seo_title', 'عنوان سئو'), f('seo_description', 'توضیح سئو'), f('status', 'وضعیت', 'select', { required: true, options: opts({ draft: 'پیش‌نویس', published: 'منتشرشده' }) })],
    preview: true, actions: [{ type: 'edit', label: 'ویرایش', perm: 'content.edit' }, del('content.delete')] },
  notices: { resource: '/notices', module: 'content', search: 'عنوان اطلاعیه',
    columns: [col('title', 'عنوان'), col('publish_date', 'انتشار', 'date'), col('expire_date', 'انقضا', 'date'), col('important', 'مهم', 'bool'), col('active', 'نمایش', 'bool')],
    create: { label: 'افزودن اطلاعیه', perm: 'content.create' },
    form: [f('title', 'عنوان', 'text', { required: true, wide: true }), f('body', 'متن', 'textarea', { wide: true }), f('publish_date', 'تاریخ انتشار (شمسی)', 'date', { required: true }), f('expire_date', 'تاریخ انقضا (شمسی)', 'date', { after: 'publish_date' }), f('important', 'اطلاعیهٔ مهم', 'checkbox'), f('active', 'نمایش فعال باشد', 'checkbox')],
    preview: true, actions: [{ type: 'edit', label: 'ویرایش', perm: 'content.edit' }, del('content.delete')] },
  events: { resource: '/events', module: 'events', statuses: STATUS.event, search: 'عنوان یا محل', dates: 'تاریخ برگزاری', views: { all: { label: 'همه و پیش‌رو' }, past: { label: 'رویدادهای گذشته', params: { view: 'past' } } },
    columns: [col('title', 'عنوان'), col('start_date', 'تاریخ شروع', 'date'), col('location', 'محل'), col('registrations_count', 'ثبت‌نام', 'number'), col('capacity', 'ظرفیت', 'number'), col('status', 'وضعیت', 'status')],
    create: { label: 'افزودن رویداد', href: '/admin/events/create/', perm: 'events.create' },
    actions: [go('ویرایش', '/admin/events/create/', 'events.edit'), go('ثبت‌نام‌ها', '/admin/events/registrations/'), patch('لغو رویداد', 'status', 'cancelled', 'events.edit', (r) => r.status !== 'cancelled' && r.status !== 'held'), del('events.delete')] },
  registrations: { resource: '/registrations', module: 'events', search: 'نام ثبت‌نام‌کننده', passParams: ['id'], dates: 'تاریخ ثبت‌نام',
    columns: [col('name', 'نام و نام خانوادگی'), col('event_title', 'رویداد'), col('mobile', 'شماره تماس'), col('created_at', 'تاریخ ثبت‌نام', 'date')], actions: [] },
  messages: { resource: '/messages', module: 'messages', statuses: STATUS.message, search: 'فرستنده یا موضوع', dates: 'تاریخ دریافت',
    views: { inbox: { label: 'دریافتی' }, unread: { label: 'خوانده‌نشده', params: { status: 'new' } }, answered: { label: 'پاسخ‌داده‌شده', params: { status: 'answered' } }, contact: { label: 'فرم تماس با ما', params: { source: 'contact' } }, archive: { label: 'آرشیو', params: { status: 'archived' } } },
    columns: [col('name', 'فرستنده'), col('contact', 'راه ارتباطی'), col('subject', 'موضوع'), col('created_at', 'تاریخ دریافت', 'date'), col('status', 'وضعیت', 'status')],
    actions: [go('مشاهده', '/admin/messages/detail/'), patch('آرشیو', 'status', 'archived', 'messages.edit', (r) => r.status !== 'archived'), del('messages.delete')] },
  admins: { resource: '/admins', module: 'admins', statuses: STATUS.account, search: 'نام مدیر',
    columns: [col('name', 'نام'), col('mobile', 'موبایل'), col('role', 'نقش', 'role'), col('last_activity', 'آخرین فعالیت', 'datetime'), col('status', 'وضعیت حساب', 'status')],
    create: { label: 'افزودن مدیر', href: '/admin/admins/create/', perm: 'admins.create' },
    actions: [go('ویرایش', '/admin/admins/create/', 'admins.edit'), patch('غیرفعال‌سازی', 'status', 'inactive', 'admins.edit', (r) => r.status === 'active'), patch('فعال‌سازی', 'status', 'active', 'admins.edit', (r) => r.status !== 'active')] },
  activity: { resource: '/activities', module: 'admins', search: 'عامل یا عملیات', dates: 'تاریخ',
    columns: [col('actor', 'انجام‌دهنده'), col('action', 'نوع عملیات'), col('target', 'مورد'), col('created_at', 'زمان', 'datetime')], actions: [] },
};

export const FORMS = {
  member: { resource: '/members', module: 'members', back: '/admin/members/', tabs: { main: { label: 'اطلاعات عضو', fields: memberForm } } },
  content: { resource: '/posts', module: 'content', back: '/admin/content/', preview: true, tabs: { main: { label: 'مطلب', fields: contentForm } } },
  event: { resource: '/events', module: 'events', back: '/admin/events/', tabs: { main: { label: 'رویداد', fields: eventForm } } },
  admin: { resource: '/admins', module: 'admins', back: '/admin/admins/', tabs: { main: { label: 'اطلاعات مدیر', fields: adminForm } } },
  settings: { resource: '/settings', module: 'settings', singleton: true, tabs: {
    general: { label: 'عمومی', fields: [f('site_name', 'نام سایت', 'text', { required: true }), f('tagline', 'توضیح کوتاه'), f('phone', 'شماره تماس رسمی', 'tel'), f('email', 'ایمیل رسمی', 'email'), f('address', 'نشانی کانون', 'textarea', { wide: true }), f('about', 'اطلاعات عمومی کانون', 'textarea', { wide: true })] },
    identity: { label: 'هویت بصری', assets: true, fields: [f('logo', 'لوگوی اصلی', 'file', { accept: 'image/*' }), f('logo_footer', 'لوگوی فوتر', 'file', { accept: 'image/*' }), f('favicon', 'فاوآیکون', 'file', { accept: 'image/png,image/svg+xml,.ico' }), f('header_text', 'متن هدر'), f('footer_text', 'متن فوتر', 'textarea', { wide: true })] },
    home: { label: 'صفحه اصلی', fields: [f('show_slider', 'نمایش اسلایدشو', 'checkbox'), f('show_notices', 'نمایش اطلاعیه‌های برجسته', 'checkbox'), f('show_news', 'نمایش آخرین اخبار', 'checkbox'), f('show_events', 'نمایش رویدادها', 'checkbox'), f('slides', 'تصاویر اسلایدها', 'file', { accept: 'image/*', multiple: true, wide: true }), f('featured', 'محتوای منتخب (عنوان‌ها)', 'textarea', { wide: true })] },
    social: { label: 'شبکه‌های اجتماعی', fields: ['instagram:اینستاگرام', 'telegram:تلگرام', 'eitaa:ایتا', 'bale:بله', 'linkedin:لینکدین'].flatMap((x) => { const [k, l] = x.split(':'); return [f(`${k}_url`, `نشانی ${l}`, 'url'), f(`${k}_visible`, `نمایش ${l} در سایت`, 'checkbox')]; }) },
    account: { label: 'حساب و امنیت', resource: '/me', fields: [f('name', 'نام نمایشی', 'text', { required: true }), f('email', 'ایمیل', 'email'), f('current_password', 'رمز عبور فعلی', 'password', { autocomplete: 'current-password' }), f('new_password', 'رمز عبور جدید (حداقل ۸ نویسه)', 'password', { minlength: 8, autocomplete: 'new-password' }), f('confirm_password', 'تکرار رمز جدید', 'password', { match: 'new_password', autocomplete: 'new-password' })] },
  } },
};

export const DETAILS = {
  member: { resource: '/members', module: 'members', back: '/admin/members/', sections: [
    ['اطلاعات هویتی و تماس', [['name', 'نام و نام خانوادگی'], ['national_id', 'کد ملی', 'sensitive'], ['mobile', 'موبایل', 'sensitive'], ['email', 'ایمیل', 'sensitive'], ['address', 'نشانی', 'sensitive']]],
    ['اطلاعات حرفه‌ای و تخصصی', [['field', 'رشته / تخصص'], ['grade', 'پایه یا سطح']]],
    ['اطلاعات عضویت', [['membership_no', 'شماره عضویت'], ['status', 'وضعیت', 'member'], ['joined_at', 'تاریخ عضویت', 'date'], ['created_at', 'تاریخ ثبت‌نام', 'date'], ['updated_at', 'آخرین به‌روزرسانی', 'date']]],
  ], lists: [['documents', 'مدارک بارگذاری‌شده'], ['history', 'سوابق تغییر وضعیت و تغییرات']],
    actions: [go('ویرایش', '/admin/members/create/', 'members.edit'), patch('غیرفعال‌سازی', 'status', 'inactive', 'members.edit', (r) => r.status === 'active'), patch('فعال‌سازی', 'status', 'active', 'members.edit', (r) => r.status !== 'active'), patch('تعلیق', 'status', 'suspended', 'members.edit', (r) => r.status === 'active'), del('members.delete')] },
  request: { resource: '/membership-requests', module: 'members', back: '/admin/members/requests/', note: true, sections: [
    ['اطلاعات متقاضی', [['name', 'نام و نام خانوادگی'], ['mobile', 'موبایل', 'sensitive'], ['email', 'ایمیل', 'sensitive'], ['field', 'رشته / تخصص'], ['type', 'نوع درخواست']]],
    ['وضعیت رسیدگی', [['status', 'وضعیت', 'request'], ['created_at', 'تاریخ ثبت', 'date'], ['reviewer', 'مدیر بررسی‌کننده'], ['reviewed_at', 'تاریخ بررسی', 'date']]],
  ], lists: [['documents', 'مدارک'], ['notes', 'یادداشت‌های داخلی']],
    actions: [patch('شروع بررسی', 'status', 'reviewing', 'members.approve'), patch('تأیید درخواست', 'status', 'approved', 'members.approve'), patch('درخواست تکمیل مدارک', 'status', 'needs_documents', 'members.approve'), patch('رد درخواست', 'status', 'rejected', 'members.approve')] },
  message: { resource: '/messages', module: 'messages', back: '/admin/messages/', reply: true, sections: [
    ['فرستنده', [['name', 'نام'], ['contact', 'راه ارتباطی'], ['created_at', 'تاریخ دریافت', 'datetime'], ['status', 'وضعیت رسیدگی', 'message']]],
    ['پیام', [['subject', 'موضوع'], ['body', 'متن پیام']]],
  ], lists: [['replies', 'پاسخ‌های ثبت‌شده']],
    actions: [patch('خوانده شد', 'status', 'read', 'messages.edit', (r) => r.status === 'new'), patch('در حال پیگیری', 'status', 'following', 'messages.edit'), patch('پاسخ‌داده‌شده', 'status', 'answered', 'messages.edit'), patch('آرشیو', 'status', 'archived', 'messages.edit'), del('messages.delete')] },
};
