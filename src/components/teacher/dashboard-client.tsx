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
        <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold heading-tight text-[#101828]">
            Dashboard Sức khỏe Lớp học (8 Chỉ số Xanh–Đỏ)
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Tự động tổng hợp thời gian thực từ 4 Trụ cột TC1–TC4 · Phát hiện sớm điểm nghẽn trước buổi dạy tiếp theo (Luồng B6).
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-white border border-[#EAECF0] font-semibold tabular-nums">
            {snapshot.summaryCounts.activeClasses} lớp · {snapshot.summaryCounts.activeStudents} học sinh
          </span>
          {isTeacher && (
            <span className="px-3 py-1.5 rounded-lg bg-[#ECFDF3] border border-[#ABEFC6] text-[#027A48] font-semibold tabular-nums">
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
                className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-semibold text-[#667085]">
                      #{kpi.index} · {kpi.pillar}
                    </span>
                    <h2 className="text-xs font-semibold text-[#344054] mt-0.5">{kpi.label}</h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      isGreen
                        ? "bg-[#ECFDF3] text-[#027A48]"
                        : "bg-[#FEF3F2] text-[#B42318]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isGreen ? "bg-[#12B76A]" : "bg-[#F04438]"
                      }`}
                    />
                    {isGreen ? "Xanh" : "Đỏ"}
                  </span>
                </div>

                <div>
                  <div
                    className={`text-2xl font-bold tabular-nums heading-tight ${
                      isGreen ? "text-[#101828]" : "text-[#B42318]"
                    }`}
                  >
                    {kpi.valueDisplay}
                  </div>
                  <div className="h-1.5 rounded-full bg-[#F2F4F7] overflow-hidden mt-2">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(8, kpi.progressPercent))}%`,
                        backgroundColor: isGreen ? "#12B76A" : "#F04438",
                      }}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-[#667085] space-y-0.5">
                  <div className="font-medium text-[#475467]">{kpi.detail}</div>
                  <div>{kpi.targetDisplay}</div>
                </div>
              </div>
            );
          })}
      </div>

      {/* Bottom Split: Actionable Alerts + Top Missed Vocabulary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Actionable Red Alerts */}
        <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#F04438]" />
              <h2 className="text-sm font-bold text-[#101828]">Việc cần chú ý hôm nay</h2>
            </div>
            <span className="text-xs font-semibold text-[#B42318]">
              {snapshot.alerts.filter((a) => isTeacher || a.category !== "tuition").length} cảnh báo
            </span>
          </div>

          {snapshot.alerts.filter((a) => isTeacher || a.category !== "tuition").length === 0 ? (
            <div className="p-4 rounded-xl bg-[#ECFDF3] text-[#027A48] text-xs font-medium flex items-center gap-2">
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
                        backgroundColor: isRed ? "#FEF3F2" : "#FFFAEB",
                        border: `1px solid ${isRed ? "#FEE4E2" : "#FEDF89"}`,
                      }}
                    >
                      <div className="space-y-0.5">
                        <div
                          className="text-xs font-bold"
                          style={{ color: isRed ? "#7A271A" : "#7A2E0E" }}
                        >
                          {al.title}
                        </div>
                        <div
                          className="text-xs vn-body"
                          style={{ color: isRed ? "#B42318" : "#B54708" }}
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
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#D92D20] text-white shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {al.actionLabel}
                        </button>
                      ) : al.actionHref ? (
                        <Link
                          href={al.actionHref}
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:border-[#4F46E5] shrink-0"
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
        <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-sm space-y-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#4F46E5]" />
            <h2 className="text-sm font-bold text-[#101828]">Top từ vựng cả lớp hay sai nhất</h2>
          </div>
          <p className="text-xs text-[#667085]">
            Tổng hợp tự động từ Cổng Học sinh để giáo viên ôn nhanh 3 phút đầu giờ (Luồng B6 → B1).
          </p>

          {snapshot.topMissedWords.length === 0 ? (
            <p className="text-xs text-[#027A48]">Chưa ghi nhận từ nào sai nhiều.</p>
          ) : (
            <div className="divide-y divide-[#EAECF0]">
              {snapshot.topMissedWords.map((item) => (
                <div key={item.word} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-sm font-bold text-[#101828]">{item.word}</span>
                    <span className="text-[#667085] ml-2">({item.unitTitle})</span>
                  </div>
                  <span className="font-semibold px-2.5 py-0.5 rounded-full bg-[#FFFAEB] text-[#B54708] tabular-nums">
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
