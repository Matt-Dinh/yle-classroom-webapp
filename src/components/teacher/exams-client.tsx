"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Plus, Printer, Mic, Star, X } from "lucide-react";
import type { MockExamResult, SpeakingSubmission, StudentRecord } from "@/lib/db/types";
import { percentToShields, type YleLevel } from "@/lib/shields";
import { ShieldMeter15, YleLevelBadge } from "@/components/ui/badges";
import { formatDateVi } from "@/lib/utils";

export function ExamsClient({
  initialExams,
  initialSpeaking,
  students,
}: {
  initialExams: MockExamResult[];
  initialSpeaking: SpeakingSubmission[];
  students: StudentRecord[];
}) {
  const router = useRouter();
  const [exams, setExams] = useState(initialExams);
  const [speaking, setSpeaking] = useState(initialSpeaking);
  const [showCreate, setShowCreate] = useState(false);
  const [printExam, setPrintExam] = useState<MockExamResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create exam form
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [examTitle, setExamTitle] = useState("Thi thử Cambridge YLE Cuối kỳ");
  const [listeningScore, setListeningScore] = useState(85);
  const [rwScore, setRwScore] = useState(80);
  const [speakingShields, setSpeakingShields] = useState(4);
  const [teacherSummary, setTeacherSummary] = useState("");

  // Speaking grading state
  const [gradingNote, setGradingNote] = useState<Record<string, string>>({});

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3000);
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId,
        yleLevel: (stu?.yleLevel ?? "starters") as YleLevel,
        examTitle,
        listeningScore,
        rwScore,
        speakingShields,
        teacherSummary,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Không thể lưu kết quả thi thử");
      return;
    }
    setExams((prev) => [data.exam, ...prev]);
    setShowCreate(false);
    setTeacherSummary("");
    notify(`Đã xuất Phiếu năng lực ${data.exam.totalShields}/15 Khiên cho ${data.exam.studentName}`);
    router.refresh();
  }

  async function handleGradeSpeaking(submissionId: string, stars: number) {
    const feedback = gradingNote[submissionId] || "Phát âm rõ ràng, tiếp tục phát huy nhé!";
    const res = await fetch("/api/speaking", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submissionId, stars, feedback }),
    });
    if (res.ok) {
      setSpeaking((prev) =>
        prev.map((sp) => (sp.id === submissionId ? { ...sp, teacherStars: stars, teacherFeedback: feedback } : sp))
      );
      notify(`Đã chấm ${stars} sao bài ghi âm Speaking!`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="no-print fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold heading-tight text-[#101828]">
            Thi thử Cambridge YLE (15 Khiên) & Chấm Speaking
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Tự động quy đổi điểm % Listening & Reading/Writing sang thang 1–5 Khiên và xuất Phiếu Năng lực in PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] shadow-u-xs cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Nhập kết quả thi thử mới
        </button>
      </div>

      {/* Printable Certificate View if active */}
      {printExam && (
        <div className="bg-white border-2 border-[#4F46E5] rounded-2xl p-6 space-y-5 shadow-u-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
                Phiếu Năng lực Cambridge English Qualifications (YLE)
              </div>
              <h2 className="text-2xl font-bold heading-tight mt-1 text-[#101828]">
                {printExam.studentName}
              </h2>
              <div className="flex items-center gap-2 mt-1.5">
                <YleLevelBadge level={printExam.yleLevel} />
                <span className="text-xs text-[#667085]">
                  {printExam.examTitle} · Ngày {formatDateVi(printExam.examDate)}
                </span>
              </div>
            </div>
            <div className="no-print flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                In / Lưu PDF
              </button>
              <button
                type="button"
                onClick={() => setPrintExam(null)}
                className="p-2 rounded-lg border border-[#D0D5DD] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <ShieldMeter15
            listening={printExam.listeningShields}
            readingWriting={printExam.rwShields}
            speaking={printExam.speakingShields}
            level={printExam.yleLevel}
          />

          {printExam.teacherSummary && (
            <div className="p-3.5 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] text-xs text-[#344054] vn-body">
              <strong>Nhận xét chuyên môn của giáo viên:</strong> {printExam.teacherSummary}
            </div>
          )}
        </div>
      )}

      {/* Mock Exam Results Grid */}
      <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4">
        {exams.map((ex) => (
          <div key={ex.id} className="bg-white border border-[#EAECF0] rounded-xl p-5 shadow-u-xs space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#101828]">{ex.studentName}</span>
                  <YleLevelBadge level={ex.yleLevel} />
                </div>
                <div className="text-xs text-[#667085] mt-0.5">
                  {ex.examTitle} · {formatDateVi(ex.examDate)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrintExam(ex)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#D0D5DD] text-[#344054] hover:border-[#4F46E5] cursor-pointer shrink-0"
              >
                <Award className="w-3.5 h-3.5 text-[#4F46E5]" />
                Xuất phiếu
              </button>
            </div>

            <ShieldMeter15
              listening={ex.listeningShields}
              readingWriting={ex.rwShields}
              speaking={ex.speakingShields}
              level={ex.yleLevel}
            />
          </div>
        ))}
      </div>

      {/* Speaking Submissions Queue (TC3 / F3.6) */}
      <div className="no-print bg-white border border-[#EAECF0] rounded-xl p-5 shadow-u-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-[#4F46E5]" />
            <h2 className="text-sm font-bold text-[#101828]">Bài ghi âm Speaking học sinh nộp (Chấm 1 chạm)</h2>
          </div>
          <span className="text-xs text-[#667085]">Tự động dọn file âm thanh cũ sau 60 ngày</span>
        </div>

        <div className="divide-y divide-[#EAECF0]">
          {speaking.map((sp) => (
            <div key={sp.id} className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#101828]">
                  {sp.studentName} · <span className="text-[#4F46E5]">{sp.unitTitle}</span> ({sp.durationSeconds}s)
                </div>
                <div className="text-xs text-[#475467]">{sp.promptText}</div>
                {sp.audioDataUrl && (
                  <audio controls src={sp.audioDataUrl} className="h-8 mt-1.5" />
                )}
                {sp.teacherFeedback && (
                  <div className="text-xs text-[#027A48] font-medium">
                    Nhận xét cô: {sp.teacherFeedback} ({sp.teacherStars} sao)
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <input
                  type="text"
                  placeholder="Nhận xét phát âm nhanh..."
                  value={gradingNote[sp.id] ?? sp.teacherFeedback}
                  onChange={(e) => setGradingNote((prev) => ({ ...prev, [sp.id]: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] text-xs"
                />
                <div className="flex items-center gap-1">
                  {[3, 4, 5].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleGradeSpeaking(sp.id, st)}
                      className={`inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        sp.teacherStars === st
                          ? "bg-[#FFC800] border-[#E5A400] text-[#3C3C3C]"
                          : "bg-white border-[#D0D5DD] text-[#344054]"
                      }`}
                    >
                      <Star className="w-3 h-3 fill-[#FFC800] text-[#E5A400]" />
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: Create Mock Exam */}
      {showCreate && (
        <div className="no-print fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Chấm điểm Thi thử Cambridge YLE</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1 text-[#667085] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateExam} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Học sinh</label>
                <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName} ({s.yleLevel.toUpperCase()})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Tên đợt thi thử</label>
                <input required value={examTitle} onChange={(e) => setExamTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Listening (% đúng) → {percentToShields(listeningScore)} khiên</label>
                  <input type="number" min={0} max={100} value={listeningScore} onChange={(e) => setListeningScore(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Reading & Writing (%) → {percentToShields(rwScore)} khiên</label>
                  <input type="number" min={0} max={100} value={rwScore} onChange={(e) => setRwScore(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Speaking (GV chấm rubric 1–5 khiên): {speakingShields}/5</label>
                <input type="range" min={1} max={5} value={speakingShields} onChange={(e) => setSpeakingShields(Number(e.target.value))} className="w-full accent-[#4F46E5]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Nhận xét & Lộ trình ôn bổ trợ</label>
                <textarea rows={2} value={teacherSummary} onChange={(e) => setTeacherSummary(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] font-semibold cursor-pointer">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer">Lưu & Quy đổi 15 Khiên</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
