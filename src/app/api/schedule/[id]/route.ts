import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-guard";
import { getDb } from "@/lib/db/connection";
import { changeScheduledSessions } from "@/lib/db/schedule-repository";
import { getTodayIso } from "@/lib/utils";
import { changeSchema, scheduleError } from "../_shared";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Context) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;
  try {
    const parsed = changeSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" }, { status: 400 });
    return NextResponse.json({ count: changeScheduledSessions(getDb(), { ...parsed.data, id: (await params).id, action: "update" }, getTodayIso()) });
  } catch (error) { return scheduleError(error); }
}

export async function DELETE(req: Request, { params }: Context) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;
  const query = new URL(req.url).searchParams;
  const parsed = changeSchema.safeParse({ scope: query.get("scope") || "single", version: Number(query.get("version")),
    seriesVersion: query.get("seriesVersion") ? Number(query.get("seriesVersion")) : undefined });
  if (!parsed.success) return NextResponse.json({ error: "Phiên bản hoặc phạm vi không hợp lệ" }, { status: 400 });
  try {
    return NextResponse.json({ count: changeScheduledSessions(getDb(), { ...parsed.data, id: (await params).id, action: "delete" }, getTodayIso()) });
  } catch (error) { return scheduleError(error); }
}
