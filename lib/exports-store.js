// lib/exports-store.js
// آرشیو فایل‌های اکسل ساخته‌شده روی دیسک سرور (data/exports).
// هر فایل یک متادیتای کنارش دارد: <id>.json  +  divar-<id>.xlsx

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { DEMO_EXPORT, demoExportMeta, demoXlsxBuffer, isDemo } from "@/lib/demo";

const ID_PATTERN = /^[0-9]{8}-[0-9]{6}-[a-f0-9]{6}$/;
const FILE_PATTERN = /^divar-[0-9]{8}-[0-9]{6}-[a-f0-9]{6}\.xlsx$/;

export function exportsDir() {
  return path.join(process.cwd(), "data", "exports");
}

// برخی ابزارهای ویندوز فایل JSON را با BOM ذخیره می‌کنند و JSON.parse را می‌شکنند.
function parseMeta(raw) {
  const clean = String(raw).replace(/^\uFEFF/, "").trim();
  return JSON.parse(clean);
}

export function isValidId(id) {
  return typeof id === "string" && ID_PATTERN.test(id);
}

function timeStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    date.getFullYear() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    "-" +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

export async function saveExport({ buffer, link, pages }) {
  // در دمو چیزی ذخیره نمی‌شود؛ همان فایل نمونه برمی‌گردد.
  if (isDemo()) return demoExportMeta();

  const dir = exportsDir();
  await fs.mkdir(dir, { recursive: true });

  const id = timeStamp() + "-" + crypto.randomBytes(3).toString("hex");
  const fileName = "divar-" + id + ".xlsx";

  await fs.writeFile(path.join(dir, fileName), buffer);

  const meta = {
    id,
    fileName,
    link,
    pages,
    size: buffer.length,
    createdAt: new Date().toISOString(),
  };

  await fs.writeFile(
    path.join(dir, id + ".json"),
    JSON.stringify(meta, null, 2),
    "utf8"
  );

  return meta;
}

export async function listExports() {
  if (isDemo()) return [demoExportMeta()];

  const dir = exportsDir();
  await fs.mkdir(dir, { recursive: true });

  const entries = await fs.readdir(dir);
  const metas = [];

  for (const entry of entries) {
    if (!entry.endsWith(".json")) continue;
    try {
      const raw = await fs.readFile(path.join(dir, entry), "utf8");
      const meta = parseMeta(raw);
      if (meta && isValidId(meta.id) && FILE_PATTERN.test(meta.fileName || "")) {
        metas.push(meta);
      }
    } catch {
      // متادیتای خراب را نادیده بگیر
    }
  }

  return metas.sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt))
  );
}

export async function readExport(id) {
  if (!isValidId(id)) return null;

  if (isDemo()) {
    return id === DEMO_EXPORT.id ? { meta: demoExportMeta(), buffer: demoXlsxBuffer() } : null;
  }

  const dir = exportsDir();
  try {
    const meta = parseMeta(
      await fs.readFile(path.join(dir, id + ".json"), "utf8")
    );
    if (!meta || !FILE_PATTERN.test(meta.fileName || "")) return null;

    const buffer = await fs.readFile(path.join(dir, meta.fileName));
    return { meta, buffer };
  } catch {
    return null;
  }
}

export async function deleteExport(id) {
  if (!isValidId(id)) return false;
  if (isDemo()) return false; // فایل نمونهٔ دمو حذف‌شدنی نیست

  const dir = exportsDir();
  const found = await readExport(id);
  if (!found) return false;

  await Promise.all([
    fs.unlink(path.join(dir, found.meta.fileName)).catch(() => {}),
    fs.unlink(path.join(dir, id + ".json")).catch(() => {}),
  ]);

  return true;
}
