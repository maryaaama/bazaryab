# اتصال پروژه به n8n و خروجی اکسل

این پروژه دیگر آگهی‌ها را در Supabase ذخیره نمی‌کند. جریان کار:

```
ادمین لینک دیوار را وارد می‌کند
        │
        ▼
POST /api/export        (Next.js API route)
        │
        ▼
POST http://localhost:5678/webhook/divar-to-excel   (ورک‌فلوی n8n)
        │  ورک‌فلو صفحه را واکشی و آگهی‌ها را استخراج می‌کند
        ▼
فایل xlsx برمی‌گردد
        │
        ├─ در data/exports/divar-<id>.xlsx ذخیره می‌شود
        ├─ متادیتا در data/exports/<id>.json
        └─ در پاسخ به مرورگر، دانلود شروع می‌شود
```

## راه‌اندازی

1. ورک‌فلوی `divar-to-excel.json` را در n8n Import کن و **Active** کن.
   (مسیر وب‌هوک: `divar-to-excel`)
2. مطمئن شو n8n در دسترس است: `curl -i http://localhost:5678/healthz`
3. در `.env.local`:

```env
N8N_WEBHOOK_URL=http://localhost:5678/webhook/divar-to-excel
# اگر وب‌هوک Basic Auth دارد:
# N8N_BASIC_USER=admin
# N8N_BASIC_PASS=admin
```

4. `npm run dev` (تغییر `.env.local` باعث ری‌استارت dev server می‌شود).

> نکته: اگر وب‌هوک **فعال** نباشد، n8n برای مسیر `/webhook/...` پاسخ 404 می‌دهد و
> سایت پیام «وب‌هوک n8n پیدا نشد» را نشان می‌دهد. برای تست بدون فعال‌سازی می‌توانی
> موقتاً آدرس را به `/webhook-test/divar-to-excel` تغییر دهی و در n8n دکمهٔ
> *Execute workflow* را بزنی.

## APIها

| مسیر | متد | کار |
|---|---|---|
| `/api/export` | POST | `{ "link": "...", "pages": 1 }` → ساخت و ذخیرهٔ اکسل |
| `/api/exports` | GET | لیست آرشیو (جدیدترین اول) |
| `/api/exports?id=...` | DELETE | حذف یک فایل از آرشیو |
| `/api/exports/<id>` | GET | دانلود فایل |

## خطاهای رایج

| پیام | علت |
|---|---|
| «وب‌هوک n8n پیدا نشد (404)» | ورک‌فلو Active نیست یا `N8N_WEBHOOK_URL` غلط است |
| «اتصال به n8n برقرار نشد» | n8n خاموش است یا پورت ۵۶۷۸ در دسترس نیست |
| «پاسخ n8n فایل اکسل نبود» | ورک‌فلو خطا داده و JSON برگردانده؛ در n8n اجرای آخر را ببین |
| «فقط لینک‌های divar.ir پذیرفته می‌شوند» | اعتبارسنجی سمت سرور (جلوگیری از SSRF) |

## فایل‌های قدیمی

این مسیرها/کامپوننت‌ها دیگر توسط UI استفاده نمی‌شوند و می‌توانی بعداً پاکشان کنی:

- `pages/api/ads.js`, `pages/api/ads_full.js`, `pages/api/clear.js`
- `pages/api/update_status.js`, `pages/api/update_seen.js`, `pages/api/users.js`, `pages/api/admin-filters.js`
- `pages/api/auth/send-to-n8n.js`, `pages/api/send-link.js`
- `components/AdsTable.js`, `components/AdsFullTable.js`, `components/AdminFiltersNeon.js`
- `lib/supabaseClient.js`, `lib/filters.js`

## نسخهٔ دمو روی Vercel

n8n روی Docker سیستم محلی اجرا می‌شود و سرور Vercel به آن دسترسی ندارد. برای همین
روی Vercel سایت خودکار در **حالت دمو** اجرا می‌شود (وقتی `N8N_WEBHOOK_URL` خالی است یا به
`localhost` اشاره می‌کند):

- ورود فقط با نام کاربری `demo` و رمز `demo1234`؛ ثبت‌نام غیرفعال است.
- آگهی‌ها از یک فایل اکسل نمونه (`lib/demo/sample-xlsx.js`) خوانده می‌شوند.
- «دریافت اکسل» به‌جای n8n همان فایل نمونه را برمی‌گرداند.
- تغییر وضعیت و مسئول آگهی فقط در حافظهٔ سرور می‌ماند؛ حذف فایل غیرفعال است.

کنترل دستی: `DEMO_MODE=1` دمو را روشن و `DEMO_MODE=0` خاموش می‌کند.
روی سیستم محلی (بدون این متغیرها) همه‌چیز مثل قبل با `data/` و n8n کار می‌کند.
