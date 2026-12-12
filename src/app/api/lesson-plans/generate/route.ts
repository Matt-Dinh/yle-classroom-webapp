import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-guard";
import { generateLessonQuestions, generateLessonQuestionsSchema, LessonAiError } from "@/lib/lesson-ai";
import { lessonError } from "../response";

export async function POST(request: Request) {
  const { session, error } = await requireStaffApi(["teacher"]);
  if (error) return error.status === 403 ? lessonError("Chỉ giáo viên có quyền tạo câu hỏi.", 403) : error;
  const input = generateLessonQuestionsSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return lessonError("Thông tin bài hoặc yêu cầu tạo câu hỏi không hợp lệ.");

  try {
    return NextResponse.json({ questions: await generateLessonQuestions(input.data, session.userId) });
  } catch (error) {
    if (error instanceof LessonAiError) return lessonError(error.message, error.status);
    throw error;
  }
}
