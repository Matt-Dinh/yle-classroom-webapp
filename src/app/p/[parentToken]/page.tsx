import React from "react";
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
import { BrandMark } from "@/components/ui/brand-mark";
import { ButtonLink } from "@/components/ui/sunny";
import { APP_NAME } from "@/lib/brand";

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
    <main className="min-h-dvh bg-page text-ink py-5 px-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Top Trust Header */}
        <div className="flex items-center justify-between gap-3 text-xs text-ink-muted px-1">
          <span className="flex items-center gap-2 font-display text-lg font-bold text-ink"><BrandMark size={36} />{APP_NAME}</span>
          <span className="inline-flex items-center gap-1 font-medium text-good-ink">
            <span className="w-1.5 h-1.5 rounded-full bg-good" />
            Xem nhanh không cần mật khẩu
          </span>
        </div>

        {/* 1. Student Identity Card */}
        <header className="rounded-panel rounded-bl-lg bg-night p-4 text-chalk sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <YleLevelBadge level={student.yleLevel} />
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-reward-soft text-reward-ink text-xs font-bold tabular-nums">
              <Star className="w-3.5 h-3.5 fill-reward text-reward-deep" />
              {student.totalStars} sao
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-brand-soft text-brand border border-brand-line flex items-center justify-center font-bold text-sm shrink-0">
              {getInitials(student.fullName)}
            </div>
            <div>
              <h1 className="text-2xl font-bold heading-display">{student.fullName}</h1>
              <p className="text-sm text-brand-soft">
                Lớp {student.className ?? "YLE"} · {settings.teacherDisplayName}
              </p>
            </div>
          </div>
        </header>

        {/* 2. Today's Session & Vocab Audio to Listen Together */}
        {latestSession && (
          <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-paper space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Buổi học gần nhất ({formatDateVi(latestSession.sessionDate)})
              </h2>
              <AttendanceStatusBadge status={latestSession.status} />
            </div>

            <div className="text-sm font-bold text-ink">{latestSession.unitTitle}</div>

            {latestSession.quickTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {latestSession.quickTags.map((tag) => (
                  <span key={tag} className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-brand-soft text-brand-hover">
                    {tag}
                  </span>
                ))}
                {latestSession.sessionStars > 0 && (
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-reward-soft text-reward-ink">
                    +{latestSession.sessionStars} sao lớp học
                  </span>
                )}
              </div>
            )}

            {latestSession.customNote && (
              <p className="text-xs text-ink-soft vn-body p-3 rounded-xl bg-page border border-line">
                <strong className="text-ink">Nhận xét cô giáo:</strong> {latestSession.customNote}
              </p>
            )}

            {/* Listen along with your child */}
            {latestUnit && latestUnit.vocab.length > 0 && (
              <div className="pt-2 border-t border-line space-y-2">
                <div className="text-xs font-semibold text-ink-strong">
                  Từ vựng Unit này (ba mẹ bấm nghe phát âm chuẩn cùng con):
                </div>
                <div className="space-y-1.5">
                  {latestUnit.vocab.slice(0, 4).map((v) => (
                    <div key={v.id} className="flex items-center justify-between gap-2 text-xs py-1">
                      <div>
                        <span className="font-bold text-ink">{v.word}</span>{" "}
                        <span className="text-ink-muted">— {v.meaningVi}</span>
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
        <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-paper space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Bài luyện ở nhà (5–10 phút)
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-good-ink">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {practiceLogs.length} bài đã làm
            </span>
          </div>
          {student.classSlug && (
            <ButtonLink
              href={`/play/${student.classSlug}`}
              className="w-full"
            >
              <Gamepad2 className="w-5 h-5" />
              Mở bài ôn cho con
            </ButtonLink>
          )}
        </section>

        {/* 4. Cambridge YLE 15-Shield Progress */}
        {latestExam && (
          <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-paper space-y-2">
            <div className="text-xs text-ink-muted">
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
        <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-paper flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-ink-soft">
            <Calendar className="w-4 h-4 text-brand" />
            <span>Quỹ buổi nghỉ có phép chờ học bù:</span>
          </div>
          <strong className="text-sm font-bold tabular-nums text-ink">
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
    </main>
  );
}
