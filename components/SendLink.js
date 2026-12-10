"use client";
import { useState, useEffect } from "react";

export default function SendLink({ onCreated, compact = false }) {
  const [linkInput, setLinkInput] = useState("");
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lastFile, setLastFile] = useState(null);

  useEffect(() => {
    let timer;
    if (error) {
      timer = setTimeout(() => {
        setError(false);
        setErrorMessage("");
      }, 12000);
    }
    return () => clearTimeout(timer);
  }, [error]);

  const startDownload = (url, fileName) => {
    const a = document.createElement("a");
    a.href = url;
    if (fileName) a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    setError(false);
    setErrorMessage("");

    try {
      const link = linkInput.trim();
      if (!link) throw new Error("لطفاً لینک دیوار را وارد کنید");
      if (!/^https?:\/\/([a-z0-9-]+\.)?divar\.ir(\/|$)/i.test(link)) {
        throw new Error("فقط لینک divar.ir پذیرفته می‌شود");
      }

      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link, pages }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "ساخت فایل اکسل ناموفق بود");
      }

      setLastFile(data.file);
      setSuccess(true);
      startDownload(data.file.downloadUrl, data.file.fileName);
      if (onCreated) onCreated(data.file);
    } catch (err) {
      console.error(err);
      setError(true);
      setErrorMessage(err.message || "خطای ناشناخته رخ داد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className={
        "w-full max-w-6xl mx-auto px-4 md:px-6 text-center animate-fade-in " +
        (compact ? "mb-6" : "mt-16 mb-8")
      }
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 
                   bg-[#0b1624]/70 border border-cyan-700/40 rounded-2xl p-4 
                   backdrop-blur-md shadow-[0_0_25px_rgba(0,200,255,0.2)]"
      >
        <input
          type="url"
          placeholder="لینک جست‌وجوی دیوار را وارد کنید..."
          value={linkInput}
          onChange={(e) => setLinkInput(e.target.value)}
          disabled={loading}
          className="flex-1 px-4 py-3 text-lg rounded-xl 
                     text-gray-200 bg-[#0b1624]/80 
                     border border-cyan-700/40 
                     focus:outline-none focus:border-cyan-400 
                     shadow-[0_0_15px_rgba(0,200,255,0.3)]"
        />

        <select
          value={pages}
          onChange={(e) => setPages(Number(e.target.value))}
          disabled={loading}
          title="تعداد صفحه‌های لیست"
          className="px-3 py-3 rounded-xl text-gray-200 bg-[#0b1624]/80 border border-cyan-700/40 focus:outline-none"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n} صفحه
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto px-6 py-3 rounded-xl font-semibold text-lg text-gray-200 
                     bg-gradient-to-r from-cyan-500 to-blue-500 
                     hover:from-blue-500 hover:to-cyan-400 
                     shadow-[0_0_15px_rgba(0,200,255,0.4)] 
                     transition-all duration-300 
                     disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? "در حال ساخت اکسل…" : "دریافت اکسل"}
        </button>
      </form>

      {loading && (
        <p className="mt-3 text-sm text-cyan-300/80 animate-pulse">
          در حال واکشی آگهی‌ها از دیوار و ساخت فایل… (تا حدود ۱ دقیقه)
        </p>
      )}

      {success && lastFile && (
        <div className="mt-4 text-base text-green-400 animate-fade-in space-y-1">
          <p>✅ فایل اکسل ساخته شد و دانلود شروع شد.</p>
          <p className="text-sm text-gray-300">
            <a
              href={lastFile.downloadUrl}
              className="text-cyan-400 hover:text-cyan-200 underline"
            >
              دانلود مجدد {lastFile.fileName}
            </a>
          </p>
        </div>
      )}

      {error && (
        <p className="mt-3 text-base text-pink-400 animate-fade-in">
          ⚠️ خطا: {errorMessage}
        </p>
      )}
    </div>
  );
}
