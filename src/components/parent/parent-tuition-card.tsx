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
    <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-paper space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Phiếu học phí kỳ {invoice.billingPeriod}
        </h2>
        <InvoiceStatusBadge status={status} isOverdue={invoice.isOverdue} />
      </div>

      <div className="text-xs space-y-2 tabular-nums text-ink-soft">
        <div className="flex justify-between">
          <span>
            {invoice.billableSessions} buổi × {formatVnd(invoice.feePerSession)}
          </span>
          <span className="font-medium text-ink">{formatVnd(invoice.baseAmount)}</span>
        </div>
        {invoice.excusedSessions > 0 && (
          <div className="flex justify-between">
            <span>Nghỉ có phép (chờ xếp học bù)</span>
            <span className="font-medium text-good-ink">{invoice.excusedSessions} buổi</span>
          </div>
        )}
        {invoice.adjustmentAmount !== 0 && (
          <div className="flex justify-between gap-2">
            <span>Điều chỉnh ({invoice.adjustmentReason})</span>
            <span className="font-medium text-ink">{formatVnd(invoice.adjustmentAmount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-2.5 border-t border-line text-sm font-bold text-ink">
          <span>Tổng cần đóng</span>
          <span className="text-brand">{formatVnd(invoice.finalAmount)}</span>
        </div>
      </div>

      {status !== "paid" && (
        <div className="p-3.5 rounded-xl bg-page border border-line flex flex-col sm:flex-row items-center gap-4">
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`Mã VietQR đóng học phí kỳ ${invoice.billingPeriod}`}
              className="w-36 h-36 bg-surface p-1.5 rounded-xl border border-line"
            />
            <a
              href={qrDataUrl}
              download={`VietQR-${invoice.billingPeriod}.png`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
            >
              <Download className="w-3 h-3" />
              Lưu ảnh QR
            </a>
          </div>

          <div className="flex-1 space-y-1.5 text-xs text-center sm:text-left min-w-0">
            <div className="font-bold text-ink">Quét mã VietQR · {bankName}</div>
            <div className="text-ink-soft">
              STK: <strong className="font-mono text-ink">{accountNo}</strong> · {accountName}
            </div>
            <div className="font-mono text-brand bg-brand-soft px-2.5 py-1 rounded-md inline-block">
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
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface border border-line-strong font-semibold text-ink-strong cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? "Đã copy ND" : "Copy ND CK"}
              </button>
              <button
                type="button"
                disabled={submitting || status === "pending_verify"}
                onClick={reportPaid}
                className="ss-button ss-button-primary"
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
