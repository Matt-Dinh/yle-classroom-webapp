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
        <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-ink text-chalk text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-xl font-bold heading-display text-ink">
          Quản lý Học phí & Mã VietQR Tự động
        </h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Liên thông trực tiếp từ dữ liệu điểm danh · Ngân hàng nhận: <strong>{bank.bankName}</strong> ({bank.accountNo} — {bank.accountName}).
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface border border-line rounded-xl p-4 shadow-paper">
          <div className="text-xs font-medium text-ink-muted">Đã thu kỳ này</div>
          <div className="text-xl font-bold tabular-nums text-good-ink mt-1">{formatVnd(totalCollected)}</div>
        </div>
        <div className="bg-surface border border-line rounded-xl p-4 shadow-paper">
          <div className="text-xs font-medium text-ink-muted">Chờ thanh toán</div>
          <div className="text-xl font-bold tabular-nums text-brand mt-1">{formatVnd(totalPending)}</div>
        </div>
        <div className="bg-surface border border-line rounded-xl p-4 shadow-paper">
          <div className="text-xs font-medium text-ink-muted">PH báo đã CK (Chờ soát)</div>
          <div className="text-xl font-bold tabular-nums text-ink mt-1">{verifyCnt} phiếu</div>
        </div>
        <div className="bg-surface border border-line rounded-xl p-4 shadow-paper">
          <div className="text-xs font-medium text-ink-muted">Quá hạn &gt; 10 ngày</div>
          <div className={`text-xl font-bold tabular-nums mt-1 ${overdueCnt > 0 ? "text-danger-ink" : "text-good-ink"}`}>
            {overdueCnt} phiếu
          </div>
        </div>
      </div>

      {/* Filter Bar + Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-lift">
        <div className="px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-2">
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
                    ? "bg-leaf text-ink"
                    : "bg-page text-ink-soft hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-ink-muted">{filtered.length} phiếu học phí</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-page border-b border-line font-semibold text-ink-muted">
                <th className="py-2.5 px-4">Học sinh & Lớp</th>
                <th className="py-2.5 px-4">Mô hình · Buổi</th>
                <th className="py-2.5 px-4 text-right">Tổng cần đóng</th>
                <th className="py-2.5 px-4">Trạng thái</th>
                <th className="py-2.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-page/60">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink">{inv.studentName}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-ink-muted">{inv.className}</span>
                      <YleLevelBadge level={inv.yleLevel} />
                    </div>
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    <div className="font-medium text-ink">
                      {inv.billingMode === "monthly" ? "Theo tháng" : "Gói buổi"} · {inv.billableSessions} buổi
                    </div>
                    <div className="text-ink-muted">
                      Nghỉ phép: {inv.excusedSessions}
                      {inv.adjustmentAmount !== 0 ? ` · ĐC: ${formatVnd(inv.adjustmentAmount)}` : ""}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <div className="font-bold text-sm text-ink">{formatVnd(inv.finalAmount)}</div>
                    <div className="text-ink-muted">Hạn: {formatDateVi(inv.dueDate)}</div>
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line-strong bg-surface font-semibold text-ink-strong hover:border-brand cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 text-brand" />
                        QR & ĐC
                      </button>
                      <button
                        type="button"
                        onClick={() => copyZaloReminder(inv)}
                        title="Copy tin nhắc Zalo"
                        className="p-1.5 rounded-lg border border-line-strong bg-surface text-ink-soft hover:text-brand cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {inv.status !== "paid" && (
                        <button
                          type="button"
                          onClick={() => updateInvoice(inv.id, { status: "paid" })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-good text-chalk font-semibold hover:opacity-95 cursor-pointer"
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
          className="fixed inset-0 z-50 bg-night/55 flex items-center justify-center p-4"
        >
          <div className="bg-surface rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">Phiếu thu & VietQR — {activeInv.studentName}</h3>
                <p className="text-xs text-ink-muted">{activeInv.className} · Kỳ {activeInv.billingPeriod}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng cửa sổ phiếu thu"
                onClick={() => setActiveInv(null)}
                className="p-1.5 text-ink-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center p-4 rounded-xl bg-page border border-line space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeInv.qrDataUrl}
                alt={`Mã VietQR thanh toán học phí ${activeInv.studentName}`}
                className="w-44 h-44 bg-surface p-2 rounded-xl border border-line"
              />
              <div className="text-sm font-bold text-brand tabular-nums">{formatVnd(activeInv.finalAmount)}</div>
              <div className="text-xs font-mono text-ink-soft">{activeInv.transferNote}</div>
              <div className="text-[11px] text-ink-muted">
                {bank.bankName} · {bank.accountNo} · {bank.accountName}
              </div>
            </div>

            {/* Occam's Razor Manual Adjustment */}
            {activeInv.status === "paid" ? (
              <div className="p-3.5 rounded-xl border border-good-line bg-good-soft text-xs text-good-ink font-medium">
                Phiếu học phí này đã được khóa sổ (Đã đóng). Không thể chỉnh sửa số tiền hoặc đảo trạng thái.
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-line space-y-2.5 text-xs">
                <div className="font-semibold text-ink flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-brand" />
                  Điều chỉnh tay có lý do (ưu đãi / tài liệu / trừ buổi đặc biệt)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-ink-muted mb-1">Số tiền cộng/trừ (VNĐ)</label>
                    <input
                      type="number"
                      step={10000}
                      value={adjAmt}
                      onChange={(e) => setAdjAmt(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-line-strong tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-ink-muted mb-1">Lý do đối soát *</label>
                    <input
                      type="text"
                      placeholder="VD: Giảm 1 buổi lễ"
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-line-strong"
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
                  className="ss-button ss-button-primary w-full"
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
