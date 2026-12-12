import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import { getAppSettings, updateAppSettings } from "@/lib/db/repository";

const updateSettingsSchema = z.object({
  schoolName: z.string().min(2).optional(),
  teacherDisplayName: z.string().min(2).optional(),
  quickTags: z.array(z.string().min(1)).min(1).max(12).optional(),
  bankBin: z.string().regex(/^\d{6}$/, "Mã BIN ngân hàng gồm 6 chữ số").optional(),
  bankName: z.string().min(2).optional(),
  accountNo: z.string().min(5).optional(),
  accountName: z.string().min(2).optional(),
  defaultBillingMode: z.enum(["monthly", "session_pack"]).optional(),
  defaultPackSize: z.coerce.number().int().min(1).max(40).optional(),
});

export async function GET() {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;
  return NextResponse.json({ settings: getAppSettings() });
}

export async function PATCH(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = updateSettingsSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Cấu hình không hợp lệ" }, { status: 400 });
  }

  const updated = updateAppSettings(parsed.data);
  return NextResponse.json({ settings: updated });
}
