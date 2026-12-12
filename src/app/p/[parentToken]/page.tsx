import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, Gamepad2, Calendar, CheckCircle2 } from "lucide-react";
import { getParentPortalData } from "@/lib/db/repository";
import { buildTransferNote, renderVietQrDataUrl } from "@/lib/vietqr";
import {
  AttendanceStatusBadge,
  PronounceButtons,
  ShieldMeter15,
  YleLevelBadge,
} from "@/components/ui/badges";
import { ParentTuitionCard } from "@/components/parent/parent-tuition-card";
import { formatDateVi, getInitials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ParentPortalPage({
  params,
}: {
  params: Promise<{ parentToken: string }>;
}) {
  const { parentToken } = await params;
  const data = getParentPortalData(parentToken, true);
  if (!data) notFound();

  const { student, recentAttendance, practiceLogs, exams, invoices, settings, latestUnit } = data;
  const latestSession = recentAttendance[0];
  const latestExam = exams[0];
  const activeInvoice = invoices.find((i) => i.status !== "paid") ?? invoices[0];

  let qrDataUrl = "";
  let transferNote = "";
  if (activeInvoice) {
    transferNote = buildTransferNote(student.fullName, activeInvoice.className, activeInvoice.billingPeriod);
    qrDataUrl = await renderVietQrDataUrl({
      bankBin: settings.bankBin,
      accountNo: settings.accountNo,
      amount: activeInvoice.finalAmount,
      description: transferNote,
    });
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#101828] py-5 px-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Top Trust Header */}
        <div className="flex items-center justify-between text-xs text-[#667085] px-1">
          <span className="font-semibold text-[#344054]">{settings.schoolName}</span>
          <span className="inline-flex items-center gap-1 font-medium text-[#027A48]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
            Xem nhanh không cần mật khẩu
          </span>
        </div>

        {/* 1. Student Identity Card */}
        <header className="bg-white border border-[#EAECF0] rounded-2xl p-4 sm:p-5 shadow-u-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <YleLevelBadge level={student.yleLevel} />
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF6D6] text-[#B58000] text-xs font-bold tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#FFC800] text-[#E5A400]" />
              {student.totalStars} sao
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF] flex items-center justify-center font-bold text-sm shrink-0">
              {getInitials(student.fullName)}
            </div>
            <div>
              <h1 className="text-lg font-bold heading-tight text-[#101828]">{student.fullName}</h1>
              <p className="text-xs text-[#667085]">
                Lớp {student.className ?? "YLE"} · {settings.teacherDisplayName}
              </p>
            </div>
          </div>
        </header>

        {/* 2. Today's Session & Vocab Audio to Listen Together */}
        {latestSession && (
          <section className="bg-white border border-[#EAECF0] rounded-2xl p-4 sm:p-5 shadow-u-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                Buổi học gần nhất ({formatDateVi(latestSession.sessionDate)})
              </h2>
              <AttendanceStatusBadge status={latestSession.status} />
            </div>

            <div className="text-sm font-bold text-[#101828]">{latestSession.unitTitle}</div>

            {latestSession.quickTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {latestSession.quickTags.map((tag) => (
                  <span key={tag} className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-[#EEF2FF] text-[#4338CA]">
                    {tag}
                  </span>
                ))}
                {latestSession.sessionStars > 0 && (
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-[#FFF6D6] text-[#B58000]">
                    +{latestSession.sessionStars} sao lớp học
                  </span>
                )}
              </div>
            )}

            {latestSession.customNote && (
              <p className="text-xs text-[#475467] vn-body p-3 rounded-xl bg-[#F9FAFB] border border-[#EAECF0]">
                <strong className="text-[#101828]">Nhận xét cô giáo:</strong> {latestSession.customNote}
              </p>
            )}

            {/* Listen along with your child */}
            {latestUnit && latestUnit.vocab.length > 0 && (
              <div className="pt-2 border-t border-[#EAECF0] space-y-2">
                <div className="text-xs font-semibold text-[#344054]">
                  Từ vựng Unit này (ba mẹ bấm nghe phát âm chuẩn cùng con):
                </div>
                <div className="space-y-1.5">
                  {latestUnit.vocab.slice(0, 4).map((v) => (
                    <div key={v.id} className="flex items-center justify-between gap-2 text-xs py-1">
                      <div>
                        <span className="font-bold text-[#101828]">{v.word}</span>{" "}
                        <span className="text-[#667085]">— {v.meaningVi}</span>
                      </div>
                      <PronounceButtons text={v.word} compact />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 3. Homework Status & Quick Launch for Kid */}
        <section className="bg-white border border-[#EAECF0] rounded-2xl p-4 sm:p-5 shadow-u-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
              Bài luyện ở nhà (5–10 phút)
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#027A48]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {practiceLogs.length} bài đã làm
            </span>
          </div>
          {student.classSlug && (
            <Link
              href={`/play/${student.classSlug}`}
              className="font-kid duo-btn duo-btn-green w-full py-3 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
            >
              <Gamepad2 className="w-5 h-5" />
              MỞ BÀI ÔN CHO CON LÀM NGAY
            </Link>
          )}
        </section>

        {/* 4. Cambridge YLE 15-Shield Progress */}
        {latestExam && (
          <section className="bg-white border border-[#EAECF0] rounded-2xl p-4 sm:p-5 shadow-u-xs space-y-2">
            <div className="text-xs text-[#667085]">
              {latestExam.examTitle} · {formatDateVi(latestExam.examDate)}
            </div>
            <ShieldMeter15
              listening={latestExam.listeningShields}
              readingWriting={latestExam.rwShields}
              speaking={latestExam.speakingShields}
              level={latestExam.yleLevel}
            />
          </section>
        )}

        {/* 5. Attendance & Makeup Summary */}
        <section className="bg-white border border-[#EAECF0] rounded-2xl p-4 sm:p-5 shadow-u-xs flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-[#475467]">
            <Calendar className="w-4 h-4 text-[#4F46E5]" />
            <span>Quỹ buổi nghỉ có phép chờ học bù:</span>
          </div>
          <strong className="text-sm font-bold tabular-nums text-[#101828]">
            {student.makeupCredits} buổi
          </strong>
        </section>

        {/* 6. Tuition & VietQR Slip */}
        {activeInvoice && (
          <ParentTuitionCard
            invoice={activeInvoice}
            parentToken={parentToken}
            bankName={settings.bankName}
            accountNo={settings.accountNo}
            accountName={settings.accountName}
            transferNote={transferNote}
            qrDataUrl={qrDataUrl}
          />
        )}
      </div>
    </div>
  );
}
