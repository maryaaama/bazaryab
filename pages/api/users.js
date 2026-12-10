// pages/api/users.js
// لیست کاربران محلی (بدون هش رمز) — برای select «مسئول».

import { listUsers } from "@/lib/users-store";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "فقط GET مجاز است." });
  }

  try {
    const users = await listUsers();
    return res.status(200).json(users);
  } catch (err) {
    console.error("[api/users]", err);
    return res.status(500).json({ error: "خواندن کاربران ناموفق بود." });
  }
}
