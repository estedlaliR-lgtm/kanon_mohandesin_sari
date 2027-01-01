# پنل مدیریت کانون — راهنمای اتصال به بک‌اند

## اجرا
- توسعه: `npm run dev` سپس `/admin/`
- دادهٔ آزمایشی (فقط dev، در Build وجود ندارد): `/admin/?demo=1` ؛ خاموش‌کردن: `?demo=0`
- Build: `npm run build`
- پس از تغییر کلاس‌های Tailwind در partialها: `npm run css:admin`

## اتصال
در فایل `.env` (خارج از Git): `VITE_ADMIN_API_BASE=/api/admin` و سپس Build دوباره.
تا تنظیم نشدن آن، همهٔ بخش‌ها «آماده اتصال» هستند و چیزی ذخیره نمی‌شود.

## امنیت (پیش از انتشار الزامی)
- فایل‌های `/admin/` ایستا و **عمومی** هستند؛ سرور باید این مسیر و همهٔ APIها را فقط برای مدیر واردشده باز کند.
- نشست با کوکی `HttpOnly` ؛ برای درخواست‌های تغییردهنده، کوکی `XSRF-TOKEN` در سرآیند `X-XSRF-TOKEN` فرستاده می‌شود.
- مجوزها باید در سرور بررسی شوند؛ پنهان‌کردن دکمه‌ها امنیت نیست. حذف وابستگی‌دار، اعتبارسنجی و محدودیت فایل نیز با سرور است.
- فرم ورود فعلی (`/login/`) به سرویس احراز هویت وصل نیست.

## قرارداد API
فهرست‌ها: `GET /{res}?q&status&from&to&sort&dir&page&per_page&view` → `{ "items": [], "total": 0 }`
تاریخ‌ها ISO میلادی (`2026-12-23`)؛ نمایش شمسی در رابط. خطا: کد HTTP + `{ "message": "..." }`.

| مسیر | کاربرد |
|---|---|
| `GET /me` | `{name, email, permissions?: ["members.view", "members.sensitive", ...]}` |
| `PATCH /me`, `POST /auth/logout` | حساب و خروج |
| `GET /dashboard/stats?new_days` | `members_total, members_active, members_inactive, requests_pending, members_new, content_published, content_drafts, content_scheduled, events_upcoming, event_registrations, messages_unread` ؛ هر کدام عدد یا `{value, previous}` |
| `GET /dashboard/charts?range` | `{members:{labels:[ISO],series:[[ثبت‌نام],[تأیید]]}, content:{labels,series:[[]]}, events:{labels,series:[[]]}, requests:{series:[در انتظار, تأیید, رد]}}` |
| `/members`, `/members/{id}` | GET, POST, PATCH, DELETE |
| `/membership-requests/{id}` | GET, PATCH `{status}` ؛ `POST .../notes {text}` |
| `/posts`, `/categories`, `/pages`, `/notices`, `/events` (+`/{id}`) | GET, POST, PATCH, DELETE |
| `GET /registrations?event_id` | ثبت‌نام‌کنندگان |
| `/messages/{id}` | GET, PATCH, DELETE ؛ `POST .../replies {text}` (موفقیت فقط پس از ارسال واقعی) |
| `GET/POST /media`, `DELETE /media/{id}` | آیتم: `{id,name,type,size,url,created_at}` ؛ آپلود multipart با کلید `files` |
| `GET /media/limits` | `{max_bytes, types:[]}` |
| `GET /reports/{type}?from&to` | `{labels, values, columns, rows}` |
| `/admins` (+`/{id}`), `GET /activities` | مدیران و لاگ |
| `GET /roles`, `PUT /roles/{role}` | `{grants:{role:["content.edit"]}}` |
| `GET/PATCH /settings` | تنظیمات؛ فرم‌های دارای فایل: multipart با فیلد `data` (JSON) |
