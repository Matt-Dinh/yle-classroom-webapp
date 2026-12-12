import Link from "next/link";
import { ArrowLeft, BookOpen, Plus, Search } from "lucide-react";
import { LessonFiltersForm } from "@/components/teacher/lesson-filters-form";
import { listLessonPlans } from "@/lib/db/lesson-plan-repository";
import { YLE_LEVEL_META } from "@/lib/shields";
import { formatDateVi } from "@/lib/utils";
import { listLessonClasses, parseLessonSearchParams, requireLessonTeacher } from "./_data";

export const dynamic = "force-dynamic";

export default async function LessonsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireLessonTeacher();
  const parsed = parseLessonSearchParams(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  const classes = listLessonClasses();
  const lessons = parsed.success ? listLessonPlans(filters) : [];
  const hasFilters = Object.values(filters).some(Boolean);
  const newLessonQuery = {
    program: filters.program,
    yleLevel: filters.yleLevel,
    grade: filters.grade,
    classId: filters.classId,
    plannedDate: filters.plannedDate,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <Link href="/library" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Kho Học liệu
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold heading-tight text-[#101828]">Giáo án</h1>
            <p className="mt-1 text-sm text-[#475467]">Soạn và tìm lại bài Cambridge YLE hoặc Global Success.</p>
          </div>
          <Link
            href={{ pathname: "/library/lessons/new", query: newLessonQuery }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
          >
            <Plus className="size-4" aria-hidden="true" /> Tạo giáo án
          </Link>
        </div>
      </header>

      <LessonFiltersForm key={JSON.stringify(filters)} filters={filters} classes={classes} />
      {!parsed.success && (
        <p role="alert" className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-3 text-sm text-[#B42318]">
          Bộ lọc không hợp lệ. Hãy chọn lại và tìm giáo án.
        </p>
      )}

      {lessons.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2" aria-label="Giáo án đã lưu">
          {lessons.map((lesson) => (
            <li key={lesson.id} className="min-w-0">
              <Link
                href={`/library/lessons/${lesson.id}`}
                className="block h-full rounded-xl border border-[#EAECF0] bg-white p-4 shadow-u-xs hover:border-[#A5B4FC] hover:bg-[#F9FAFF]"
              >
                <span className="inline-flex rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-0.5 text-xs font-semibold text-[#4338CA]">
                  {lesson.program === "cambridge_yle" && lesson.yleLevel
                    ? `Cambridge · ${YLE_LEVEL_META[lesson.yleLevel].short}`
                    : `Global Success · Khối ${lesson.grade}`}
                </span>
                <h2 className="mt-2 break-words text-base font-bold text-[#101828]">{lesson.title}</h2>
                <p className="mt-0.5 break-words text-sm text-[#475467]">{lesson.topic}</p>
                <p className="mt-3 break-words text-xs text-[#667085]">
                  {[lesson.className, lesson.plannedDate ? formatDateVi(lesson.plannedDate) : null].filter(Boolean).join(" · ") || "Bài mẫu"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : parsed.success && (
        <div className="rounded-xl border border-dashed border-[#D0D5DD] bg-white px-4 py-12 text-center">
          {hasFilters ? <Search className="mx-auto size-6 text-[#667085]" aria-hidden="true" /> : <BookOpen className="mx-auto size-6 text-[#667085]" aria-hidden="true" />}
          <h2 className="mt-3 text-base font-bold text-[#101828]">{hasFilters ? "Không tìm thấy giáo án phù hợp" : "Chưa có giáo án"}</h2>
          <p className="mt-1 text-sm text-[#475467]">
            {hasFilters ? "Thử đổi từ khóa hoặc bỏ bớt bộ lọc." : "Tạo bài mới và nhập hoặc dán dàn ý để bắt đầu."}
          </p>
        </div>
      )}
    </div>
  );
}
