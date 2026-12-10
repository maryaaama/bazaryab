// lib/users-store.js
// کاربران به‌صورت محلی در data/users.json ذخیره می‌شوند (بدون Supabase).
// رمزها با scrypt هش می‌شوند و هرگز به‌صورت متن ذخیره یا به کلاینت ارسال نمی‌شوند.

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { DEMO_PASSWORD, DEMO_USERNAME, DEMO_USERS, isDemo } from "@/lib/demo";

const USERNAME_RE = /^[a-zA-Z0-9_\u0600-\u06FF.]{3,24}$/;
const MIN_PASSWORD = 6;
const COLORS = ["#22d3ee", "#a78bfa", "#f472b6", "#facc15", "#34d399", "#fb923c", "#60a5fa", "#f87171"];

export function usersFile() {
  return path.join(process.cwd(), "data", "users.json");
}

// صف ساده برای جلوگیری از هم‌زمانی در خواندن/نوشتن فایل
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
  try {
    const raw = await fs.readFile(usersFile(), "utf8");
    const parsed = JSON.parse(String(raw).replace(/^\uFEFF/, ""));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAll(users) {
  const file = usersFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = file + "." + process.pid + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(users, null, 2), "utf8");
  await fs.rename(tmp, file);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return "scrypt$" + salt + "$" + hash;
}

function verifyPassword(password, stored) {
  try {
    const [scheme, salt, hash] = String(stored).split("$");
    if (scheme !== "scrypt" || !salt || !hash) return false;
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    user_role: user.user_role,
    user_color: user.user_color,
    created_at: user.created_at,
  };
}

export function validateCredentials({ username, password }) {
  const name = typeof username === "string" ? username.trim() : "";
  const pass = typeof password === "string" ? password : "";

  if (!USERNAME_RE.test(name)) {
    return {
      ok: false,
      error: "نام کاربری باید ۳ تا ۲۴ نویسه باشد و فقط حروف، عدد، نقطه و _ داشته باشد.",
    };
  }
  if (pass.length < MIN_PASSWORD) {
    return { ok: false, error: "رمز عبور باید حداقل " + MIN_PASSWORD + " نویسه باشد." };
  }
  if (pass.length > 128) {
    return { ok: false, error: "رمز عبور بیش از حد بلند است." };
  }
  return { ok: true, username: name, password: pass };
}

export async function createUser({ username, password }) {
  const check = validateCredentials({ username, password });
  if (!check.ok) return { ok: false, status: 400, error: check.error };

  if (isDemo()) {
    return {
      ok: false,
      status: 403,
      error: "در نسخهٔ دمو ثبت‌نام غیرفعال است. با نام کاربری «" + DEMO_USERNAME + "» و رمز «" + DEMO_PASSWORD + "» وارد شوید.",
    };
  }

  return withLock(async () => {
    const users = await readAll();
    const exists = users.some(
      (u) => String(u.username).toLowerCase() === check.username.toLowerCase()
    );
    if (exists) {
      return { ok: false, status: 409, error: "این نام کاربری قبلاً ثبت شده است." };
    }

    const user = {
      id: crypto.randomUUID(),
      username: check.username,
      password_hash: hashPassword(check.password),
      user_role: users.length === 0 ? "admin" : "user",
      user_color: COLORS[users.length % COLORS.length],
      created_at: new Date().toISOString(),
    };

    users.push(user);
    await writeAll(users);

    return { ok: true, user: publicUser(user) };
  });
}

export async function authenticate({ username, password }) {
  const check = validateCredentials({ username, password });
  if (!check.ok) return { ok: false, status: 400, error: check.error };

  if (isDemo()) {
    const okDemo =
      check.username.toLowerCase() === DEMO_USERNAME && check.password === DEMO_PASSWORD;
    return okDemo
      ? { ok: true, user: publicUser(DEMO_USERS[0]) }
      : {
          ok: false,
          status: 401,
          error: "در نسخهٔ دمو با نام کاربری «" + DEMO_USERNAME + "» و رمز «" + DEMO_PASSWORD + "» وارد شوید.",
        };
  }

  const users = await readAll();
  const user = users.find(
    (u) => String(u.username).toLowerCase() === check.username.toLowerCase()
  );

  if (!user || !verifyPassword(check.password, user.password_hash)) {
    return { ok: false, status: 401, error: "نام کاربری یا رمز عبور اشتباه است." };
  }

  return { ok: true, user: publicUser(user) };
}

export async function findById(id) {
  if (!id) return null;
  const users = isDemo() ? DEMO_USERS : await readAll();
  const user = users.find((u) => u.id === id);
  return user ? publicUser(user) : null;
}

export async function countUsers() {
  return (isDemo() ? DEMO_USERS : await readAll()).length;
}

export async function listUsers() {
  const users = isDemo() ? DEMO_USERS : await readAll();
  return users.map(publicUser);
}
