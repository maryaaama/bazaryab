// pages/api/exports/[id].js
// GET → دانلود یک فایل اکسل از آرشیو

import { readExport } from "@/lib/exports-store";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "متد مجاز نیست." });
  }

  const found = await readExport(String(req.query.id || ""));
  if (!found) {
    return res.status(404).json({ ok: false, error: "فایل پیدا نشد." });
  }

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="' + found.meta.fileName + '"'
  );
  res.setHeader("Content-Length", found.buffer.length);
  res.setHeader("Cache-Control", "no-store");

  return res.send(found.buffer);
}
