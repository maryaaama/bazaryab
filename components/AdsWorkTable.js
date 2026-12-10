"use client";

import React, { useEffect, useState } from "react";

export const STATUS_OPTIONS = [
  { value: "new", label: "جدید", color: "#94a3b8" },
  { value: "contacted", label: "تماس گرفته شد", color: "#38bdf8" },
  { value: "interested", label: "مایل به همکاری", color: "#34d399" },
  { value: "not_interested", label: "مایل نیست", color: "#f87171" },
  { value: "no_answer", label: "جواب نداد", color: "#fbbf24" },
  { value: "closed", label: "بسته شده", color: "#a78bfa" },
];

const STATUS_MAP = STATUS_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item;
  return acc;
}, {});

function hexToRgba(hex, alpha) {
  const value = String(hex || "").replace("#", "");
  if (value.length !== 6) return "transparent";
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
}

function formatPrice(ad) {
  if (typeof ad.price === "number" && ad.price > 0) {
    return ad.price.toLocaleString("fa-IR") + " تومان";
  }
  if (ad.priceText) return ad.priceText;
  return "—";
}

export default function AdsWorkTable({
  ads = [],
  users = [],
  editable = false,
  onUpdate,
  emptyMessage = "آگهی‌ای برای نمایش نیست.",
}) {
  const [rows, setRows] = useState(ads);
  const [savingToken, setSavingToken] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setRows(ads);
  }, [ads]);

  const patch = async (token, changes) => {
    if (!token) return;
    setSavingToken(token);
    setError("");
    try {
      const res = await fetch("/api/tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, ...changes }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "ذخیره ناموفق بود");

      setRows((prev) =>
        prev.map((ad) =>
          ad.token === token
            ? {
                ...ad,
                status: data.entry.status || ad.status,
                assigneeId: data.entry.assigneeId || "",
                assigneeName: data.entry.assigneeName || "",
                assigneeColor: data.entry.assigneeColor || "",
                phone: data.entry.phone ?? ad.phone,
              }
            : ad
        )
      );
      if (onUpdate) onUpdate(token, data.entry);
    } catch (err) {
      setError(err.message || "ذخیره ناموفق بود");
    } finally {
      setSavingToken("");
    }
  };

  if (!rows.length) {
    return (
      <div className="text-center text-gray-400 text-sm py-10 border border-dashed border-cyan-800/60 rounded-2xl">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="font-[Vazirmatn]">
      {error && (
        <p className="text-pink-400 text-sm mb-3">⚠️ {error}</p>
      )}

      <div className="overflow-x-auto bg-gradient-to-b from-[#050010] to-[#0a0220] p-3 sm:p-4 rounded-2xl shadow-xl border border-cyan-500/40" dir="rtl">
        <table className="min-w-full text-sm sm:text-base border-collapse">
          <thead>
            <tr className="text-gray-300 border-b border-cyan-700/40">
              <th className="px-2 py-3 text-center whitespace-nowrap">#</th>
              <th className="px-2 py-3 text-right">عنوان</th>
              <th className="px-2 py-3 text-right whitespace-nowrap">مشخصه</th>
              <th className="px-2 py-3 text-right whitespace-nowrap">محله</th>
              <th className="px-2 py-3 text-left whitespace-nowrap">قیمت</th>
              <th className="px-2 py-3 text-center whitespace-nowrap">وضعیت پیگیری</th>
              <th className="px-2 py-3 text-center whitespace-nowrap">مسئول</th>
              {editable && (
                <th className="px-2 py-3 text-center whitespace-nowrap">شماره تماس</th>
              )}
              <th className="px-2 py-3 text-center whitespace-nowrap">لینک</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((ad, index) => {
              const status = STATUS_MAP[ad.status] || STATUS_MAP.new;
              const tint = ad.assigneeColor
                ? hexToRgba(ad.assigneeColor, 0.1)
                : undefined;

              return (
                <tr
                  key={ad.token || index}
                  className="border-b border-gray-700/40 transition-colors"
                  style={{
                    backgroundColor: tint,
                    borderRight: ad.assigneeColor
                      ? "4px solid " + ad.assigneeColor
                      : "4px solid transparent",
                    opacity: savingToken === ad.token ? 0.55 : 1,
                  }}
                >
                  <td className="px-2 py-2 text-center text-gray-400">
                    {ad.row || index + 1}
                  </td>

                  <td
                    className="px-2 py-2 font-semibold max-w-[22rem]"
                    style={{ color: ad.assigneeColor || "#e5e7eb" }}
                  >
                    <span className="line-clamp-2">{ad.title || "—"}</span>
                    {ad.tag && (
                      <span className="mr-2 text-[11px] text-cyan-300/80">
                        {ad.tag}
                      </span>
                    )}
                  </td>

                  <td className="px-2 py-2 text-gray-300 whitespace-nowrap">
                    {ad.spec || "—"}
                  </td>

                  <td className="px-2 py-2 text-gray-300 whitespace-nowrap">
                    {ad.district || ad.city || "—"}
                  </td>

                  <td className="px-2 py-2 text-left font-semibold text-gray-100 whitespace-nowrap">
                    {formatPrice(ad)}
                  </td>

                  <td className="px-2 py-2 text-center">
                    {editable ? (
                      <select
                        value={ad.status || "new"}
                        onChange={(e) => patch(ad.token, { status: e.target.value })}
                        className="bg-[#0a0f1f] text-xs sm:text-sm border rounded px-2 py-1 focus:outline-none"
                        style={{ borderColor: status.color, color: status.color }}
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className="px-2 py-1 rounded text-xs whitespace-nowrap"
                        style={{
                          color: status.color,
                          backgroundColor: hexToRgba(status.color, 0.12),
                        }}
                      >
                        {status.label}
                      </span>
                    )}
                  </td>

                  <td className="px-2 py-2 text-center">
                    {editable ? (
                      <select
                        value={ad.assigneeId || ""}
                        onChange={(e) => patch(ad.token, { assigneeId: e.target.value })}
                        className="bg-[#0a0f1f] text-xs sm:text-sm border border-gray-600 rounded px-2 py-1 text-gray-200 focus:outline-none"
                        style={{
                          color: ad.assigneeColor || "#e5e7eb",
                          borderColor: ad.assigneeColor || "#4b5563",
                        }}
                      >
                        <option value="">— بدون مسئول —</option>
                        {users.map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.username}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span style={{ color: ad.assigneeColor || "#9ca3af" }}>
                        {ad.assigneeName || "—"}
                      </span>
                    )}
                  </td>

                  {editable && (
                    <td className="px-2 py-2 text-center">
                      <input
                        type="text"
                        defaultValue={ad.phone || ""}
                        onBlur={(e) => {
                          const value = e.target.value.trim();
                          if (value !== (ad.phone || "")) patch(ad.token, { phone: value });
                        }}
                        placeholder="شماره…"
                        className="bg-transparent border border-gray-600 rounded px-2 py-1 text-gray-200 text-center w-28 focus:outline-none"
                      />
                    </td>
                  )}

                  <td className="px-2 py-2 text-center whitespace-nowrap">
                    {ad.url ? (
                      <a
                        href={ad.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 hover:text-cyan-200 underline"
                      >
                        مشاهده
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
