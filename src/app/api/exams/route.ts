import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import { createMockExamResult, listMockExams } from "@/lib/db/repository";
import { percentToShields } from "@/lib/shields";

const createExamSchema = z.object({
  studentId: z.string().min(1),
  yleLevel: z.enum(["starters", "movers", "flyers"]),
  examTitle: z.string().min(2),
  examDate: z.string().optional().default(""),
  listeningScore: z.coerce.number().int().min(0).max(100),
  rwScore: z.coerce.number().int().min(0).max(100),
  listeningShields: z.coerce.number().int().min(1).max(5).optional(),
  rwShields: z.coerce.number().int().min(1).max(5).optional(),
  speakingShields: z.coerce.number().int().min(1).max(5),
  teacherSummary: z.string().optional().default(""),
});

export async function GET() {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;
  return NextResponse.json({ exams: listMockExams() });
}

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = createExamSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu thi thử không hợp lệ" }, { status: 400 });
  }

  const d = parsed.data;
  try {
    const created = createMockExamResult({
      studentId: d.studentId,
      yleLevel: d.yleLevel,
      examTitle: d.examTitle,
      examDate: d.examDate,
      listeningScore: d.listeningScore,
      rwScore: d.rwScore,
      listeningShields: d.listeningShields ?? percentToShields(d.listeningScore),
      rwShields: d.rwShields ?? percentToShields(d.rwScore),
      speakingShields: d.speakingShields,
      teacherSummary: d.teacherSummary,
    });
    return NextResponse.json({ exam: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không thể lưu kết quả thi thử" },
      { status: 400 }
    );
  }
}
