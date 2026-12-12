"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Copy, ArrowRight, BookOpen } from "lucide-react";
import type { DashboardSnapshot } from "@/lib/db/types";
import { formatVnd } from "@/lib/utils";

export function DashboardClient({
  snapshot,
  isTeacher,
}: {
  snapshot: DashboardSnapshot;
  isTeacher: boolean;
}) {
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-ink text-chalk text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold heading-display text-ink">
            Dashboard Sức khỏe Lớp học (8 Chỉ số Xanh–Đỏ)
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Tự động tổng hợp thời gian thực từ 4 Trụ cột TC1–TC4 · Phát hiện sớm điểm nghẽn trước buổi dạy tiếp theo (Luồng B6).
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-surface border border-line font-semibold tabular-nums">
            {snapshot.summaryCounts.activeClasses} lớp · {snapshot.summaryCounts.activeStudents} học sinh
          </span>
          {isTeacher && (
            <span className="px-3 py-1.5 rounded-lg bg-good-soft border border-good-line text-good-ink font-semibold tabular-nums">
              Đã thu: {formatVnd(snapshot.summaryCounts.monthlyRevenueCollected)}
            </span>
          )}
        </div>
      </div>

      {/* 8 Traffic-Light KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {snapshot.kpis
          .filter((k) => isTeacher || k.id !== "kpi-tuition")
          .map((kpi) => {
            const isGreen = kpi.status === "green";
            return (
              <div
                key={kpi.id}
                className="bg-surface border border-line rounded-xl p-4 shadow-paper flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-semibold text-ink-muted">
                      #{kpi.index} · {kpi.pillar}
                    </span>
                    <h2 className="text-xs font-semibold text-ink-strong mt-0.5">{kpi.label}</h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      isGreen
                        ? "bg-good-soft text-good-ink"
                        : "bg-danger-soft text-danger-ink"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isGreen ? "bg-good" : "bg-danger"
                      }`}
                    />
                    {isGreen ? "Xanh" : "Đỏ"}
                  </span>
                </div>

                <div>
                  <div
                    className={`text-2xl font-bold tabular-nums heading-display ${
                      isGreen ? "text-ink" : "text-danger-ink"
                    }`}
                  >
                    {kpi.valueDisplay}
                  </div>
                  <div className="h-1.5 rounded-full bg-canvas-muted overflow-hidden mt-2">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(8, kpi.progressPercent))}%`,
                        backgroundColor: isGreen ? "var(--color-good)" : "var(--color-danger)",
                      }}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-ink-muted space-y-0.5">
                  <div className="font-medium text-ink-soft">{kpi.detail}</div>
                  <div>{kpi.targetDisplay}</div>
                </div>
              </div>
            );
          })}
      </div>

      {/* Bottom Split: Actionable Alerts + Top Missed Vocabulary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Actionable Red Alerts */}
        <div className="lg:col-span-7 bg-surface border border-line rounded-2xl p-5 shadow-lift space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-danger" />
              <h2 className="text-sm font-bold text-ink">Việc cần chú ý hôm nay</h2>
            </div>
            <span className="text-xs font-semibold text-danger-ink">
              {snapshot.alerts.filter((a) => isTeacher || a.category !== "tuition").length} cảnh báo
            </span>
          </div>

          {snapshot.alerts.filter((a) => isTeacher || a.category !== "tuition").length === 0 ? (
            <div className="p-4 rounded-xl bg-good-soft text-good-ink text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Mọi chỉ số đều ở trạng thái Xanh ổn định!
            </div>
          ) : (
            <div className="space-y-2.5">
              {snapshot.alerts
                .filter((a) => isTeacher || a.category !== "tuition")
                .map((al) => {
                  const isRed = al.severity === "red";
                  return (
                    <div
                      key={al.id}
                      className="p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{
                        backgroundColor: isRed ? "var(--color-danger-soft)" : "var(--color-notice-soft)",
                        border: `1px solid ${isRed ? "var(--color-danger-soft)" : "var(--color-notice-line)"}`,
                      }}
                    >
                      <div className="space-y-0.5">
                        <div
                          className="text-xs font-bold"
                          style={{ color: isRed ? "var(--color-danger-ink)" : "var(--color-notice-ink)" }}
                        >
                          {al.title}
                        </div>
                        <div
                          className="text-xs vn-body"
                          style={{ color: isRed ? "var(--color-danger-ink)" : "var(--color-notice-ink)" }}
                        >
                          {al.description}
                        </div>
                      </div>

                      {al.copyMessage ? (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(al.copyMessage!).catch(() => {});
                            notify("Đã copy tin nhắn hỏi thăm phụ huynh sẵn sàng dán Zalo!");
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-danger text-chalk shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {al.actionLabel}
                        </button>
                      ) : al.actionHref ? (
                        <Link
                          href={al.actionHref}
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-surface border border-line-strong text-ink-strong hover:border-brand shrink-0"
                        >
                          {al.actionLabel}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : null}
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Top Missed Words Feeding B1 */}
        <div className="lg:col-span-5 bg-surface border border-line rounded-2xl p-5 shadow-lift space-y-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-brand" />
            <h2 className="text-sm font-bold text-ink">Top từ vựng cả lớp hay sai nhất</h2>
          </div>
          <p className="text-xs text-ink-muted">
            Tổng hợp tự động từ Cổng Học sinh để giáo viên ôn nhanh 3 phút đầu giờ (Luồng B6 → B1).
          </p>

          {snapshot.topMissedWords.length === 0 ? (
            <p className="text-xs text-good-ink">Chưa ghi nhận từ nào sai nhiều.</p>
          ) : (
            <div className="divide-y divide-line">
              {snapshot.topMissedWords.map((item) => (
                <div key={item.word} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-sm font-bold text-ink">{item.word}</span>
                    <span className="text-ink-muted ml-2">({item.unitTitle})</span>
                  </div>
                  <span className="font-semibold px-2.5 py-0.5 rounded-full bg-notice-soft text-notice-ink tabular-nums">
                    {item.count} lượt sai
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
