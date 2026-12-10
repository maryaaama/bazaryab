// lib/n8n.js
// تماس با وب‌هوک n8n که فایل اکسل آگهی‌های دیوار را می‌سازد.

const DEFAULT_WEBHOOK_URL = "http://localhost:5678/webhook/divar-to-excel";
const TIMEOUT_MS = 120 * 1000;

export class N8nError extends Error {
  constructor(message, { status = 502, detail = "" } = {}) {
    super(message);
    this.name = "N8nError";
    this.status = status;
    this.detail = detail;
  }
}

export function getWebhookUrl() {
  const fromEnv = process.env.N8N_WEBHOOK_URL;
  return (fromEnv && fromEnv.trim()) || DEFAULT_WEBHOOK_URL;
}

// روی Vercel آدرس localhost به خود سرور Vercel اشاره می‌کند، نه به n8n روی سیستم شما.
export function isLocalWebhookOnServer(url = getWebhookUrl()) {
  if (!process.env.VERCEL) return false;
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

function basicAuthHeader() {
  const user = process.env.N8N_BASIC_USER;
  if (!user) return null;
  const pass = process.env.N8N_BASIC_PASS || "";
  return "Basic " + Buffer.from(user + ":" + pass).toString("base64");
}

function messageForStatus(status) {
  if (status === 404) {
    return "وب‌هوک n8n پیدا نشد (404). ورک‌فلو را Active کن و N8N_WEBHOOK_URL را چک کن.";
  }
  if (status === 401 || status === 403) {
    return "n8n درخواست را رد کرد (401/403). اگر وب‌هوک Basic Auth دارد، N8N_BASIC_USER و N8N_BASIC_PASS را تنظیم کن.";
  }
  if (status >= 500) return "n8n هنگام ساخت فایل اکسل خطا داد.";
  return "n8n پاسخ ناموفق داد (HTTP " + status + ").";
}

/**
 * لینک دیوار را به وب‌هوک n8n می‌فرستد و بایت‌های فایل xlsx را برمی‌گرداند.
 * @param {{ link: string, pages?: number }} params
 * @returns {Promise<Buffer>}
 */
export async function requestDivarXlsx({ link, pages = 1 }) {
  const url = getWebhookUrl();
  if (isLocalWebhookOnServer(url)) {
    throw new N8nError(
      "آدرس n8n روی localhost است و از سرور Vercel در دسترس نیست. N8N_WEBHOOK_URL را در Vercel روی آدرس عمومی n8n تنظیم کن.",
      { status: 503, detail: url }
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const auth = basicAuthHeader();
  const headers = {
    "Content-Type": "application/json",
    Accept:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  if (auth) headers.Authorization = auth;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ link, pages }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new N8nError(messageForStatus(res.status), {
        status: 502,
        detail: "HTTP " + res.status + " از " + url + " :: " + text.slice(0, 400),
      });
    }

    const contentType = res.headers.get("content-type") || "";
    const buffer = Buffer.from(await res.arrayBuffer());
    // xlsx یک آرشیو zip است؛ به Content-Type اعتماد نمی‌کنیم چون n8n ممکن است
    // آن را octet-stream برگرداند.
    const isZip = buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;

    if (!isZip) {
      throw new N8nError(
        "پاسخ n8n فایل اکسل نبود. احتمالاً ورک‌فلو خطا داده یا خروجی JSON برگردانده است.",
        {
          status: 502,
          detail:
            "content-type: " +
            contentType +
            " :: " +
            buffer.toString("utf8").slice(0, 400),
        }
      );
    }

    return buffer;
  } catch (err) {
    if (err && err.name === "AbortError") {
      throw new N8nError("n8n در مدت ۲ دقیقه پاسخ نداد.", { status: 504 });
    }
    if (err instanceof N8nError) throw err;
    throw new N8nError("اتصال به n8n برقرار نشد. مطمئن شو n8n بالا است.", {
      status: 502,
      detail: ((err && err.code) || "") + " " + ((err && err.message) || ""),
    });
  } finally {
    clearTimeout(timer);
  }
}
