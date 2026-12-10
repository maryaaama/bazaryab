"use client";

import React from "react";

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fa-IR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return String(iso);
  }
}

function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " مگابایت";
  return Math.max(1, Math.round(n / 1024)) + " کیلوبایت";
}

function shortLink(link) {
  if (!link) return "—";
  return String(link).replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export default function ExportsList({ files = [], loading = false, error = "", onDelete }) {
  if (loading) {
    return (
      <p className="text-center text-cyan-300 text-sm py-6">در حال بارگذاری آرشیو…</p>
    );
  }

  if (error) {
    return (
      <p className="text-center text-pink-400 text-sm py-6">⚠️ {error}</p>
    );
  }

  if (!files.length) {
    return (
      <div className="text-center text-gray-400 text-sm py-10 border border-dashed border-cyan-800/60 rounded-2xl">
        هنوز فایلی ساخته نشده. لینک دیوار را وارد کن و «دریافت اکسل» را بزن.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-gradient-to-b from-[#050010] to-[#0a0220] p-4 sm:p-5 rounded-2xl shadow-xl border border-cyan-500/40 font-[Vazirmatn] text-gray-200">
      {/* دسکتاپ */}
      <table className="hidden sm:table min-w-full text-base border-collapse">
        <thead>
          <tr className="text-gray-300 border-b border-cyan-700/40">
            <th className="px-3 py-3 text-center">#</th>
            <th className="px-3 py-3 text-right">تاریخ ساخت</th>
            <th className="px-3 py-3 text-right">منبع (لینک دیوار)</th>
            <th className="px-3 py-3 text-center">صفحه</th>
            <th className="px-3 py-3 text-center">حجم</th>
            <th className="px-3 py-3 text-center">دانلود</th>
            <th className="px-3 py-3 text-center">حذف</th>
          </tr>
        </thead>
        <tbody>
          {files.map((file, index) => (
            <tr
              key={file.id}
              className="hover:bg-[#0d0f20] transition-colors border-b border-gray-700/40"
            >
              <td className="px-3 py-2 text-center text-gray-400 font-semibold">
                {index + 1}
              </td>
              <td className="px-3 py-2 text-right">{formatDate(file.createdAt)}</td>
              <td
                className="px-3 py-2 text-right text-cyan-300 text-sm dir-ltr"
                title={file.link}
              >
                {shortLink(file.link)}
              </td>
              <td className="px-3 py-2 text-center">{file.pages || 1}</td>
              <td className="px-3 py-2 text-center text-gray-400">
                {formatSize(file.size)}
              </td>
              <td className="px-3 py-2 text-center">
                <a
                  href={"/api/exports/" + file.id}
                  className="text-cyan-400 hover:text-cyan-200 underline font-semibold"
                >
                  دانلود اکسل
                </a>
              </td>
              <td className="px-3 py-2 text-center">
                {onDelete ? (
                  <button
                    onClick={() => onDelete(file.id)}
                    className="text-pink-400 hover:text-pink-300 text-sm"
                  >
                    حذف
                  </button>
                ) : (
                  <span className="text-gray-600">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* موبایل */}
      <div className="sm:hidden space-y-3">
        {files.map((file, index) => (
          <div
            key={file.id}
            className="border border-gray-700/40 rounded-xl p-3 bg-[#070014] shadow-lg"
          >
            <div className="flex justify-between mb-2 text-sm text-gray-400">
              <span>#{index + 1}</span>
              <span>{formatDate(file.createdAt)}</span>
            </div>

            <p className="text-cyan-300 text-xs mb-2 break-all" title={file.link}>
              {shortLink(file.link)}
            </p>

            <p className="text-gray-400 text-xs mb-3">
              {file.pages || 1} صفحه · {formatSize(file.size)}
            </p>

            <div className="flex items-center justify-between">
              <a
                href={"/api/exports/" + file.id}
                className="text-cyan-300 hover:text-cyan-200 underline text-sm"
              >
                دانلود اکسل ⬇️
              </a>
              {onDelete && (
                <button
                  onClick={() => onDelete(file.id)}
                  className="text-pink-400 hover:text-pink-300 text-sm"
                >
                  حذف
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
