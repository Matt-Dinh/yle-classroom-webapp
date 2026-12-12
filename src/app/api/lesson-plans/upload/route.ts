import { NextResponse } from "next/server";
import { createDocumentLesson } from "@/lib/db/lesson-plan-repository";
import { lessonInputSchema } from "@/lib/lesson-plans";
import { readDocument } from "../document-input";
import { handleLessonError, lessonError, requireLessonTeacher } from "../response";

export async function POST(request: Request) {
  const blocked = await requireLessonTeacher();
  if (blocked) return blocked;

  try {
    const { form, filename, bytes } = await readDocument(request);
    const title = filename.slice(0, filename.lastIndexOf(".")).trim().slice(0, 200);
    const input = lessonInputSchema.safeParse({
      title,
      topic: form.get("topic") || title,
      classId: form.get("classId"),
      plannedDate: form.get("plannedDate"),
      program: form.get("program"),
      yleLevel: form.get("yleLevel"),
      grade: Number(form.get("grade")),
      unitLabel: title,
    });
    if (!input.success) return lessonError("Kiểm tra lại tên tệp, chương trình và lớp dạy.");
    const lesson = createDocumentLesson(input.data, filename, bytes);
    return NextResponse.json({ lesson }, { status: 201 });
  } catch (error) {
    return handleLessonError(error);
  }
}
