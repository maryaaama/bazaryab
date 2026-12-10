"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import SendLink from "@/components/SendLink";
import AdsWorkTable from "@/components/AdsWorkTable";

const PREVIEW_LIMIT = 20;

export default function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAds = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ads?limit=" + PREVIEW_LIMIT, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || "خواندن آگهی‌ها ناموفق بود");
      setData(json);
    } catch (err) {
      console.error(err);
      setError(err.message || "خطای ناشناخته");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const ads = data?.ads || [];
  const total = data?.total || 0;

  return (
    <div className="bg-gradient-to-b from-[#020617] to-[#0a1a2f] text-white font-[Vazirmatn] min-h-screen">
      <Header />

      <section className="text-center pt-36 pb-6">
        <h1 className="sm:text-3xl text-xl font-bold text-cyan-300 mb-4">
          سامانه استخراج آگهی‌های دیوار
        </h1>
        <p className="font-[Vazirmatn] text-gray-200 sm:text-lg text-sm leading-relaxed sm:max-w-2xl w-4/5 mx-auto mb-4">
          لینک جست‌وجوی دیوار را وارد کن؛ خروجی به‌صورت فایل اکسل تحویل داده می‌شود.
          در این صفحه فقط {PREVIEW_LIMIT} آگهی اولِ آخرین گزارش نمایش داده می‌شود.
        </p>
      </section>

      <div className="px-6 max-w-5xl mx-auto mb-10">
        <SendLink onCreated={loadAds} />
      </div>

      <section className="px-6 max-w-7xl mx-auto pb-16">
        <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
          <h2 className="text-lg font-bold text-cyan-300">
            آخرین گزارش
            {data?.report?.link ? (
              <span className="text-xs text-gray-400 font-normal mr-2">
                ({String(data.report.link).replace(/^https?:\/\//, "")})
              </span>
            ) : null}
          </h2>

          <div className="text-sm text-gray-400">
            {loading ? "در حال بارگذاری…" : total > 0 ? `${Math.min(PREVIEW_LIMIT, total)} از ${total} آگهی` : ""}
          </div>
        </div>

        {error && <p className="text-pink-400 text-sm mb-3">⚠️ {error}</p>}

        {loading ? (
          <p className="text-cyan-300 text-sm text-center py-8">در حال خواندن اکسل…</p>
        ) : (
          <AdsWorkTable
            ads={ads}
            users={data?.users || []}
            editable={false}
            emptyMessage="هنوز گزارشی ساخته نشده؛ لینک دیوار را وارد کن و «دریافت اکسل» را بزن."
          />
        )}

        <div className="mt-6 text-center">
          <Link
            href="/dashboard"
            className="inline-block px-5 py-2.5 rounded-lg text-sm font-semibold text-gray-100
                       bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500
                       border border-cyan-400/40 shadow-[0_0_20px_rgba(0,200,255,0.25)] transition-all"
          >
            {total > PREVIEW_LIMIT
              ? "برای دیدن همه آگهی‌ها و پیگیری وارد داشبورد شو"
              : "ورود به داشبورد"}
          </Link>
        </div>
      </section>
    </div>
  );
}
