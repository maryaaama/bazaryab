// pages/api/auth/me.js
// کاربر جاری بر اساس کوکی نشست.

import { findById } from "@/lib/users-store";
import { getSessionUser } from "@/lib/session";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "فقط GET مجاز است." });
  }

  const session = getSessionUser(req);
  if (!session) {
    return res.status(401).json({ ok: false, error: "ابتدا وارد شوید." });
  }

  const user = await findById(session.uid);
  if (!user) {
    return res.status(401).json({ ok: false, error: "کاربر پیدا نشد." });
  }

  return res.status(200).json({ ok: true, user });
}
