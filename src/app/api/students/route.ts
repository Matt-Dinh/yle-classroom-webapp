import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import {
  archiveStudent,
  createStudent,
  listClasses,
  listStudents,
  rotateParentToken,
  updateStudentMakeupCredits,
} from "@/lib/db/repository";
import { parseCsvRows } from "@/lib/utils";
import type { YleLevel } from "@/lib/shields";

const createStudentSchema = z.object({
  classId: z.string().nullable().default(null),
  fullName: z.string().min(2, "Nhập họ tên học sinh").max(80),
  englishName: z.string().max(40).optional().default(""),
  grade: z.coerce.number().int().min(1).max(6).default(2),
  yleLevel: z.enum(["starters", "movers", "flyers"]),
  avatarId: z.string().max(24).optional().default("fox"),
  pin: z.string().optional(),
  parentName: z.string().min(2, "Nhập tên phụ huynh").max(80),
  parentPhone: z.string().min(8, "Nhập SĐT/Zalo phụ huynh").max(20),
  personalityNote: z.string().max(300).optional().default(""),
});

const patchStudentSchema = z.object({
  studentId: z.string().min(1),
  action: z.enum(["rotate_token", "adjust_makeup"]),
  makeupDelta: z.coerce.number().int().min(-10).max(10).optional(),
});

export async function GET(req: Request) {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;

  const classId = new URL(req.url).searchParams.get("classId") ?? undefined;
  return NextResponse.json({
    students: listStudents(classId, { redactParentToken: guard.session.role !== "teacher" }),
  });
}

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  let body: Record<string, unknown>;
  try {
    const raw = await req.json();
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
    }
    body = raw as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  if (typeof body.csvText === "string") {
    const rows = parseCsvRows(body.csvText);
    const defaultClassId = typeof body.classId === "string" && body.classId ? body.classId : null;
    if (defaultClassId && !listClasses().some(c => c.id === defaultClassId && c.status === "active")) return NextResponse.json({ error: "Chỉ có thể xếp học sinh vào lớp đang hoạt động." }, { status: 400 });
    const defaultLevel: YleLevel =
      body.yleLevel === "movers" || body.yleLevel === "flyers" ? body.yleLevel : "starters";
    const imported: { fullName: string; plainPin: string; parentToken: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const cols = rows[i];
      if (i === 0 && cols[0]?.toLowerCase().includes("họ")) continue;
      if (!cols[0] || cols[0].length < 2) continue;
      const res = createStudent({
        classId: defaultClassId,
        fullName: cols[0],
        englishName: cols[1] || cols[0].split(" ").slice(-1)[0],
        grade: Number(cols[2]) || 2,
        yleLevel: (cols[3] === "movers" || cols[3] === "flyers" ? cols[3] : defaultLevel) as YleLevel,
        parentName: cols[4] || "Phụ huynh",
        parentPhone: cols[5] || "0900000000",
        personalityNote: cols[6] || "",
      });
      imported.push({
        fullName: res.student.fullName,
        plainPin: res.plainPin,
        parentToken: res.student.parentToken,
      });
    }
    return NextResponse.json({ importedCount: imported.length, imported }, { status: 201 });
  }

  const parsed = createStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  if (parsed.data.classId && !listClasses().some(c => c.id === parsed.data.classId && c.status === "active")) return NextResponse.json({ error: "Chỉ có thể xếp học sinh vào lớp đang hoạt động." }, { status: 400 });
  const result = createStudent(parsed.data);
  return NextResponse.json(result, { status: 201 });
}

export async function PATCH(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = patchStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  try {
    if (parsed.data.action === "rotate_token") {
      const newToken = rotateParentToken(parsed.data.studentId);
      return NextResponse.json({ parentToken: newToken });
    }
    const nextCredits = updateStudentMakeupCredits(parsed.data.studentId, parsed.data.makeupDelta ?? 0);
    return NextResponse.json({ makeupCredits: nextCredits });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không tìm thấy học sinh" },
      { status: 404 }
    );
  }
}

export async function DELETE(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Thiếu mã học sinh" }, { status: 400 });
  archiveStudent(id);
  return NextResponse.json({ ok: true });
}
