import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkPinRateLimit,
  clearStudentSession,
  recordPinFailure,
  resetPinAttempts,
  setStudentSession,
  verifySecretAsync,
} from "@/lib/auth";
import { getStudentActiveMission, getStudentById } from "@/lib/db/repository";

const studentLoginSchema = z.object({
  studentId: z.string().min(1).max(64),
  pin: z.string().regex(/^\d{4}$/, "Mã PIN gồm đúng 4 chữ số"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const parsed = studentLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Mã PIN không hợp lệ" }, { status: 400 });
  }

  const student = getStudentById(parsed.data.studentId, true);
  if (!student || student.status !== "active" || !student.pinHash) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ học sinh đang hoạt động." }, { status: 401 });
  }

  const rate = checkPinRateLimit(student.id);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Con nhập sai quá 5 lần rồi. Đợi ${Math.ceil(rate.retryAfterSec / 60)} phút rồi thử lại nhé!` },
      { status: 429 }
    );
  }

  const valid = await verifySecretAsync(parsed.data.pin, student.pinHash);
  if (!valid) {
    recordPinFailure(student.id);
    return NextResponse.json({ error: "Mã PIN chưa đúng. Con thử nhập lại nhé!" }, { status: 401 });
  }

  resetPinAttempts(student.id);
  await setStudentSession({
    studentId: student.id,
    classId: student.classId ?? "",
    classSlug: student.classSlug ?? "",
    fullName: student.fullName,
  });

  const mission = getStudentActiveMission(student.id);

  return NextResponse.json({
    student: {
      id: student.id,
      fullName: student.fullName,
      englishName: student.englishName,
      avatarId: student.avatarId,
      totalStars: student.totalStars,
      completedMissions: mission?.completedMissions ?? 0,
    },
    activeUnit: mission?.activeUnit?.unit ?? null,
    vocab: mission?.activeUnit?.vocab ?? [],
  });
}

export async function DELETE() {
  await clearStudentSession();
  return NextResponse.json({ ok: true });
}
