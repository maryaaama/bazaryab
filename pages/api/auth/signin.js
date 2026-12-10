// pages/api/auth/signin.js
// ورود با نام کاربری/رمز؛ رمز با scrypt بررسی می‌شود و کوکی نشست ست می‌شود.

import { authenticate } from "@/lib/users-store";
import { createSessionToken, sessionCookie } from "@/lib/session";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "فقط POST مجاز است." });
  }

  const { username, password } = req.body || {};

  try {
    const result = await authenticate({ username, password });
    if (!result.ok) {
      return res.status(result.status || 401).json({ ok: false, error: result.error });
    }

    res.setHeader("Set-Cookie", sessionCookie(createSessionToken(result.user)));
    return res.status(200).json({ ok: true, user: result.user });
  } catch (err) {
    console.error("[auth/signin]", err);
    return res.status(500).json({ ok: false, error: "ورود ناموفق بود." });
  }
}
