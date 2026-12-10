// pages/api/tracking.js
// POST { token, status?, assigneeId?, phone? }
// وضعیت پیگیری/مسئول یک آگهی را ذخیره می‌کند (بر اساس توکن، مستقل از گزارش).

import { updateTracking } from "@/lib/tracking-store";
import { findById } from "@/lib/users-store";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "فقط POST مجاز است." });
  }

  const { token, status, assigneeId, phone } = req.body || {};

  try {
    let assignee;
    if (assigneeId !== undefined) {
      if (!assigneeId) {
        assignee = null;
      } else {
        const user = await findById(String(assigneeId));
        if (!user) {
          return res.status(400).json({ ok: false, error: "کاربر انتخاب‌شده پیدا نشد." });
        }
        assignee = user;
      }
    }

    const result = await updateTracking({
      token,
      status,
      assignee,
      phone: phone === undefined ? undefined : phone,
    });

    if (!result.ok) {
      return res.status(result.status || 400).json({ ok: false, error: result.error });
    }

    return res.status(200).json({ ok: true, entry: result.entry });
  } catch (err) {
    console.error("[api/tracking]", err);
    return res.status(500).json({ ok: false, error: "ذخیرهٔ وضعیت ناموفق بود." });
  }
}
