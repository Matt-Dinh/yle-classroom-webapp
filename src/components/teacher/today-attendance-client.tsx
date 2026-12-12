"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Star,
  BookOpen,
  NotebookPen,
  AlertCircle,
  Presentation,
  Send,
  Users,
  CheckCheck,
} from "lucide-react";
import type { AttendanceRecord, SessionRecord, YleUnit } from "@/lib/db/types";
import type { AttendanceStatus } from "@/lib/billing";
import { buildZaloSummary } from "@/lib/billing";
import { YleLevelBadge } from "@/components/ui/badges";
import { formatDateVi, getInitials } from "@/lib/utils";

type EnrichedSession = SessionRecord & {
  attendance: AttendanceRecord[];
  missedWords: string[];
};

const STATUS_CYCLE: AttendanceStatus[] = ["present", "excused", "unexcused", "makeup", "paused"];
const STATUS_META: Record<
  AttendanceStatus,
  { label: string; dot: string; bg: string; text: string; border: string }
> = {
  present: { label: "Có mặt", dot: "#12B76A", bg: "#ECFDF3", text: "#027A48", border: "#ABEFC6" },
  excused: { label: "Nghỉ phép", dot: "#F79009", bg: "#FFFAEB", text: "#B54708", border: "#FEDF89" },
  unexcused: { label: "Nghỉ KP", dot: "#F04438", bg: "#FEF3F2", text: "#B42318", border: "#FECDCA" },
  makeup: { label: "Học bù", dot: "#0E9384", bg: "#F0FDF9", text: "#107569", border: "#99F6E0" },
  paused: { label: "Bảo lưu", dot: "#667085", bg: "#F2F4F7", text: "#344054", border: "#D0D5DD" },
};

const AVATAR_TINTS = [
  { bg: "#EEF2FF", fg: "#4F46E5" },
  { bg: "#ECFDF5", fg: "#059669" },
  { bg: "#F0F9FF", fg: "#0284C7" },
  { bg: "#FFF6D6", fg: "#B58000" },
];

