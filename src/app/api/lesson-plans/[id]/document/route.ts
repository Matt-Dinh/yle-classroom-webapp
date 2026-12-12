import { NextResponse } from "next/server";
import { getLessonDocument, saveWordDocument } from "@/lib/db/lesson-plan-repository";
import { lessonRevisionSchema } from "@/lib/lesson-plans";
import { lessonFileType, lessonFileTypes } from "@/lib/lesson-files";
import { readDocument } from "../../document-input";
import { handleLessonError, lessonError, requireLessonTeacher } from "../../response";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const blocked = await requireLessonTeacher();
  if (blocked) return blocked;

  const query = new URL(request.url).searchParams;
  const original = query.has("original");
  const file = getLessonDocument((await params).id, original);
  const type = file && lessonFileType(file.filename);
  if (!file || !type) return lessonError("Không tìm thấy tài liệu.", 404);

  const disposition = original || query.has("download") ? "attachment" : "inline";
  return new Response(Buffer.from(file.bytes), {
    headers: {
      "Content-Type": lessonFileTypes[type],
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

export async function PATCH(request: Request, { params }: Context) {
  const blocked = await requireLessonTeacher();
  if (blocked) return blocked;
  try {
    const { form, bytes } = await readDocument(request, true);
    const revision = lessonRevisionSchema.safeParse(Number(form.get("revision")));
    if (!revision.success) return lessonError("Phiên bản giáo án không hợp lệ.");
    const lesson = saveWordDocument((await params).id, revision.data, bytes);
    return NextResponse.json({ lesson });
  } catch (error) {
    return handleLessonError(error);
  }
}
