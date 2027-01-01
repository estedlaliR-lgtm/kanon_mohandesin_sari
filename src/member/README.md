# پنل اعضا — راهنمای اجرا و اتصال به بک‌اند

## اجرا
`npm ci` سپس `npm run dev` و آدرس `/member/` — یا `npm run build`.

## دادهٔ آزمایشی
- تا `VITE_MEMBER_API_BASE` تنظیم نشده، دادهٔ آزمایشی برچسب‌دار **به‌طور پیش‌فرض روشن است** (در Build هم).
- `?demo=0` حالت خالی «آماده اتصال» را نشان می‌دهد؛ `?demo=1` برمی‌گرداند.
- پیش از انتشار عمومی بدون بک‌اند: `VITE_MEMBER_DEMO=off`.
- تغییرات آزمایشی فقط در sessionStorage همان برگه می‌ماند. با تنظیم API خودکار خاموش می‌شود.

## متغیرها (`.env`)
    VITE_MEMBER_API_BASE=/api/member
    VITE_PAYMENT_ENABLED=true      # فقط پس از آماده‌شدن درگاه در سرور

## قرارداد API (نسبت به BASE)
سرور عضو را **فقط از نشست** (کوکی HttpOnly) می‌شناسد. برای درخواست‌های تغییردهنده سرآیند `X-XSRF-TOKEN` از کوکی `XSRF-TOKEN` فرستاده می‌شود.
تاریخ‌ها ISO میلادی؛ مبلغ‌ها تومان؛ خطا = کد HTTP و `{ "message": "..." }`؛ فرم دارای فایل = multipart با فیلد `data` (JSON) و فایل‌ها.

| مسیر | پاسخ / ورودی |
|---|---|
| `GET /me` | `{name, avatar_url}` |
| `GET/PATCH /me/profile` | `first_name,last_name,national_id,birth_date,mobile,email,address,degree,field,specialty,job_title,workplace,skills,avatar_url` |
| `POST /me/avatar` | multipart `avatar` |
| `GET /me/membership` | `{number,type,status,started_at,expires_at,qr_url,renewals:[{date,expires_at,note}]}` |
| `GET/POST /me/requests`, `PATCH /me/requests/{id}` | `{items:[{id,type,subtype,recipient,title,body,status,reply,created_at,updated_at,attachments:[{name,size,url}]}]}` |
| `GET /me/payments`, `GET /me/payments/{id}` | `{id,title,amount,date,due_date,status,ref,kind,receipt_url}` |
| `POST /me/payments/{id}/start` | `{redirect_url}` (https) |
| `GET /courses`, `GET /events` | `{items:[{id,title,description,teacher,start_date,time,location,capacity,remaining,fee,deadline,conditions,cancellable,cancelled,notice,registration:{status,certificate_url}}]}` |
| `POST/DELETE /courses/{id}/registration` (و events) | ثبت‌نام / لغو |
| `GET /me/calendar` | `{items:[{id,date,time,type,title,location,href}]}` — type: `course,event,membership,meeting` |
| `GET/POST /me/documents`, `POST /me/documents/{id}/file`, `DELETE /me/documents/{id}` | `{items:[...], issued:[{id,name,created_at,url}]}` |
| `GET/POST /me/messages`, `PATCH /me/messages/{id}`, `POST /me/messages/{id}/replies` | `{items:[{id,department,subject,status,unread,created_at,thread:[{from:'member'|'kanoon',text,at,attachments}]}]}` |
| `GET /me/notifications`, `PATCH /me/notifications/{id}`, `POST /me/notifications/read-all` | `{items:[{id,type,title,body,href,at,read}]}` — `href` فقط با `/member/` |
| `GET/PATCH /me/preferences`, `POST /me/password`, `POST /auth/logout` | |

وضعیت‌ها در `js/format.js`. کلیدهای عضویت، درخواست و پیام با پنل مدیریت یکی است؛ کلیدهای تازه: عضویت `pending,expired,needs_documents`، درخواست `closed`.

## محل اتصال‌ها
API: `js/api.js` · پرداخت: `js/payment.js` · دادهٔ نمونه: `js/demo.js`.

## امنیت (پیش از انتشار الزامی)
صفحه‌های `/member/` ایستا و عمومی‌اند. احراز هویت، مالکیت داده، قواعد ثبت‌نام، اعتبارسنجی و کنترل فایل باید **در سرور** اعمال شوند؛ مسیرهای مدیریت برای عضو بسته باشند. QR واقعی باید تصویر امضاشدهٔ سرور (`qr_url`) باشد.
