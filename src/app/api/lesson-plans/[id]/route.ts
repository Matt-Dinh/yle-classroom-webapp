import { NextResponse } from "next/server";
import { updateLessonPlan } from "@/lib/db/lesson-plan-repository";
import { lessonInputSchema, lessonRevisionSchema } from "@/lib/lesson-plans";
import { handleLessonError, lessonError, requireLessonTeacher } from "../response";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = await requireLessonTeacher();
  if (blocked) return blocked;

  const body = await request.json().catch(() => null);
  const input = lessonInputSchema.safeParse(body);
  if (!input.success) return lessonError(input.error.issues[0]?.message ?? "Giáo án không hợp lệ.");
  const revision = lessonRevisionSchema.safeParse(body.revision);
  if (!revision.success) return lessonError("Phiên bản giáo án không hợp lệ.");

  const { id } = await params;
  try {
    return NextResponse.json({ lesson: updateLessonPlan(id, input.data, revision.data) });
  } catch (error) {
    return handleLessonError(error);
  }
}
