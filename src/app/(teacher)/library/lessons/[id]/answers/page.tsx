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
      <Link href={`/library/lessons/${id}`} prefetch={false} className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> Về giáo án
      </Link>
      <article className="space-y-4 rounded-xl border border-[#EAECF0] bg-white p-5 shadow-u-xs sm:p-8">
        <header className="border-b border-[#EAECF0] pb-4">
          <h1 className="text-2xl font-bold text-[#101828]">Đáp án</h1>
          <p className="mt-1 break-words text-sm text-[#475467]">{lesson.title}</p>
        </header>
        {lesson.worksheet.questions.length ? (
          <ol className="list-decimal space-y-4 pl-6 marker:font-bold">
            {lesson.worksheet.questions.map((question) => (
              <li className="space-y-1 pl-1 text-sm text-[#344054]" key={question.id}>
                <p className="whitespace-pre-wrap break-words">{question.prompt}</p>
                <p className="whitespace-pre-wrap break-words font-semibold text-[#101828]">
                  {question.type === "multiple_choice"
                    ? `${String.fromCharCode(65 + question.correctIndex)}. ${question.options[question.correctIndex]}`
                    : question.answer}
                </p>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm text-[#475467]">Giáo án này chưa có đáp án đã lưu.</p>}
      </article>
    </div>
  );
}
