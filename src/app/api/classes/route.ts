import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import { archiveClass, createClass, listClasses } from "@/lib/db/repository";

const createClassSchema = z.object({
  name: z.string().min(2, "Tên lớp tối thiểu 2 ký tự").max(80),
  yleLevel: z.enum(["starters", "movers", "flyers"]),
  billingMode: z.enum(["monthly", "session_pack"]),
  packSize: z.coerce.number().int().min(1).max(40).default(8),
  feePerSession: z.coerce.number().int().min(0).max(5000000),
  scheduleText: z.string().min(2, "Nhập lịch học hàng tuần").max(120),
  plannedUnits: z.coerce.number().int().min(1).max(40).default(15),
});

export async function GET() {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;
  return NextResponse.json({
    classes: listClasses({ redactFinancials: guard.session.role !== "teacher" }),
  });
}

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = createClassSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const created = createClass(parsed.data);
  return NextResponse.json({ classRecord: created }, { status: 201 });
}

export async function DELETE(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Thiếu mã lớp" }, { status: 400 });
  archiveClass(id);
  return NextResponse.json({ ok: true });
}
