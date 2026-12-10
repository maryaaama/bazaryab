// lib/session.js
// نشست امضاشده با HMAC روی کوکی HttpOnly (بدون پکیج اضافه).

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const SESSION_COOKIE = "bazaryab_session";
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const isProd = process.env.NODE_ENV === "production";

let cachedSecret = null;

function getSecret() {
  if (cachedSecret) return cachedSecret;
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    cachedSecret = process.env.SESSION_SECRET;
    return cachedSecret;
  }

  // اگر SESSION_SECRET تنظیم نشده باشد، یک کلید پایدار در data/ می‌سازیم
  const file = path.join(process.cwd(), "data", ".session-secret");
  try {
    const existing = fs.readFileSync(file, "utf8").trim();
    if (existing.length >= 16) {
      cachedSecret = existing;
      return cachedSecret;
    }
  } catch {
    // فایل هنوز ساخته نشده
  }

  const created = crypto.randomBytes(32).toString("hex");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, created, { encoding: "utf8", mode: 0o600 });
  cachedSecret = created;
  return cachedSecret;
}

function sign(body) {
  return crypto.createHmac("sha256", getSecret()).update(body).digest("base64url");
}

export function createSessionToken(user) {
  const payload = {
    uid: user.id,
    u: user.username,
    r: user.user_role,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return body + "." + sign(body);
}

export function verifySessionToken(token) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload || typeof payload.exp !== "number") return null;
    if (payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function readCookie(req, name) {
  const header = req.headers.cookie || "";
  const parts = header.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) === name) {
      return decodeURIComponent(trimmed.slice(eq + 1));
    }
  }
  return null;
}

export function getSessionUser(req) {
  return verifySessionToken(readCookie(req, SESSION_COOKIE));
}

export function sessionCookie(token) {
  const base =
    SESSION_COOKIE +
    "=" +
    token +
    "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
    MAX_AGE_SECONDS;
  return isProd ? base + "; Secure" : base;
}

export function expiredSessionCookie() {
  const base = SESSION_COOKIE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0";
  return isProd ? base + "; Secure" : base;
}
