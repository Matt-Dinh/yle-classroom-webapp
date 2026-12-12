import { NextResponse } from "next/server";
import { createLessonPlan, listLessonPlans } from "@/lib/db/lesson-plan-repository";
import { lessonFiltersSchema, lessonInputSchema } from "@/lib/lesson-plans";
import { handleLessonError, lessonError, requireLessonTeacher } from "./response";

export async function GET(request: Request) {
  const blocked = await requireLessonTeacher();
  if (blocked) return blocked;

  const filters = lessonFiltersSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!filters.success) return lessonError("Bộ lọc giáo án không hợp lệ.");
  return NextResponse.json({ lessons: listLessonPlans(filters.data) });
}

export async function POST(request: Request) {
  const blocked = await requireLessonTeacher();
  if (blocked) return blocked;

  const input = lessonInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return lessonError(input.error.issues[0]?.message ?? "Giáo án không hợp lệ.");
  try {
    return NextResponse.json({ lesson: createLessonPlan(input.data) }, { status: 201 });
  } catch (error) {
    return handleLessonError(error);
  }
}
