// lib/tracking-store.js
// وضعیت پیگیری و مسئول هر آگهی، مستقل از فایل اکسل و بر اساس توکن آگهی.
// ساختار: data/tracking.json → { [token]: { status, assigneeId, assigneeName, assigneeColor, phone, updatedAt } }

import fs from "node:fs/promises";
import path from "node:path";
import { demoTracking, isDemo } from "@/lib/demo";

export const STATUSES = [
  { value: "new", label: "جدید" },
  { value: "contacted", label: "تماس گرفته شد" },
  { value: "interested", label: "مایل به همکاری" },
  { value: "not_interested", label: "مایل نیست" },
  { value: "no_answer", label: "جواب نداد" },
  { value: "closed", label: "بسته شده" },
];

const STATUS_VALUES = STATUSES.map((s) => s.value);

export function trackingFile() {
  return path.join(process.cwd(), "data", "tracking.json");
}

let queue = Promise.resolve();
function withLock(task) {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function readAll() {
  if (isDemo()) return { ...demoTracking };
  try {
    const raw = await fs.readFile(trackingFile(), "utf8");
    const parsed = JSON.parse(String(raw).replace(/^\uFEFF/, ""));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

async function writeAll(data) {
  if (isDemo()) {
    Object.assign(demoTracking, data);
    return;
  }
  const file = trackingFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = file + "." + process.pid + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, file);
}

export async function getTracking() {
  return readAll();
}

export async function updateTracking({ token, status, assignee, phone }) {
  const cleanToken = typeof token === "string" ? token.trim() : "";
  if (!cleanToken) return { ok: false, status: 400, error: "توکن آگهی لازم است." };

  if (status !== undefined && !STATUS_VALUES.includes(status)) {
    return { ok: false, status: 400, error: "وضعیت نامعتبر است." };
  }

  return withLock(async () => {
    const all = await readAll();
    const current = all[cleanToken] || {};

    const next = { ...current };

    if (status !== undefined) next.status = status;

    if (assignee !== undefined) {
      if (assignee === null || assignee === "") {
        next.assigneeId = "";
        next.assigneeName = "";
        next.assigneeColor = "";
      } else {
        next.assigneeId = String(assignee.id || "");
        next.assigneeName = String(assignee.username || "");
        next.assigneeColor = String(assignee.user_color || "");
      }
    }

    if (phone !== undefined) next.phone = String(phone || "").trim().slice(0, 30);

    next.updatedAt = new Date().toISOString();
    all[cleanToken] = next;

    await writeAll(all);
    return { ok: true, entry: next };
  });
}
