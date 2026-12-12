import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star, ExternalLink } from "lucide-react";
import { getStaffSession } from "@/lib/auth";
import { getStudentProfileDetail } from "@/lib/db/repository";
import { StudentAvatar } from "@/components/illustrations";
import { AttendanceStatusBadge, ShieldMeter15, YleLevelBadge } from "@/components/ui/badges";
import { StudentProfileActions } from "@/components/teacher/student-profile-actions";
import { formatDateVi } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getStaffSession();
  const isTeacher = session?.role === "teacher";
  const detail = getStudentProfileDetail(id, { redactParentToken: !isTeacher });
  if (!detail) notFound();

  const { student, recentAttendance, missedWords, exams, practiceLogs } = detail;
  const latestExam = exams[0];
  const appOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/classes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467] hover:text-[#101828]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Danh sách lớp & học sinh
        </Link>
        {isTeacher && student.parentToken && (
          <Link
            href={`/p/${student.parentToken}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] hover:underline"
          >
            Xem góc nhìn Phụ huynh
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <StudentAvatar avatarId={student.avatarId} className="w-14 h-14" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold heading-tight text-[#101828]">{student.fullName}</h1>
                <YleLevelBadge level={student.yleLevel} />
              </div>
              <p className="text-xs text-[#667085] mt-1">
                Tên tiếng Anh: <strong>{student.englishName}</strong> · Lớp {student.grade} · {student.className ?? "Chưa xếp lớp"} · Phụ huynh: {student.parentName} ({student.parentPhone})
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF6D6] text-[#B58000] text-sm font-bold tabular-nums self-start">
            <Star className="w-4 h-4 fill-[#FFC800] text-[#E5A400]" />
            {student.totalStars} sao tích lũy
          </div>
        </div>

        {student.personalityNote && (
          <div className="p-3 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] text-xs text-[#475467] vn-body">
            <strong className="text-[#101828]">Đặc điểm học tập:</strong> {student.personalityNote}
          </div>
        )}

        {isTeacher && (
          <StudentProfileActions
            studentId={student.id}
            initialToken={student.parentToken}
            initialMakeup={student.makeupCredits}
            appOrigin={appOrigin}
            isTeacher={isTeacher}
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-xs space-y-3">
          <h2 className="text-sm font-bold text-[#101828]">Nhật ký điểm danh & nhận xét gần đây</h2>
          {recentAttendance.length === 0 ? (
            <p className="text-xs text-[#667085]">Chưa có lịch sử buổi học.</p>
          ) : (
            <div className="divide-y divide-[#EAECF0]">
              {recentAttendance.map((att) => (
                <div key={att.id} className="py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#101828]">
                      {formatDateVi(att.sessionDate)} · {att.unitTitle}
                    </span>
                    <AttendanceStatusBadge status={att.status} />
                  </div>
                  {att.quickTags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {att.quickTags.map((t) => (
                        <span key={t} className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#EEF2FF] text-[#4338CA]">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  {att.customNote && <p className="text-xs text-[#475467] vn-body">{att.customNote}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-xs">
            {latestExam ? (
              <div className="space-y-3">
                <div className="text-xs text-[#667085]">
                  Đợt gần nhất: <strong className="text-[#101828]">{latestExam.examTitle}</strong> ({formatDateVi(latestExam.examDate)})
                </div>
                <ShieldMeter15
                  listening={latestExam.listeningShields}
                  readingWriting={latestExam.rwShields}
                  speaking={latestExam.speakingShields}
                  level={latestExam.yleLevel}
                />
              </div>
            ) : (
              <p className="text-xs text-[#667085]">Bé chưa có kết quả thi thử Cambridge YLE.</p>
            )}
          </div>

          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-xs space-y-3">
            <h2 className="text-sm font-bold text-[#101828]">Từ vựng bé hay sai cần ôn lại</h2>
            {missedWords.length === 0 ? (
              <p className="text-xs text-[#027A48]">Tuyệt vời! Chưa ghi nhận từ nào bé làm sai gần đây.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {missedWords.map((w) => (
                  <span key={w} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
                    {w}
                  </span>
                ))}
              </div>
            )}
            <div className="pt-2 border-t border-[#EAECF0] text-xs text-[#667085]">
              Đã hoàn thành <strong className="text-[#101828]">{practiceLogs.length}</strong> phiên luyện tập ở nhà.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
