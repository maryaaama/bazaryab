// pages/api/exports/index.js
// GET  → لیست اکسل‌های ساخته‌شده
// DELETE ?id=... → حذف یک فایل از آرشیو

import { deleteExport, listExports } from "@/lib/exports-store";
import { isDemo } from "@/lib/demo";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "GET") {
    try {
      const files = await listExports();
      return res.status(200).json({ ok: true, files });
    } catch (err) {
      console.error("[api/exports] list failed", err);
      return res.status(500).json({ ok: false, error: "خواندن آرشیو ناموفق بود." });
    }
  }

  if (req.method === "DELETE") {
    const id = typeof req.query.id === "string" ? req.query.id : "";
    if (!id) {
      return res.status(400).json({ ok: false, error: "شناسهٔ فایل لازم است." });
    }
    if (isDemo()) {
      return res.status(403).json({ ok: false, error: "در نسخهٔ دمو حذف فایل غیرفعال است." });
    }
    const removed = await deleteExport(id);
    if (!removed) {
      return res.status(404).json({ ok: false, error: "فایل پیدا نشد." });
    }
    return res.status(200).json({ ok: true });
  }

  res.setHeader("Allow", "GET, DELETE");
  return res.status(405).json({ ok: false, error: "متد مجاز نیست." });
}
