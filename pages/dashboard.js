"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdsWorkTable from "@/components/AdsWorkTable";
import ExportsList from "@/components/ExportsList";
import SendLink from "@/components/SendLink";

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

export default function Dashboard() {
  const router = useRouter();

  const [userData, setUserData] = useState(null);
  const [files, setFiles] = useState([]);
  const [filesError, setFilesError] = useState("");

  const [reportId, setReportId] = useState("latest");
  const [ads, setAds] = useState([]);
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loadingAds, setLoadingAds] = useState(true);
  const [adsError, setAdsError] = useState("");
  const [report, setReport] = useState(null);

  // بررسی نشست سمت سرور (کوکی امضاشده) + اطلاعات کاربر
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error("no session");
        if (!alive) return;
        setUserData(data.user);
        localStorage.setItem("user", JSON.stringify(data.user));
      } catch {
        localStorage.removeItem("user");
        if (alive) router.replace("/auth");
      }
    })();
    return () => {
      alive = false;
    };
  }, [router]);

  const loadFiles = useCallback(async () => {
    setFilesError("");
    try {
      const res = await fetch("/api/exports", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "خواندن آرشیو ناموفق بود");
      setFiles(data.files || []);
      return data.files || [];
    } catch (err) {
      setFilesError(err.message || "خطای ناشناخته");
      return [];
    }
  }, []);

  const loadAds = useCallback(async (id) => {
    setLoadingAds(true);
    setAdsError("");
    try {
      const query = id && id !== "latest" ? "?report=" + encodeURIComponent(id) : "";
      const res = await fetch("/api/ads" + query, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "خواندن آگهی‌ها ناموفق بود");
      setAds(data.ads || []);
      setUsers(data.users || []);
      setTotal(data.total || 0);
      setReport(data.report || null);
    } catch (err) {
      console.error(err);
      setAdsError(err.message || "خطای ناشناخته");
      setAds([]);
    } finally {
      setLoadingAds(false);
    }
  }, []);

  useEffect(() => {
    if (!userData) return;
    (async () => {
      await loadFiles();
      await loadAds("latest");
    })();
  }, [userData, loadFiles, loadAds]);

  const handleCreated = async () => {
    setReportId("latest");
    await loadFiles();
    await loadAds("latest");
  };

  const handleReportChange = (id) => {
    setReportId(id);
    loadAds(id);
  };

  const handleTrackingUpdate = (token, entry) => {
    setAds((prev) =>
      prev.map((ad) =>
        ad.token === token
          ? {
              ...ad,
              status: entry.status || ad.status,
              assigneeId: entry.assigneeId || "",
              assigneeName: entry.assigneeName || "",
              assigneeColor: entry.assigneeColor || "",
              phone: entry.phone ?? ad.phone,
            }
          : ad
      )
    );
  };

  const handleDeleteFile = async (id) => {
    if (!window.confirm("این فایل از آرشیو حذف شود؟")) return;
    try {
      const res = await fetch("/api/exports?id=" + encodeURIComponent(id), {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "حذف ناموفق بود");
      await loadFiles();
      if (reportId === id) {
        setReportId("latest");
        await loadAds("latest");
      }
    } catch (err) {
      alert("خطا: " + (err.message || "حذف ناموفق بود"));
    }
  };

  if (!userData) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-300 font-[Vazirmatn] text-lg">
        در حال بارگذاری اطلاعات کاربر...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#020617] to-[#0a1a2f] text-gray-200 flex flex-col sm:flex-row-reverse font-[Vazirmatn]">
      {/* 🔹 سایدبار */}
      <aside className="w-full sm:w-72 bg-[#04111f] border-b sm:border-b-0 sm:border-l border-cyan-700 flex flex-col sm:items-end p-4 sm:p-6">
        <div className="mb-4 sm:mb-6 w-full text-right">
          <h2 className="text-lg sm:text-xl font-bold text-cyan-300 mb-2">پروفایل</h2>
          <p className="font-en text-cyan-400">
            {userData.username}
            <span className="font-bold font-[Vazirmatn] text-gray-200"> : نام کاربری </span>
          </p>
          <p className="mt-2">
            <span
              className="px-2 py-1 rounded text-xs sm:text-sm inline-block mt-1 text-gray-100 font-bold"
              style={{ backgroundColor: userData.user_color }}
            >
              {userData.user_color}
            </span>
            <span className="font-bold font-[Vazirmatn]"> : رنگ ثابت </span>
          </p>
          <p className="mt-2">
            <span className="text-cyan-400 font-en font-bold">{userData.user_role}</span>
            <span className="font-bold text-gray-200"> : نقش </span>
          </p>
        </div>

        <nav className="flex flex-row sm:flex-col gap-3 w-full justify-around font-[Vazirmatn] sm:justify-end text-center sm:text-right">
          <button
            onClick={async () => {
              await loadFiles();
              await loadAds(reportId);
            }}
            className="font-[Vazirmatn] w-full text-base font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 
                      text-gray-100 hover:from-blue-500 hover:to-cyan-400 border border-cyan-500/40 rounded-lg 
                      py-2.5 transition-all duration-300 shadow-md active:scale-[0.98]"
          >
            🔄 به‌روزرسانی
          </button>
        </nav>

        <div className="hidden sm:block w-full text-right mt-6 text-xs text-gray-400 border-t border-cyan-700 pt-4 leading-relaxed">
          رنگ هر ردیف، رنگ کاربری است که مسئول آن آگهی شده. وضعیت پیگیری و شماره تماس
          به‌صورت جدا از فایل اکسل ذخیره می‌شوند.
        </div>

        <button
          onClick={async () => {
            try {
              await fetch("/api/auth/signout", { method: "POST" });
            } catch {
              // حتی اگر درخواست شکست خورد، از حساب خارج می‌شویم
            }
            localStorage.removeItem("user");
            localStorage.removeItem("userData");
            window.location.href = "/";
          }}
          className="font-[Vazirmatn] mt-6 w-full text-base font-semibold py-2.5 rounded-lg text-gray-100 
                     bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-pink-500 
                     shadow-[0_0_25px_rgba(255,105,180,0.4)] border border-cyan-300/30
                     hover:shadow-[0_0_35px_rgba(255,105,180,0.6)] 
                     hover:from-cyan-300 hover:to-pink-400 transition-all duration-300 active:scale-[0.98]"
        >
          بازگشت به صفحه اصلی
        </button>
      </aside>

      {/* 🟩 محتوا */}
      <main className="flex-1 p-4 sm:p-6 space-y-6">
        {/* ارسال لینک */}
        <SendLink onCreated={handleCreated} compact />

        {/* انتخاب گزارش */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between bg-[#0b1624]/60 border border-cyan-700/40 rounded-2xl p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm text-cyan-300 font-semibold">گزارش:</span>
            <select
              value={reportId}
              onChange={(e) => handleReportChange(e.target.value)}
              className="bg-[#0a0f1f] text-sm text-gray-200 border border-cyan-700 rounded px-3 py-2 focus:outline-none max-w-full"
            >
              <option value="latest">آخرین گزارش</option>
              {files.map((file) => (
                <option key={file.id} value={file.id}>
                  {formatDate(file.createdAt)} — {String(file.link || "").replace(/^https?:\/\//, "")}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-gray-400">
            {loadingAds
              ? "در حال خواندن…"
              : adsError
              ? ""
              : total > 0
              ? `${total} آگهی — بدون محدودیت`
              : "گزارشی برای نمایش نیست"}
          </div>
        </div>

        {adsError && (
          <p className="text-pink-400 text-sm">⚠️ {adsError}</p>
        )}

        {loadingAds ? (
          <p className="text-cyan-300 text-sm text-center py-8">در حال خواندن اکسل…</p>
        ) : (
          <AdsWorkTable
            ads={ads}
            users={users}
            editable
            onUpdate={handleTrackingUpdate}
            emptyMessage="در این گزارش آگهی‌ای نیست. یک لینک دیوار بده تا گزارش ساخته شود."
          />
        )}

        {report?.link && (
          <p className="text-xs text-gray-500 break-all">
            منبع: {report.link} · ساخته‌شده: {formatDate(report.createdAt)}
          </p>
        )}

        {/* آرشیو */}
        <section className="pt-2">
          <h2 className="text-lg font-bold text-cyan-300 mb-4">آرشیو فایل‌های اکسل</h2>
          <ExportsList
            files={files}
            loading={false}
            error={filesError}
            onDelete={handleDeleteFile}
          />
        </section>
      </main>
    </div>
  );
}
