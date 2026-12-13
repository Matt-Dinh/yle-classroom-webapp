import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import { listTodayOrRecentSessions, saveSessionAttendance } from "@/lib/db/repository";

const attendanceSaveSchema = z.object({
  sessionId: z.string().min(1),
  version: z.number().int().min(1),
  unitId: z.string().nullable(),
  homeworkAssigned: z.boolean(),
  records: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(["present", "excused", "unexcused", "makeup", "paused"]),
      quickTags: z.array(z.string().max(80)).max(12).default([]),
      customNote: z.string().max(400).default(""),
      sessionStars: z.coerce.number().int().min(0).max(20).default(0),
    })
  ),
});

export async function GET() {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;
  return NextResponse.json({
    sessions: listTodayOrRecentSessions({ redactParentToken: guard.session.role !== "teacher" }),
  });
}

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = attendanceSaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu điểm danh không hợp lệ" }, { status: 400 });
  }

  try {
    const result = saveSessionAttendance(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu điểm danh" },
      { status: /lịch học đã thay đổi/i.test(err instanceof Error ? err.message : "") ? 409 : 400 }
    );
  }
}
