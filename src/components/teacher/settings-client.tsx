"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, DatabaseBackup, Trash2, Save, BookOpenCheck, ShieldCheck } from "lucide-react";
import type { AppSettings } from "@/lib/db/types";
import { VIETQR_BANKS } from "@/lib/vietqr";

export function SettingsClient({ initialSettings }: { initialSettings: AppSettings }) {
  const router = useRouter();
  const [schoolName, setSchoolName] = useState(initialSettings.schoolName);
  const [teacherDisplayName, setTeacherDisplayName] = useState(initialSettings.teacherDisplayName);
  const [tagsInput, setTagsInput] = useState(initialSettings.quickTags.join("\n"));
  const [bankBin, setBankBin] = useState(initialSettings.bankBin);
  const [accountNo, setAccountNo] = useState(initialSettings.accountNo);
  const [accountName, setAccountName] = useState(initialSettings.accountName);
  const [lastBackupAt, setLastBackupAt] = useState(initialSettings.lastBackupAt);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3200);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const selectedBank = VIETQR_BANKS.find((b) => b.bin === bankBin);
    const quickTags = tagsInput
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName,
          teacherDisplayName,
          quickTags,
          bankBin,
          bankName: selectedBank?.shortName ?? initialSettings.bankName,
          accountNo,
          accountName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Không thể lưu cấu hình");
        return;
      }
      notify("Đã lưu cấu hình lớp học, Tag nhận xét & thông tin VietQR!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function triggerBackup() {
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "backup" }),
    });
    const data = await res.json();
    if (res.ok) {
      setLastBackupAt(data.backup.createdAt);
      notify(`Đã tạo bản sao lưu ${data.backup.fileName} (${Math.round(data.backup.sizeBytes / 1024)} KB)`);
    } else {
      notify(data.error || "Lỗi sao lưu");
    }
  }

  async function triggerCleanup() {
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cleanup_speaking" }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(`Đã dọn ${data.cleanedCount} file ghi âm Speaking quá 60 ngày (giữ nguyên điểm số).`);
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-xl font-bold heading-tight text-[#101828]">
          Cài đặt Hệ thống, Sao lưu & Hướng dẫn 1 trang
        </h1>
        <p className="text-xs text-[#667085] mt-0.5">
          Chỉ tài khoản Giáo viên (Admin) được truy cập. Đảm bảo vận hành độc lập 100%, luôn có bản dự phòng Excel.
        </p>
      </div>

      {/* 1-Click Export & Backup Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a
          href="/api/export/excel"
          className="bg-white border border-[#EAECF0] hover:border-[#4F46E5] rounded-xl p-4 shadow-u-xs flex items-start gap-3 transition"
        >
          <span className="w-9 h-9 rounded-lg bg-[#ECFDF3] text-[#027A48] flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" />
          </span>
          <div>
            <div className="text-sm font-bold text-[#101828]">Xuất toàn bộ ra Excel (.xlsx)</div>
            <div className="text-xs text-[#667085] mt-0.5">
              1 chạm tải 4 sheet chuẩn: Học sinh · Điểm danh · Học phí · 15 Khiên.
            </div>
          </div>
        </a>

        <button
          type="button"
          onClick={triggerBackup}
          className="text-left bg-white border border-[#EAECF0] hover:border-[#4F46E5] rounded-xl p-4 shadow-u-xs flex items-start gap-3 transition cursor-pointer"
        >
          <span className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <DatabaseBackup className="w-5 h-5" />
          </span>
          <div>
            <div className="text-sm font-bold text-[#101828]">Sao lưu CSDL ngay</div>
            <div className="text-xs text-[#667085] mt-0.5">
              Gần nhất: {lastBackupAt ? lastBackupAt.slice(0, 16).replace("T", " ") : "Chưa có"}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={triggerCleanup}
          className="text-left bg-white border border-[#EAECF0] hover:border-[#F79009] rounded-xl p-4 shadow-u-xs flex items-start gap-3 transition cursor-pointer"
        >
          <span className="w-9 h-9 rounded-lg bg-[#FFFAEB] text-[#B54708] flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </span>
          <div>
            <div className="text-sm font-bold text-[#101828]">Dọn Audio Speaking &gt; 60 ngày</div>
            <div className="text-xs text-[#667085] mt-0.5">
              Xóa file ghi âm cũ để giữ dung lượng Cloud gọn, giữ nguyên điểm sao.
            </div>
          </div>
        </button>
      </div>

      {/* Config Form + 1-Page Quick Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSaveSettings}
          className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-sm space-y-4 text-xs"
        >
          <h2 className="text-sm font-bold text-[#101828]">Quy chuẩn Lớp học, Tag nhận xét & VietQR</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#344054] mb-1">Tên lớp / trung tâm tại nhà</label>
              <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
            </div>
            <div>
              <label className="block font-semibold text-[#344054] mb-1">Tên giáo viên hiển thị</label>
              <input value={teacherDisplayName} onChange={(e) => setTeacherDisplayName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
            </div>
          </div>

          <div className="pt-3 border-t border-[#EAECF0] space-y-3">
            <div className="font-semibold text-[#101828]">Thông tin tài khoản nhận học phí (Sinh mã VietQR)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[#667085] mb-1">Ngân hàng</label>
                <select value={bankBin} onChange={(e) => setBankBin(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                  {VIETQR_BANKS.map((b) => (
                    <option key={b.bin} value={b.bin}>{b.shortName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#667085] mb-1">Số tài khoản</label>
                <input value={accountNo} onChange={(e) => setAccountNo(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] font-mono" />
              </div>
              <div>
                <label className="block text-[#667085] mb-1">Chủ tài khoản (không dấu)</label>
                <input value={accountName} onChange={(e) => setAccountName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] uppercase" />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#EAECF0]">
            <label className="block font-semibold text-[#344054] mb-1">
              Bộ Tag nhận xét nhanh (mỗi dòng 1 thẻ — dùng 1 chạm cuối buổi)
            </label>
            <textarea rows={6} value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} className="w-full p-3 rounded-lg border border-[#D0D5DD] vn-body" />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#4F46E5] text-white font-semibold hover:bg-[#4338CA] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Đang lưu..." : "Lưu cấu hình"}
          </button>
        </form>

        {/* 1-Page Quick Operational Guide (NV-17 / HD-23) */}
        <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-sm space-y-4">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-[#4F46E5]" />
            <h2 className="text-sm font-bold text-[#101828]">Hướng dẫn Vận hành 1 Trang (Tự dùng 100%)</h2>
          </div>

          <ol className="space-y-3 text-xs text-[#475467] vn-body list-decimal pl-4">
            <li>
              <strong className="text-[#101828]">Trước buổi dạy (1 phút):</strong> Vào mục <strong>Hôm nay</strong>, xem ô cảnh báo từ vựng lớp hay sai, chọn Unit rồi bấm <em>Trình chiếu trên lớp</em>. Nếu mất Wi-Fi, bấm <em>In PDF Offline</em> trong Kho Học liệu.
            </li>
            <li>
              <strong className="text-[#101828]">Cuối buổi dạy (2 phút):</strong> Chạm đổi trạng thái bé nghỉ (mặc định Có mặt), bấm <code>+⭐</code>, chạm tên bé chọn 2–3 Tag nhận xét, rồi bấm <strong>Lưu & Giao bài Unit cho cả lớp</strong>.
            </li>
            <li>
              <strong className="text-[#101828]">Gửi phụ huynh (30 giây):</strong> Bấm <em>Copy tin Zalo</em> để dán vào nhóm/riêng phụ huynh. Phụ huynh mở link xem nhận xét, 15 Khiên và quét mã VietQR không cần cài app.
            </li>
            <li>
              <strong className="text-[#101828]">Cuối tuần & Cuối tháng (5 phút):</strong> Vào <strong>Học phí & VietQR</strong> đánh dấu Đã đóng 1 chạm; cuối Chủ nhật bấm <em>Xuất toàn bộ ra Excel (.xlsx)</em> lưu 1 bản dự phòng.
            </li>
          </ol>

          <div className="p-3 rounded-xl bg-[#EEF2FF] text-[#4338CA] text-xs flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Phân quyền an toàn:</strong> Khi có Trợ giảng phụ lớp, cấp tài khoản vai trò <em>Trợ giảng</em> — hệ thống tự ẩn hoàn toàn Học phí, Doanh thu và Cài đặt ngân hàng.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
