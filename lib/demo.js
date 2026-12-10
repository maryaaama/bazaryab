// lib/demo.js
// حالت دمو برای نسخهٔ Vercel.
// روی Vercel نه n8n (که روی Docker سیستم محلی است) در دسترس است و نه فایل‌سیستم قابل نوشتن؛
// پس در این حالت به‌جای data/ و n8n از داده‌های نمونهٔ ثابت استفاده می‌شود و تغییرات فقط
// در حافظهٔ همان نمونهٔ سرور می‌مانند.
//
// فعال می‌شود اگر: DEMO_MODE=1  یا  روی Vercel باشیم و N8N_WEBHOOK_URL به localhost اشاره کند/خالی باشد.

import { SAMPLE_XLSX_BASE64 } from "@/lib/demo/sample-xlsx";

export const DEMO_USERNAME = "demo";
export const DEMO_PASSWORD = "demo1234";

function webhookIsLocalOrMissing() {
  const url = (process.env.N8N_WEBHOOK_URL || "").trim();
  if (!url) return true;
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return true;
  }
}

export function isDemo() {
  if (process.env.DEMO_MODE === "1") return true;
  if (process.env.DEMO_MODE === "0") return false;
  return Boolean(process.env.VERCEL) && webhookIsLocalOrMissing();
}

export const DEMO_USERS = [
  {
    id: "demo-admin",
    username: DEMO_USERNAME,
    user_role: "admin",
    user_color: "#22d3ee",
    created_at: "2025-10-01T08:00:00.000Z",
  },
  {
    id: "demo-sara",
    username: "سارا",
    user_role: "user",
    user_color: "#a78bfa",
    created_at: "2025-10-02T08:00:00.000Z",
  },
  {
    id: "demo-reza",
    username: "رضا",
    user_role: "user",
    user_color: "#f472b6",
    created_at: "2025-10-03T08:00:00.000Z",
  },
];

export const DEMO_EXPORT = {
  id: "20251210-120000-d3d3d3",
  fileName: "divar-20251210-120000-d3d3d3.xlsx",
  link: "https://divar.ir/s/tehran/vehicles",
  pages: 1,
  size: 0,
  createdAt: "2025-12-10T12:00:00.000Z",
};

let sampleBuffer = null;
export function demoXlsxBuffer() {
  if (!sampleBuffer) sampleBuffer = Buffer.from(SAMPLE_XLSX_BASE64, "base64");
  return sampleBuffer;
}

export function demoExportMeta() {
  return { ...DEMO_EXPORT, size: demoXlsxBuffer().length };
}

// وضعیت پیگیری در حافظه (با ری‌استارت نمونهٔ سرور پاک می‌شود که برای دمو کافی است).
export const demoTracking = {};
