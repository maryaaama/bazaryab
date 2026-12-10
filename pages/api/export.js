// pages/api/export.js
// POST { link, pages } → لینک دیوار را به n8n می‌دهد، فایل xlsx را ذخیره و برمی‌گرداند.

import { N8nError, requestDivarXlsx } from "@/lib/n8n";
import { saveExport } from "@/lib/exports-store";
import { demoXlsxBuffer, isDemo } from "@/lib/demo";

// ساخت اکسل در n8n ممکن است تا ۲ دقیقه طول بکشد (TIMEOUT_MS در lib/n8n.js)
export const config = { maxDuration: 120 };

const DIVAR_LINK =/^https?:\/\/([a-z0-9-]+\.)?divar\.ir(\/|$)/i;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "فقط درخواست POST مجاز است." });
  }

  const body = req.body || {};
  const link = typeof body.link === "string" ? body.link.trim() : "";
  const pagesRaw = parseInt(body.pages, 10);
  const pages = Math.min(Math.max(Number.isFinite(pagesRaw) ? pagesRaw : 1, 1), 20);

  if (!link) {
    return res.status(400).json({ ok: false, error: "لینک دیوار را وارد کنید." });
  }

  if (!DIVAR_LINK.test(link)) {
    return res.status(400).json({
      ok: false,
      error: "فقط لینک‌های divar.ir پذیرفته می‌شوند. نمونه: https://divar.ir/s/tehran/vehicles",
    });
  }

  try {
    // در دمو n8n در دسترس نیست؛ فایل نمونه برگردانده می‌شود.
    const demo = isDemo();
    const buffer = demo ? demoXlsxBuffer() : await requestDivarXlsx({ link, pages });
    const meta = await saveExport({ buffer, link, pages });

    return res.status(200).json({
      ok: true,
      demo,
      file: {
        id: meta.id,
        fileName: meta.fileName,
        size: meta.size,
        pages: meta.pages,
        createdAt: meta.createdAt,
        downloadUrl: "/api/exports/" + meta.id,
      },
    });
  } catch (err) {
    const isN8n = err instanceof N8nError;
    console.error("[api/export]", err.message, isN8n ? err.detail : err);

    return res.status(isN8n ? err.status : 500).json({
      ok: false,
      error: isN8n ? err.message : "ساخت فایل اکسل ناموفق بود.",
      detail: isN8n ? err.detail : String(err && err.message),
    });
  }
}
