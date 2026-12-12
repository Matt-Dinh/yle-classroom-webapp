import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getLessonPlan } from "@/lib/db/lesson-plan-repository";
import { requireLessonTeacher } from "../../_data";

export const dynamic = "force-dynamic";

export default async function AnswersPage({ params }: { params: Promise<{ id: string }> }) {
  await requireLessonTeacher();
  const { id } = await params;
  const lesson = getLessonPlan(id);
  if (!lesson) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href={`/library/lessons/${id}`} prefetch={false} className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-brand-hover hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> Về giáo án
      </Link>
      <article className="space-y-4 rounded-xl border border-line bg-surface p-5 shadow-paper sm:p-8">
        <header className="border-b border-line pb-4">
          <h1 className="text-2xl font-bold text-ink">Đáp án</h1>
          <p className="mt-1 break-words text-sm text-ink-soft">{lesson.title}</p>
        </header>
        {lesson.worksheet.questions.length ? (
          <ol className="list-decimal space-y-4 pl-6 marker:font-bold">
            {lesson.worksheet.questions.map((question) => (
              <li className="space-y-1 pl-1 text-sm text-ink-strong" key={question.id}>
                <p className="whitespace-pre-wrap break-words">{question.prompt}</p>
                <p className="whitespace-pre-wrap break-words font-semibold text-ink">
                  {question.type === "multiple_choice"
                    ? `${String.fromCharCode(65 + question.correctIndex)}. ${question.options[question.correctIndex]}`
                    : question.answer}
                </p>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm text-ink-soft">Giáo án này chưa có đáp án đã lưu.</p>}
      </article>
    </div>
  );
}
