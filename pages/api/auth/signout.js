// pages/api/auth/signout.js
import { expiredSessionCookie } from "@/lib/session";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "فقط POST مجاز است." });
  }

  res.setHeader("Set-Cookie", expiredSessionCookie());
  return res.status(200).json({ ok: true });
}
