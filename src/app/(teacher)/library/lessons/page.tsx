import Link from "next/link";
import { ArrowLeft, BookOpen, Plus, Search } from "lucide-react";
import { LessonFiltersForm } from "@/components/teacher/lesson-filters-form";
import { LessonUpload } from "@/components/teacher/lesson-upload";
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
    <div className="space-y-4">
      <header>
        <Link href="/library" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-hover hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Kho Học liệu
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold heading-display text-ink">Giáo án</h1>
            <p className="mt-1 text-sm text-ink-soft">Soạn và tìm lại bài Cambridge YLE hoặc Global Success.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LessonUpload key={JSON.stringify(filters)} classes={classes} filters={filters} />
            <Link
              href={{ pathname: "/library/lessons/new", query: newLessonQuery }}
              className="ss-button ss-button-primary"
            >
              <Plus className="size-4" aria-hidden="true" /> Tạo giáo án
            </Link>
          </div>
        </div>
      </header>

      <LessonFiltersForm key={JSON.stringify(filters)} filters={filters} classes={classes} />
      {!parsed.success && (
        <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-danger-ink">
          Bộ lọc không hợp lệ. Hãy chọn lại và tìm giáo án.
        </p>
      )}

      {lessons.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Giáo án đã lưu">
          {lessons.map((lesson) => (
            <li key={lesson.id} className="min-w-0">
              <Link
                href={`/library/lessons/${lesson.id}`}
                className="block h-full rounded-xl border border-line bg-surface p-4 shadow-paper hover:border-brand-line hover:bg-page"
              >
                <span className="inline-flex rounded-full border border-brand-line bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-hover">
                  {lesson.program === "cambridge_yle" && lesson.yleLevel
                    ? `Cambridge · ${YLE_LEVEL_META[lesson.yleLevel].short}`
                    : `Global Success · Khối ${lesson.grade}`}
                </span>
                {lesson.documentName && (
                  <span className="ml-2 inline-flex rounded-full bg-audio-soft px-2.5 py-1 text-xs font-bold text-audio-ink">
                    {lesson.documentName.split(".").pop()?.toUpperCase()}
                  </span>
                )}
                <h2 className="mt-2 break-words text-base font-bold text-ink">{lesson.title}</h2>
                {lesson.topic !== lesson.title && <p className="mt-0.5 break-words text-sm text-ink-soft">{lesson.topic}</p>}
                <p className="mt-3 break-words text-xs text-ink-muted">
                  {[lesson.className, lesson.plannedDate ? formatDateVi(lesson.plannedDate) : null].filter(Boolean).join(" · ") || "Bài mẫu"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : parsed.success && (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-12 text-center">
          {hasFilters ? <Search className="mx-auto size-6 text-ink-muted" aria-hidden="true" /> : <BookOpen className="mx-auto size-6 text-ink-muted" aria-hidden="true" />}
          <h2 className="mt-3 text-base font-bold text-ink">{hasFilters ? "Không tìm thấy giáo án phù hợp" : "Chưa có giáo án"}</h2>
          <p className="mt-1 text-sm text-ink-soft">
            {hasFilters ? "Thử đổi từ khóa hoặc bỏ bớt bộ lọc." : "Tải tài liệu đã soạn lên hoặc tạo giáo án mới để bắt đầu."}
          </p>
        </div>
      )}
    </div>
  );
}
