"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, QrCode, SlidersHorizontal, X } from "lucide-react";
import type { AppSettings, TuitionInvoice } from "@/lib/db/types";
import { InvoiceStatusBadge, YleLevelBadge } from "@/components/ui/badges";
import { formatDateVi, formatVnd } from "@/lib/utils";

type EnrichedInvoice = TuitionInvoice & {
  transferNote: string;
  qrDataUrl: string;
};

export function TuitionClient({
  initialInvoices,
  bank,
  appOrigin,
}: {
  initialInvoices: EnrichedInvoice[];
  bank: AppSettings;
  appOrigin: string;
}) {
  const router = useRouter();
  const [invoices, setInvoices] = useState(initialInvoices);
  const [filter, setFilter] = useState<"all" | "unpaid" | "overdue" | "paid">("all");
  const [activeInv, setActiveInv] = useState<EnrichedInvoice | null>(null);
  const [adjAmt, setAdjAmt] = useState(0);
  const [adjReason, setAdjReason] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3000);
  }

  const filtered = useMemo(() => {
    return invoices.filter((i) => {
      if (filter === "paid") return i.status === "paid";
      if (filter === "unpaid") return i.status !== "paid";
      if (filter === "overdue") return i.isOverdue;
      return true;
    });
  }, [invoices, filter]);

  const totalCollected = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.finalAmount, 0);
  const totalPending = invoices.filter((i) => i.status !== "paid").reduce((s, i) => s + i.finalAmount, 0);
  const overdueCnt = invoices.filter((i) => i.isOverdue).length;
  const verifyCnt = invoices.filter((i) => i.status === "pending_verify").length;

  async function updateInvoice(
    invoiceId: string,
    payload: { status?: TuitionInvoice["status"]; adjustmentAmount?: number; adjustmentReason?: string }
  ) {
    const res = await fetch("/api/tuition", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceId, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Không thể cập nhật học phí");
      return;
    }

    // Re-fetch enriched list with updated VietQR SVG for new amount
    const refreshed = await fetch("/api/tuition").then((r) => r.json());
    if (refreshed.invoices) {
      setInvoices(refreshed.invoices);
      if (activeInv && activeInv.id === invoiceId) {
        setActiveInv(refreshed.invoices.find((x: EnrichedInvoice) => x.id === invoiceId) ?? null);
      }
    }
    notify("Đã cập nhật phiếu học phí & tái tạo mã VietQR");
    router.refresh();
  }

  function copyZaloReminder(inv: EnrichedInvoice) {
    const url = `${appOrigin}/p/${inv.parentToken}`;
    const text = [
      `THÔNG BÁO HỌC PHÍ KỲ ${inv.billingPeriod} — ${inv.studentName} (${inv.className})`,
      `• Số buổi tính phí: ${inv.billableSessions} buổi (${inv.excusedSessions} nghỉ có phép)`,
      inv.adjustmentAmount !== 0
        ? `• Điều chỉnh: ${formatVnd(inv.adjustmentAmount)} (${inv.adjustmentReason})`
        : null,
      `• Tổng học phí: ${formatVnd(inv.finalAmount)} · Hạn đóng: ${inv.dueDate}`,
      `• Mở mã VietQR chuyển khoản nhanh (không cần đăng nhập): ${url}`,
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard?.writeText(text).catch(() => {});
    notify(`Đã copy tin nhắc học phí Zalo cho bé ${inv.studentName}`);
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-xl font-bold heading-tight text-[#101828]">
          Quản lý Học phí & Mã VietQR Tự động
        </h1>
        <p className="text-xs text-[#667085] mt-0.5">
          Liên thông trực tiếp từ dữ liệu điểm danh · Ngân hàng nhận: <strong>{bank.bankName}</strong> ({bank.accountNo} — {bank.accountName}).
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs">
          <div className="text-xs font-medium text-[#667085]">Đã thu kỳ này</div>
          <div className="text-xl font-bold tabular-nums text-[#027A48] mt-1">{formatVnd(totalCollected)}</div>
        </div>
        <div className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs">
          <div className="text-xs font-medium text-[#667085]">Chờ thanh toán</div>
          <div className="text-xl font-bold tabular-nums text-[#4F46E5] mt-1">{formatVnd(totalPending)}</div>
        </div>
        <div className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs">
          <div className="text-xs font-medium text-[#667085]">PH báo đã CK (Chờ soát)</div>
          <div className="text-xl font-bold tabular-nums text-[#101828] mt-1">{verifyCnt} phiếu</div>
        </div>
        <div className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs">
          <div className="text-xs font-medium text-[#667085]">Quá hạn &gt; 10 ngày</div>
          <div className={`text-xl font-bold tabular-nums mt-1 ${overdueCnt > 0 ? "text-[#B42318]" : "text-[#027A48]"}`}>
            {overdueCnt} phiếu
          </div>
        </div>
      </div>

      {/* Filter Bar + Table */}
      <div className="bg-white border border-[#EAECF0] rounded-xl overflow-hidden shadow-u-sm">
        <div className="px-4 py-3 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                ["all", "Tất cả"],
                ["unpaid", "Chưa đóng"],
                ["overdue", "Quá hạn"],
                ["paid", "Đã đóng"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  filter === key
                    ? "bg-[#4F46E5] text-white"
                    : "bg-[#F9FAFB] text-[#475467] hover:text-[#101828]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#667085]">{filtered.length} phiếu học phí</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F9FAFB] border-b border-[#EAECF0] font-semibold text-[#667085]">
                <th className="py-2.5 px-4">Học sinh & Lớp</th>
                <th className="py-2.5 px-4">Mô hình · Buổi</th>
                <th className="py-2.5 px-4 text-right">Tổng cần đóng</th>
                <th className="py-2.5 px-4">Trạng thái</th>
                <th className="py-2.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F9FAFB]/60">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#101828]">{inv.studentName}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[#667085]">{inv.className}</span>
                      <YleLevelBadge level={inv.yleLevel} />
                    </div>
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    <div className="font-medium text-[#101828]">
                      {inv.billingMode === "monthly" ? "Theo tháng" : "Gói buổi"} · {inv.billableSessions} buổi
                    </div>
                    <div className="text-[#667085]">
                      Nghỉ phép: {inv.excusedSessions}
                      {inv.adjustmentAmount !== 0 ? ` · ĐC: ${formatVnd(inv.adjustmentAmount)}` : ""}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <div className="font-bold text-sm text-[#101828]">{formatVnd(inv.finalAmount)}</div>
                    <div className="text-[#667085]">Hạn: {formatDateVi(inv.dueDate)}</div>
                  </td>
                  <td className="py-3 px-4">
                    <InvoiceStatusBadge status={inv.status} isOverdue={inv.isOverdue} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInv(inv);
                          setAdjAmt(inv.adjustmentAmount);
                          setAdjReason(inv.adjustmentReason);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] bg-white font-semibold text-[#344054] hover:border-[#4F46E5] cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#4F46E5]" />
                        QR & ĐC
                      </button>
                      <button
                        type="button"
                        onClick={() => copyZaloReminder(inv)}
                        title="Copy tin nhắc Zalo"
                        className="p-1.5 rounded-lg border border-[#D0D5DD] bg-white text-[#475467] hover:text-[#4F46E5] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {inv.status !== "paid" && (
                        <button
                          type="button"
                          onClick={() => updateInvoice(inv.id, { status: "paid" })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#12B76A] text-white font-semibold hover:opacity-95 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đã đóng
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* VietQR & Occam's Razor Adjustment Modal */}
      {activeInv && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Phiếu thu VietQR của ${activeInv.studentName}`}
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#101828]">Phiếu thu & VietQR — {activeInv.studentName}</h3>
                <p className="text-xs text-[#667085]">{activeInv.className} · Kỳ {activeInv.billingPeriod}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng cửa sổ phiếu thu"
                onClick={() => setActiveInv(null)}
                className="p-1.5 text-[#667085] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center p-4 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeInv.qrDataUrl}
                alt={`Mã VietQR thanh toán học phí ${activeInv.studentName}`}
                className="w-44 h-44 bg-white p-2 rounded-xl border border-[#EAECF0]"
              />
              <div className="text-sm font-bold text-[#4F46E5] tabular-nums">{formatVnd(activeInv.finalAmount)}</div>
              <div className="text-xs font-mono text-[#475467]">{activeInv.transferNote}</div>
              <div className="text-[11px] text-[#667085]">
                {bank.bankName} · {bank.accountNo} · {bank.accountName}
              </div>
            </div>

            {/* Occam's Razor Manual Adjustment */}
            {activeInv.status === "paid" ? (
              <div className="p-3.5 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] text-xs text-[#027A48] font-medium">
                Phiếu học phí này đã được khóa sổ (Đã đóng). Không thể chỉnh sửa số tiền hoặc đảo trạng thái.
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-[#EAECF0] space-y-2.5 text-xs">
                <div className="font-semibold text-[#101828] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#4F46E5]" />
                  Điều chỉnh tay có lý do (ưu đãi / tài liệu / trừ buổi đặc biệt)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[#667085] mb-1">Số tiền cộng/trừ (VNĐ)</label>
                    <input
                      type="number"
                      step={10000}
                      value={adjAmt}
                      onChange={(e) => setAdjAmt(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[#667085] mb-1">Lý do đối soát *</label>
                    <input
                      type="text"
                      placeholder="VD: Giảm 1 buổi lễ"
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D0D5DD]"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateInvoice(activeInv.id, {
                      adjustmentAmount: adjAmt,
                      adjustmentReason: adjReason,
                    })
                  }
                  className="w-full py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer"
                >
                  Lưu điều chỉnh & Cập nhật mã VietQR
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
