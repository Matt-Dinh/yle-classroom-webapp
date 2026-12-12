"use client";

import React, { useState } from "react";
import { Copy, CheckCircle2, Download } from "lucide-react";
import type { TuitionInvoice } from "@/lib/db/types";
import { InvoiceStatusBadge } from "@/components/ui/badges";
import { formatVnd } from "@/lib/utils";

export function ParentTuitionCard({
  invoice,
  parentToken,
  bankName,
  accountNo,
  accountName,
  transferNote,
  qrDataUrl,
}: {
  invoice: TuitionInvoice;
  parentToken: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  transferNote: string;
  qrDataUrl: string;
}) {
  const [status, setStatus] = useState(invoice.status);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function reportPaid() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/parent/report-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentToken, invoiceId: invoice.id }),
      });
      if (res.ok) setStatus("pending_verify");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-white border border-[#EAECF0] rounded-2xl p-4 sm:p-5 shadow-u-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
          Phiếu học phí kỳ {invoice.billingPeriod}
        </h2>
        <InvoiceStatusBadge status={status} isOverdue={invoice.isOverdue} />
      </div>

      <div className="text-xs space-y-2 tabular-nums text-[#475467]">
        <div className="flex justify-between">
          <span>
            {invoice.billableSessions} buổi × {formatVnd(invoice.feePerSession)}
          </span>
          <span className="font-medium text-[#101828]">{formatVnd(invoice.baseAmount)}</span>
        </div>
        {invoice.excusedSessions > 0 && (
          <div className="flex justify-between">
            <span>Nghỉ có phép (chờ xếp học bù)</span>
            <span className="font-medium text-[#027A48]">{invoice.excusedSessions} buổi</span>
          </div>
        )}
        {invoice.adjustmentAmount !== 0 && (
          <div className="flex justify-between gap-2">
            <span>Điều chỉnh ({invoice.adjustmentReason})</span>
            <span className="font-medium text-[#101828]">{formatVnd(invoice.adjustmentAmount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-2.5 border-t border-[#EAECF0] text-sm font-bold text-[#101828]">
          <span>Tổng cần đóng</span>
          <span className="text-[#4F46E5]">{formatVnd(invoice.finalAmount)}</span>
        </div>
      </div>

      {status !== "paid" && (
        <div className="p-3.5 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] flex flex-col sm:flex-row items-center gap-4">
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`Mã VietQR đóng học phí kỳ ${invoice.billingPeriod}`}
              className="w-36 h-36 bg-white p-1.5 rounded-xl border border-[#EAECF0]"
            />
            <a
              href={qrDataUrl}
              download={`VietQR-${invoice.billingPeriod}.png`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4F46E5] hover:underline"
            >
              <Download className="w-3 h-3" />
              Lưu ảnh QR
            </a>
          </div>

          <div className="flex-1 space-y-1.5 text-xs text-center sm:text-left min-w-0">
            <div className="font-bold text-[#101828]">Quét mã VietQR · {bankName}</div>
            <div className="text-[#475467]">
              STK: <strong className="font-mono text-[#101828]">{accountNo}</strong> · {accountName}
            </div>
            <div className="font-mono text-[#4F46E5] bg-[#EEF2FF] px-2.5 py-1 rounded-md inline-block">
              {transferNote}
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1.5">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(transferNote).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#D0D5DD] font-semibold text-[#344054] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? "Đã copy ND" : "Copy ND CK"}
              </button>
              <button
                type="button"
                disabled={submitting || status === "pending_verify"}
                onClick={reportPaid}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4F46E5] text-white font-semibold disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {status === "pending_verify" ? "Đã báo cô đối soát" : "Tôi đã chuyển khoản"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
