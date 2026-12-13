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
import { Button } from "@/components/ui/sunny";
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
  present: { label: "Có mặt", dot: "var(--color-good)", bg: "var(--color-good-soft)", text: "var(--color-good-ink)", border: "var(--color-good-line)" },
  excused: { label: "Nghỉ phép", dot: "var(--color-notice)", bg: "var(--color-notice-soft)", text: "var(--color-notice-ink)", border: "var(--color-notice-line)" },
  unexcused: { label: "Nghỉ KP", dot: "var(--color-danger)", bg: "var(--color-danger-soft)", text: "var(--color-danger-ink)", border: "var(--color-danger-line)" },
  makeup: { label: "Học bù", dot: "var(--color-info)", bg: "var(--color-info-soft)", text: "var(--color-info-ink)", border: "var(--color-info-line)" },
  paused: { label: "Bảo lưu", dot: "var(--color-ink-muted)", bg: "var(--color-canvas-muted)", text: "var(--color-ink-strong)", border: "var(--color-line-strong)" },
};

const AVATAR_TINTS = [
  { bg: "var(--color-brand-soft)", fg: "var(--color-brand)" },
  { bg: "var(--color-good-soft)", fg: "var(--color-good)" },
  { bg: "var(--color-audio-soft)", fg: "var(--color-audio)" },
  { bg: "var(--color-reward-soft)", fg: "var(--color-reward-ink)" },
];

