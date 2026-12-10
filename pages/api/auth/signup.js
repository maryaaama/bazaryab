// pages/api/auth/signup.js
// ثبت‌نام: اولین کاربر نقش admin می‌گیرد.

import { createUser } from "@/lib/users-store";
import { createSessionToken, sessionCookie } from "@/lib/session";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "فقط POST مجاز است." });
  }

  const { username, password, confirmPassword } = req.body || {};

  if (typeof confirmPassword === "string" && confirmPassword !== password) {
    return res.status(400).json({ ok: false, error: "تکرار رمز عبور مطابقت ندارد." });
  }

  try {
    const result = await createUser({ username, password });
    if (!result.ok) {
      return res.status(result.status || 400).json({ ok: false, error: result.error });
    }

    res.setHeader("Set-Cookie", sessionCookie(createSessionToken(result.user)));
    return res.status(201).json({ ok: true, user: result.user });
  } catch (err) {
    console.error("[auth/signup]", err);
    return res.status(500).json({ ok: false, error: "ثبت‌نام ناموفق بود." });
  }
}
