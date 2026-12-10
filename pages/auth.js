import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState("signin"); // signin | signup
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [demo, setDemo] = useState(null); // { username, password } در نسخهٔ دمو

  useEffect(() => {
    fetch("/api/demo", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.demo) setDemo({ username: d.username, password: d.password });
      })
      .catch(() => {});
  }, []);

  // اگر از قبل نشست دارد، مستقیم به داشبورد
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok && alive) {
          window.location.href = "/dashboard";
          return;
        }
      } catch {
        // نادیده بگیر
      }
      if (alive) setChecking(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const reset = (nextMode) => {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError("");

    const name = username.trim();
    if (!name) return setError("نام کاربری را وارد کنید.");
    if (!password) return setError("رمز عبور را وارد کنید.");
    if (mode === "signup" && password !== confirmPassword) {
      return setError("تکرار رمز عبور مطابقت ندارد.");
    }

    setLoading(true);
    try {
      const url = mode === "signup" ? "/api/auth/signup" : "/api/auth/signin";
      const body =
        mode === "signup"
          ? { username: name, password, confirmPassword }
          : { username: name, password };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || (mode === "signup" ? "ثبت‌نام ناموفق بود" : "ورود ناموفق بود"));
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err.message || "خطای ناشناخته");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0a0f1f] text-gray-300 font-[Vazirmatn]">
        در حال بررسی وضعیت ورود…
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0f1f] text-white font-[Vazirmatn] px-4">
      <div className="w-full max-w-sm bg-[#1c2940] p-6 rounded-2xl shadow-[0_0_30px_rgba(0,200,255,0.15)] border border-cyan-700/40">
        {demo && (
          <div className="mb-5 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-100 leading-7">
            <p className="font-semibold">نسخهٔ نمایشی (دمو)</p>
            <p>
              در این نسخه داده‌ها نمونه هستند و چیزی ذخیره نمی‌شود. نام کاربری:{" "}
              <b>{demo.username}</b> — رمز: <b>{demo.password}</b>
            </p>
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError("");
                setUsername(demo.username);
                setPassword(demo.password);
              }}
              className="mt-2 w-full rounded-lg bg-amber-400/90 py-1.5 font-semibold text-gray-900 hover:bg-amber-300"
            >
              پر کردن اطلاعات دمو
            </button>
          </div>
        )}

        {/* تب‌ها */}
        <div className="grid grid-cols-2 gap-2 mb-6 bg-[#0a0f1f] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => reset("signin")}
            className={
              "py-2 rounded-lg text-sm font-semibold transition-all " +
              (mode === "signin"
                ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-gray-100 shadow"
                : "text-gray-400 hover:text-gray-200")
            }
          >
            ورود
          </button>
          <button
            type="button"
            onClick={() => reset("signup")}
            className={
              "py-2 rounded-lg text-sm font-semibold transition-all " +
              (mode === "signup"
                ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-gray-100 shadow"
                : "text-gray-400 hover:text-gray-200")
            }
          >
            ثبت‌نام
          </button>
        </div>

        <h1 className="text-xl mb-1 text-cyan-300 font-bold">
          {mode === "signup" ? "ساخت حساب جدید" : "ورود به حساب"}
        </h1>
        <p className="text-xs text-gray-400 mb-5 leading-relaxed">
          {mode === "signup"
            ? "اولین حسابی که ساخته می‌شود نقش مدیر (admin) می‌گیرد."
            : "برای دیدن آرشیو و حذف فایل‌ها وارد شوید."}
        </p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="نام کاربری"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            disabled={loading}
            className="w-full mb-3 p-2.5 rounded-lg bg-[#0a0f1f] text-white border border-cyan-800/60 focus:outline-none focus:border-cyan-400"
          />
          <input
            type="password"
            placeholder="رمز عبور"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            disabled={loading}
            className="w-full mb-3 p-2.5 rounded-lg bg-[#0a0f1f] text-white border border-cyan-800/60 focus:outline-none focus:border-cyan-400"
          />
          {mode === "signup" && (
            <input
              type="password"
              placeholder="تکرار رمز عبور"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              disabled={loading}
              className="w-full mb-3 p-2.5 rounded-lg bg-[#0a0f1f] text-white border border-cyan-800/60 focus:outline-none focus:border-cyan-400"
            />
          )}

          {error && (
            <p className="text-pink-400 text-sm mb-3 leading-relaxed">⚠️ {error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg font-semibold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-blue-500 hover:to-cyan-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading
              ? "لطفاً صبر کنید…"
              : mode === "signup"
              ? "ثبت‌نام و ورود"
              : "ورود"}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-5">
          {mode === "signup" ? (
            <>
              حساب داری؟{" "}
              <button
                type="button"
                onClick={() => reset("signin")}
                className="text-cyan-400 hover:text-cyan-200 underline"
              >
                وارد شو
              </button>
            </>
          ) : (
            <>
              حساب نداری؟{" "}
              <button
                type="button"
                onClick={() => reset("signup")}
                className="text-cyan-400 hover:text-cyan-200 underline"
              >
                ثبت‌نام کن
              </button>
            </>
          )}
        </p>
      </div>

      <button
        onClick={() => router.push("/")}
        className="mt-6 text-sm text-gray-400 hover:text-cyan-300 transition-colors"
      >
        ← بازگشت به صفحه اصلی
      </button>
    </div>
  );
}