export function TodayAttendanceClient({
  initialSessions,
  units,
  quickTags,
  appOrigin,
  canShareParentLink = true,
  selectedSessionId,
}: {
  initialSessions: EnrichedSession[];
  units: YleUnit[];
  quickTags: string[];
  appOrigin: string;
  canShareParentLink?: boolean;
  selectedSessionId?: string;
}) {
  const missingRequestedSession = !!selectedSessionId && !initialSessions.some((s) => s.id === selectedSessionId);
  const initialSelected = initialSessions.find((s) => s.id === selectedSessionId) ?? initialSessions[0];
  const [sessions, setSessions] = useState<EnrichedSession[]>(initialSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(initialSelected?.id ?? "");
  const [expandedStudentId, setExpandedStudentId] = useState<string>(
    initialSelected?.attendance[0]?.studentId ?? ""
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
          version: activeSession.version,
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
      updateActiveSession((ses) => ({ ...ses, version: data.version, homeworkAssigned: assignHomework || ses.homeworkAssigned }));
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

  if (missingRequestedSession) {
    return <div className="bg-surface border border-line rounded-panel p-8 text-center space-y-3"><p role="alert">Ca được chọn đã thay đổi hoặc không thuộc hôm nay.</p><Link href="/today" className="text-brand underline">Chọn một ca khác</Link></div>;
  }

  if (!activeSession) {
    return (
      <div className="bg-surface border border-line rounded-2xl p-8 text-center space-y-2">
        <p className="text-sm font-semibold text-ink">Hôm nay chưa có ca học.</p>
        <Link href="/schedule" className="text-brand underline">Xem lịch học</Link>
        <Link href="/classes" className="text-xs font-semibold text-brand underline">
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
        <div role="status" className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-ink text-chalk text-xs font-medium shadow-lift">
          {toast}
        </div>
      )}

      {/* Header + Class Selector Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold heading-display text-ink">
            Lịch dạy hôm nay & Điểm danh 1 chạm
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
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
                    ? "bg-leaf text-ink border-brand"
                    : "bg-surface text-ink-strong border-line hover:bg-page"
                }`}
              >
                {ses.className} {ses.startMinute != null ? `${String(Math.floor(ses.startMinute / 60)).padStart(2, "0")}:${String(ses.startMinute % 60).padStart(2, "0")}` : "· Chưa có giờ"}
              </button>
            );
          })}
        </div>
      </div>

      {/* B1: Pre-class Unit Selector & Missed-Vocab Insight */}
      <div className="bg-surface border border-line rounded-xl p-4 shadow-paper space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {activeSession.yleLevel && <YleLevelBadge level={activeSession.yleLevel} />}
            <span className="text-sm font-bold text-ink">{activeSession.className}</span>
            <span className="text-xs text-ink-muted">Ngày {formatDateVi(activeSession.sessionDate)}</span>
            {activeSession.homeworkAssigned && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-good-soft text-good-ink">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand-line bg-brand-soft px-3 py-2 text-xs font-semibold text-brand-hover hover:bg-brand-line"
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
              className="px-3 py-2 rounded-lg border border-line-strong bg-surface text-xs font-semibold text-ink"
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-brand-soft text-brand-hover hover:bg-brand-line transition"
              >
                <Presentation className="w-4 h-4" />
                Trình chiếu lớp học
              </Link>
            )}
          </div>
        </div>

        {activeSession.missedWords.length > 0 && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-notice-soft border border-notice-line text-xs text-notice-ink">
            <AlertCircle className="w-4 h-4 text-notice shrink-0 mt-0.5" />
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
      <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-lift">
        <div className="px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-brand" />
            <h2 className="text-sm font-semibold text-ink">Danh sách điểm danh</h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-good-soft text-good-ink tabular-nums">
              {presentCount}/{activeSession.attendance.length} Có mặt
            </span>
          </div>
          <button
            type="button"
            onClick={markAllPresent}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-line-strong text-ink-strong hover:bg-page cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 text-good" />
            Tất cả có mặt
          </button>
        </div>

        <div className="divide-y divide-line">
          {activeSession.attendance.map((rec, idx) => {
            const st = STATUS_META[rec.status] ?? STATUS_META.present;
            const tint = AVATAR_TINTS[idx % AVATAR_TINTS.length];
            const isOpen = expandedStudentId === rec.studentId;

            return (
              <div key={rec.studentId} className="px-4 py-3.5 transition hover:bg-page/60">
                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap">
                  <button
                    type="button"
                    onClick={() => setExpandedStudentId(isOpen ? "" : rec.studentId)}
                    aria-expanded={isOpen}
                    className="flex basis-full items-center gap-3 text-left min-w-0 cursor-pointer sm:flex-1"
                  >
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                      style={{ backgroundColor: tint.bg, color: tint.fg }}
                    >
                      {getInitials(rec.studentName ?? "HS")}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink wrap-break-word">
                        {rec.studentName}{" "}
                        <span className="text-xs font-normal text-ink-muted">({rec.englishName})</span>
                      </div>
                      <div className="text-xs text-ink-muted truncate mt-0.5">
                        {rec.quickTags.length > 0
                          ? rec.quickTags.join(" · ")
                          : "Chạm tên bé để chọn nhanh tag nhận xét (≤ 3 chạm)"}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 max-sm:ml-auto">
                    <div className="inline-flex items-center rounded-lg bg-reward-soft border border-reward-line overflow-hidden">
                      {rec.sessionStars > 0 && (
                        <button
                          type="button"
                          onClick={() => adjustStars(rec.studentId, -1)}
                          aria-label={`Trừ 1 sao của ${rec.studentName}`}
                          className="px-2 py-2 text-xs font-bold text-reward-ink hover:bg-reward-soft cursor-pointer"
                        >
                          −
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => adjustStars(rec.studentId, 1)}
                        title="Cộng 1 sao khích lệ buổi học"
                        aria-label={`Cộng 1 sao cho ${rec.studentName}`}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold tabular-nums text-reward-ink hover:bg-reward-soft cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-reward text-reward-deep" />
                        +{rec.sessionStars}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => cycleStudentStatus(rec.studentId)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold min-w-[96px] cursor-pointer transition-colors"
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
                  <div className="mt-3 pt-3 sm:pl-13 space-y-3 border-t border-dashed border-line">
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
                                ? "bg-leaf text-ink border-brand"
                                : "bg-page text-ink-strong border-line-strong hover:border-brand"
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
                        className="flex-1 px-3 py-2 rounded-lg border border-line-strong text-xs bg-surface focus:outline-none focus:border-brand"
                      />
                      {canShareParentLink && rec.parentToken && (
                        <button
                          type="button"
                          onClick={() => copyStudentZalo(rec)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-surface border border-line-strong text-ink-strong hover:bg-page cursor-pointer shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5 text-brand" />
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
        <div className="px-4 py-3.5 bg-page border-t border-line flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <BookOpen className="w-4 h-4 text-brand" />
            <span>Lưu 1 lần tự động đồng bộ Điểm danh ↔ Quỹ bù ↔ Học phí ↔ Phiếu Phụ huynh.</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              tone="secondary"
              disabled={saving}
              onClick={() => handleSave(false)}
            >
              <Check className="w-4 h-4 text-good" />
              Chỉ lưu điểm danh
            </Button>
            <Button
              disabled={saving}
              onClick={() => handleSave(true)}
            >
              <Send className="w-4 h-4" />
              {saving ? "Đang đồng bộ…" : "Lưu và giao bài cho cả lớp"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