export function TodayAttendanceClient({
  initialSessions,
  units,
  quickTags,
  appOrigin,
  canShareParentLink = true,
}: {
  initialSessions: EnrichedSession[];
  units: YleUnit[];
  quickTags: string[];
  appOrigin: string;
  canShareParentLink?: boolean;
}) {
  const [sessions, setSessions] = useState<EnrichedSession[]>(initialSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(initialSessions[0]?.id ?? "");
  const [expandedStudentId, setExpandedStudentId] = useState<string>(
    initialSessions[0]?.attendance[0]?.studentId ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId]
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3000);
  }

  function updateActiveSession(updater: (ses: EnrichedSession) => EnrichedSession) {
    setSessions((prev) => prev.map((s) => (s.id === activeSession?.id ? updater(s) : s)));
  }

  function cycleStudentStatus(studentId: string) {
    updateActiveSession((ses) => ({
      ...ses,
      attendance: ses.attendance.map((rec) => {
        if (rec.studentId !== studentId) return rec;
        const nextStatus = STATUS_CYCLE[(STATUS_CYCLE.indexOf(rec.status) + 1) % STATUS_CYCLE.length];
        return { ...rec, status: nextStatus };
      }),
    }));
  }

  function markAllPresent() {
    updateActiveSession((ses) => ({
      ...ses,
      attendance: ses.attendance.map((rec) => ({ ...rec, status: "present" })),
    }));
    notify("Đã chuyển toàn bộ lớp sang Có mặt");
  }

  function adjustStars(studentId: string, delta: number) {
    updateActiveSession((ses) => ({
      ...ses,
      attendance: ses.attendance.map((rec) =>
        rec.studentId === studentId
          ? { ...rec, sessionStars: Math.max(0, Math.min(20, rec.sessionStars + delta)) }
          : rec
      ),
    }));
  }

  function toggleQuickTag(studentId: string, tag: string) {
    updateActiveSession((ses) => ({
      ...ses,
      attendance: ses.attendance.map((rec) => {
        if (rec.studentId !== studentId) return rec;
        const has = rec.quickTags.includes(tag);
        return {
          ...rec,
          quickTags: has ? rec.quickTags.filter((t) => t !== tag) : [...rec.quickTags, tag],
        };
      }),
    }));
  }

  function updateCustomNote(studentId: string, note: string) {
    updateActiveSession((ses) => ({
      ...ses,
      attendance: ses.attendance.map((rec) =>
        rec.studentId === studentId ? { ...rec, customNote: note } : rec
      ),
    }));
  }

  async function handleSave(assignHomework: boolean) {
    if (!activeSession) return;
    setSaving(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSession.id,
          unitId: activeSession.unitId,
          homeworkAssigned: assignHomework ? true : activeSession.homeworkAssigned,
          records: activeSession.attendance.map((a) => ({
            studentId: a.studentId,
            status: a.status,
            quickTags: a.quickTags,
            customNote: a.customNote,
            sessionStars: a.sessionStars,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Không thể lưu điểm danh");
        return;
      }
      if (assignHomework) {
        updateActiveSession((ses) => ({ ...ses, homeworkAssigned: true }));
      }
      notify(
        assignHomework
          ? `Đã lưu điểm danh (${data.savedCount} bé), cập nhật học phí & mở bài ôn Unit cho cả lớp!`
          : `Đã lưu điểm danh ${data.savedCount} học sinh & đồng bộ học phí!`
      );
    } catch {
      notify("Lỗi kết nối khi lưu điểm danh");
    } finally {
      setSaving(false);
    }
  }

  function copyStudentZalo(rec: AttendanceRecord) {
    if (!activeSession) return;
    const unitObj = units.find((u) => u.id === activeSession.unitId);
    const url = `${appOrigin}/p/${rec.parentToken ?? ""}`;
    const text = buildZaloSummary({
      studentName: rec.studentName ?? "Học sinh",
      className: activeSession.className ?? "YLE",
      unitTitle: unitObj?.title ?? activeSession.unitTitle ?? "Buổi học YLE",
      attendanceStatus: rec.status,
      sessionStars: rec.sessionStars,
      quickTags: rec.quickTags,
      customNote: rec.customNote,
      parentPortalUrl: url,
    });
    navigator.clipboard?.writeText(text).catch(() => {});
    notify(`Đã copy báo cáo Zalo 4 dòng cho bé ${rec.studentName}`);
  }

  if (!activeSession) {
    return (
      <div className="bg-white border border-[#EAECF0] rounded-2xl p-8 text-center space-y-2">
        <p className="text-sm font-semibold text-[#101828]">Chưa có lớp học nào đang hoạt động.</p>
        <Link href="/classes" className="text-xs font-semibold text-[#4F46E5] underline">
          Tạo lớp học đầu tiên →
        </Link>
      </div>
    );
  }

  const levelUnits = units.filter((u) => u.yleLevel === activeSession.yleLevel);
  const presentCount = activeSession.attendance.filter(
    (a) => a.status === "present" || a.status === "makeup"
  ).length;

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Header + Class Selector Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold heading-tight text-[#101828]">
            Lịch dạy hôm nay & Điểm danh 1 chạm
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Luồng B1 → B4: Chọn Unit · Điểm danh ≤ 30s · Chấm tag ≤ 2p · Tự động tính học phí & mở bài về nhà.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {sessions.map((ses) => {
            const active = ses.id === activeSession.id;
            return (
              <button
                key={ses.id}
                type="button"
                onClick={() => {
                  setActiveSessionId(ses.id);
                  setExpandedStudentId(ses.attendance[0]?.studentId ?? "");
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "bg-[#4F46E5] text-white border-[#4F46E5]"
                    : "bg-white text-[#344054] border-[#EAECF0] hover:bg-[#F9FAFB]"
                }`}
              >
                {ses.className}
              </button>
            );
          })}
        </div>
      </div>

      {/* B1: Pre-class Unit Selector & Missed-Vocab Insight */}
      <div className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {activeSession.yleLevel && <YleLevelBadge level={activeSession.yleLevel} />}
            <span className="text-sm font-bold text-[#101828]">{activeSession.className}</span>
            <span className="text-xs text-[#667085]">Ngày {formatDateVi(activeSession.sessionDate)}</span>
            {activeSession.homeworkAssigned && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#ECFDF3] text-[#027A48]">
                Đã giao bài về nhà
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canShareParentLink && (
              <Link
                href={{
                  pathname: "/library/lessons",
                  query: { classId: activeSession.classId, plannedDate: activeSession.sessionDate },
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-2 text-xs font-semibold text-[#4338CA] hover:bg-[#E0E7FF]"
              >
                <NotebookPen className="size-4" aria-hidden="true" />
                Giáo án
              </Link>
            )}
            <label className="sr-only" htmlFor="unit-select">
              Chọn Unit dạy hôm nay
            </label>
            <select
              id="unit-select"
              value={activeSession.unitId ?? ""}
              onChange={(e) =>
                updateActiveSession((ses) => ({
                  ...ses,
                  unitId: e.target.value || null,
                }))
              }
              className="px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white text-xs font-semibold text-[#101828]"
            >
              {(levelUnits.length > 0 ? levelUnits : units).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.title}
                </option>
              ))}
            </select>

            {activeSession.unitId && (
              <Link
                href={`/library/${activeSession.unitId}/present`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#EEF2FF] text-[#4338CA] hover:bg-[#E0E7FF] transition"
              >
                <Presentation className="w-4 h-4" />
                Trình chiếu lớp học
              </Link>
            )}
          </div>
        </div>

        {activeSession.missedWords.length > 0 && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FFFAEB] border border-[#FEDF89] text-xs text-[#7A2E0E]">
            <AlertCircle className="w-4 h-4 text-[#F79009] shrink-0 mt-0.5" />
            <div className="vn-body">
              <strong className="font-semibold">Gợi ý ôn đầu giờ (B1):</strong> Từ kết quả bài tập về nhà tuần trước, cả lớp hay nhầm các từ:{" "}
              {activeSession.missedWords.map((w, idx) => (
                <span key={w}>
                  <strong className="font-semibold underline">{w}</strong>
                  {idx < activeSession.missedWords.length - 1 ? ", " : "."}
                </span>
              ))}{" "}
              Nên bật Flashcard ôn nhanh 3 phút trước khi dạy bài mới.
            </div>
          </div>
        )}
      </div>

      {/* B2 & B3: 1-Tap Attendance & Quick Tag List */}
      <div className="bg-white border border-[#EAECF0] rounded-xl overflow-hidden shadow-u-sm">
        <div className="px-4 py-3 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-[#4F46E5]" />
            <h2 className="text-sm font-semibold text-[#101828]">Danh sách điểm danh</h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#ECFDF3] text-[#027A48] tabular-nums">
              {presentCount}/{activeSession.attendance.length} Có mặt
            </span>
          </div>
          <button
            type="button"
            onClick={markAllPresent}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#12B76A]" />
            Tất cả có mặt
          </button>
        </div>

        <div className="divide-y divide-[#EAECF0]">
          {activeSession.attendance.map((rec, idx) => {
            const st = STATUS_META[rec.status] ?? STATUS_META.present;
            const tint = AVATAR_TINTS[idx % AVATAR_TINTS.length];
            const isOpen = expandedStudentId === rec.studentId;

            return (
              <div key={rec.studentId} className="px-4 py-3.5 transition hover:bg-[#F9FAFB]/60">
                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedStudentId(isOpen ? "" : rec.studentId)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                      style={{ backgroundColor: tint.bg, color: tint.fg }}
                    >
                      {getInitials(rec.studentName ?? "HS")}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#101828] truncate">
                        {rec.studentName}{" "}
                        <span className="text-xs font-normal text-[#667085]">({rec.englishName})</span>
                      </div>
                      <div className="text-xs text-[#667085] truncate mt-0.5">
                        {rec.quickTags.length > 0
                          ? rec.quickTags.join(" · ")
                          : "Chạm tên bé để chọn nhanh tag nhận xét (≤ 3 chạm)"}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="inline-flex items-center rounded-lg bg-[#FFF6D6] border border-[#FDE68A] overflow-hidden">
                      {rec.sessionStars > 0 && (
                        <button
                          type="button"
                          onClick={() => adjustStars(rec.studentId, -1)}
                          aria-label={`Trừ 1 sao của ${rec.studentName}`}
                          className="px-2 py-2 text-xs font-bold text-[#B58000] hover:bg-[#FEF08A] cursor-pointer"
                        >
                          −
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => adjustStars(rec.studentId, 1)}
                        title="Cộng 1 sao khích lệ buổi học"
                        aria-label={`Cộng 1 sao cho ${rec.studentName}`}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold tabular-nums text-[#B58000] hover:bg-[#FEF08A] cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-[#FFC800] text-[#E5A400]" />
                        +{rec.sessionStars}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => cycleStudentStatus(rec.studentId)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold min-w-[96px] cursor-pointer transition"
                      style={{
                        backgroundColor: st.bg,
                        color: st.text,
                        border: `1px solid ${st.border}`,
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.dot }} />
                      {st.label}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-3 pt-3 sm:pl-13 space-y-3 border-t border-dashed border-[#EAECF0]">
                    <div className="flex flex-wrap gap-1.5">
                      {quickTags.map((tag) => {
                        const active = rec.quickTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleQuickTag(rec.studentId, tag)}
                            className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition cursor-pointer ${
                              active
                                ? "bg-[#4F46E5] text-white border-[#4F46E5]"
                                : "bg-[#F9FAFB] text-[#344054] border-[#D0D5DD] hover:border-[#4F46E5]"
                            }`}
                          >
                            {active ? "✓ " : "+ "}
                            {tag}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Ghi chú ngắn tùy chọn gửi phụ huynh (không bắt buộc)..."
                        value={rec.customNote}
                        onChange={(e) => updateCustomNote(rec.studentId, e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#4F46E5]"
                      />
                      {canShareParentLink && rec.parentToken && (
                        <button
                          type="button"
                          onClick={() => copyStudentZalo(rec)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5 text-[#4F46E5]" />
                          Copy tin Zalo bé này
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="px-4 py-3.5 bg-[#F9FAFB] border-t border-[#EAECF0] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-[#667085]">
            <BookOpen className="w-4 h-4 text-[#4F46E5]" />
            <span>Lưu 1 lần tự động đồng bộ Điểm danh ↔ Quỹ bù ↔ Học phí ↔ Phiếu Phụ huynh.</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <Check className="w-4 h-4 text-[#12B76A]" />
              Chỉ lưu điểm danh
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] disabled:opacity-60 shadow-u-xs cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {saving ? "Đang đồng bộ..." : "Lưu & Giao bài Unit cho cả lớp"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
