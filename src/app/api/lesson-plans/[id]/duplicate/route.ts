import { NextResponse } from "next/server";
import { duplicateLessonPlan } from "@/lib/db/lesson-plan-repository";
import { handleLessonError, requireLessonTeacher } from "../../response";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = await requireLessonTeacher();
  if (blocked) return blocked;

  const { id } = await params;
  try {
    return NextResponse.json({ lesson: duplicateLessonPlan(id) }, { status: 201 });
  } catch (error) {
    return handleLessonError(error);
  }
}
