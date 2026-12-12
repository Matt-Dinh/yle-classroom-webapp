import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-guard";
import { LessonPlanError } from "@/lib/db/lesson-plan-repository";

export async function requireLessonTeacher() {
  const { error } = await requireStaffApi(["teacher"]);
  if (error?.status === 403) {
    return NextResponse.json({ error: "Chỉ giáo viên có quyền truy cập giáo án." }, { status: 403 });
  }
  return error;
}

export function lessonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleLessonError(error: unknown) {
  if (error instanceof LessonPlanError) return lessonError(error.message, error.status);
  throw error;
}
