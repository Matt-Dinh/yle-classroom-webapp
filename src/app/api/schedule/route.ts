import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-guard";
import { getDb } from "@/lib/db/connection";
import { createScheduledSessions, readScheduleWeek } from "@/lib/db/schedule-repository";
import { getTodayIso } from "@/lib/utils";
import { createSchema, scheduleError } from "./_shared";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;
  const today = getTodayIso();
  try {
    const result = readScheduleWeek(getDb(), new URL(req.url).searchParams.get("week") || today, today);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return scheduleError(error); }
}

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;
  try {
    const parsed = createSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" }, { status: 400 });
    return NextResponse.json({ sessions: createScheduledSessions(getDb(), parsed.data, getTodayIso()) }, { status: 201 });
  } catch (error) { return scheduleError(error); }
}
