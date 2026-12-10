// pages/api/ads.js
// آگهی‌های یک گزارش اکسل + وضعیت پیگیری و مسئول هر ردیف.
// GET /api/ads?report=<id|latest>&limit=20

import { listExports, readExport } from "@/lib/exports-store";
import { readXlsx } from "@/lib/xlsx-read";
import { getTracking } from "@/lib/tracking-store";
import { listUsers } from "@/lib/users-store";

function pick(value) {
  return value === undefined || value === null ? "" : value;
}

function toAd(row, index, tracking) {
  const token = String(pick(row["توکن"])).trim();
  const track = (token && tracking[token]) || {};

  const priceRaw = row["قیمت (تومان)"];
  const price =
    typeof priceRaw === "number" && Number.isFinite(priceRaw) ? priceRaw : null;

  return {
    row: index + 1,
    token,
    title: String(pick(row["عنوان"])),
    price,
    priceText: String(pick(row["قیمت (متن)"])),
    spec: String(pick(row["مشخصه اصلی"])),
    city: String(pick(row["شهر"])),
    district: String(pick(row["محله"])),
    tag: String(pick(row["برچسب"])),
    images: typeof row["تعداد تصویر"] === "number" ? row["تعداد تصویر"] : null,
    url: String(pick(row["لینک آگهی"])),
    image: String(pick(row["لینک تصویر"])),
    page: pick(row["صفحه"]),
    status: track.status || "new",
    assigneeId: track.assigneeId || "",
    assigneeName: track.assigneeName || "",
    assigneeColor: track.assigneeColor || "",
    phone: track.phone || "",
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "فقط GET مجاز است." });
  }

  const limitRaw = parseInt(req.query.limit, 10);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 2000) : null;
  const wanted = typeof req.query.report === "string" ? req.query.report : "";

  try {
    const files = await listExports();
    const report =
      wanted && wanted !== "latest"
        ? files.find((f) => f.id === wanted) || null
        : files[0] || null;

    const empty = { ok: true, report: null, total: 0, limit, ads: [], users: [] };

    if (!report) {
      return res.status(200).json({
        ...empty,
        message: "هنوز گزارشی ساخته نشده؛ اول یک لینک دیوار بده.",
      });
    }

    const found = await readExport(report.id);
    if (!found) {
      return res.status(404).json({ ok: false, error: "فایل گزارش پیدا نشد." });
    }

    let rows = [];
    try {
      rows = readXlsx(found.buffer).rows;
    } catch (err) {
      console.error("[api/ads] xlsx parse failed", err);
      return res
        .status(422)
        .json({ ok: false, error: "خواندن فایل اکسل ناموفق بود." });
    }

    const [tracking, users] = await Promise.all([getTracking(), listUsers()]);
    const ads = rows.map((row, index) => toAd(row, index, tracking));

    return res.status(200).json({
      ok: true,
      report: {
        id: report.id,
        createdAt: report.createdAt,
        link: report.link,
        pages: report.pages,
        size: report.size,
      },
      total: ads.length,
      limit,
      ads: limit ? ads.slice(0, limit) : ads,
      users,
    });
  } catch (err) {
    console.error("[api/ads]", err);
    return res.status(500).json({ ok: false, error: "خواندن آگهی‌ها ناموفق بود." });
  }
}
