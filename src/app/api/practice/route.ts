import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudentSession } from "@/lib/auth";
import { recordPracticeLog } from "@/lib/db/repository";

const practiceSchema = z.object({
  unitId: z.string().min(1).max(64),
  gameType: z.enum(["flashcard", "listen_tap", "word_builder", "read_match"]),
  scorePercent: z.coerce.number().int().min(0).max(100),
  missedWords: z.array(z.string().max(64)).max(20).default([]),
});

export async function POST(req: Request) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "Con cần chọn tên và nhập mã PIN 4 số trước nhé!" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const parsed = practiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu luyện tập không hợp lệ" }, { status: 400 });
  }

  try {
    const result = recordPracticeLog({
      studentId: session.studentId,
      ...parsed.data,
    });
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Không tìm thấy Unit bài học tương ứng." }, { status: 400 });
  }
}
