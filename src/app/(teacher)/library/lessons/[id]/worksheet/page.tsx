import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { WorksheetPrintButton } from "@/components/teacher/worksheet-print-button";
import styles from "@/components/teacher/worksheet-print.module.css";
import { getLessonPlan } from "@/lib/db/lesson-plan-repository";
import { requireLessonTeacher } from "../../_data";

export const dynamic = "force-dynamic";

export default async function WorksheetPage({ params }: { params: Promise<{ id: string }> }) {
  await requireLessonTeacher();
  const { id } = await params;
  const lesson = getLessonPlan(id);
  if (!lesson) notFound();

  const questions = lesson.worksheet.questions.map((question) => ({
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    options: question.type === "multiple_choice" ? question.options : undefined,
  }));

  return (
    <div className="mx-auto max-w-3xl print:max-w-none">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/library/lessons/${id}`} prefetch={false} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-hover hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Về giáo án
        </Link>
        {questions.length > 0 && <WorksheetPrintButton />}
      </div>
      <article className={`${styles.sheet} rounded-xl border border-line bg-surface p-5 shadow-paper sm:p-8`}>
        <header className={`${styles.heading} mb-5 space-y-3 border-b border-line-strong pb-4`}>
          <p className="text-sm font-semibold">Phiếu bài tập</p>
          <h1 className="text-2xl font-bold">{lesson.title}</h1>
          {questions.length > 0 && <p className="text-sm">Họ và tên ________________________ Lớp __________ Ngày __________</p>}
          {lesson.worksheet.instructions.trim() && <p className={styles.paperText}>{lesson.worksheet.instructions}</p>}
        </header>
        {questions.length ? (
          <ol className="list-decimal space-y-4 pl-6 marker:font-bold">
            {questions.map((question) => (
              <li key={question.id} className={`${styles.question} pl-1`}>
                <p className={styles.paperText}>
                  {question.type === "fill_blank" ? question.prompt.replace(/_{3,}/g, "____________") : question.prompt}
                </p>
                {question.options && (
                  <ol className={`${styles.choices} mt-1 space-y-1 pl-6`}>
                    {question.options.map((option, index) => <li key={index} className={styles.paperText}>{option}</li>)}
                  </ol>
                )}
                {question.type === "short_answer" && <><div className={styles.answerLine} /><div className={styles.answerLine} /></>}
              </li>
            ))}
          </ol>
        ) : <p>Giáo án này chưa có câu hỏi đã lưu.</p>}
      </article>
    </div>
  );
}
