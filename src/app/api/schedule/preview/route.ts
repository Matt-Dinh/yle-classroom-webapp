import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import { getDb } from "@/lib/db/connection";
import { changeScheduledSessions, createScheduledSessions, ScheduleConflict } from "@/lib/db/schedule-repository";
import { getTodayIso } from "@/lib/utils";
import { changeSchema, createSchema, scheduleError } from "../_shared";

const previewSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), data: createSchema }).strict(),
  z.object({ action: z.literal("update"), id: z.string().min(1), data: changeSchema }).strict(),
  z.object({ action: z.literal("delete"), id: z.string().min(1), data: changeSchema }).strict(),
]);

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;
  try {
    const parsed = previewSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" }, { status: 400 });
    const db = getDb(), today = getTodayIso(), input = parsed.data;
    if (input.action === "create") {
      const sessions = createScheduledSessions(db, input.data, today, true);
      const dates = sessions.map(s => s.date);
      const dateSet = new Set(dates);
      const missing = db.prepare(`SELECT s.session_date FROM sessions s WHERE s.class_id=? AND s.session_date BETWEEN ? AND ?
        AND s.cancelled_at IS NULL AND s.session_type != 'holiday' AND s.start_minute IS NULL
        AND (s.homework_assigned=1 OR EXISTS(SELECT 1 FROM attendance_records a WHERE a.session_id=s.id))`)
        .all(input.data.classId, dates[0], dates[dates.length - 1]) as { session_date: string }[];
      const warningDates = [...new Set(missing.map(row => row.session_date).filter(date => dateSet.has(date)))];
      return NextResponse.json({ canSave: true, count: sessions.length, dates, skippedExceptions: 0,
        warnings: warningDates.length ? [`Buổi cũ chưa có giờ vào ${warningDates.join(", ")}. Cô hãy rà soát giờ trước khi lưu.`] : [] });
    }
    const count = changeScheduledSessions(db, { ...input.data, id: input.id, action: input.action }, today, true);
    let skippedExceptions = 0;
    if (input.data.scope === "following") {
      const row = db.prepare(`SELECT COUNT(*) AS count FROM sessions e JOIN sessions s ON e.series_id=s.series_id
        WHERE s.id=? AND e.original_date>=s.original_date AND e.is_exception=1 AND e.cancelled_at IS NULL`).get(input.id) as { count: number };
      skippedExceptions = Number(row.count);
    }
    const warnings: string[] = [];
    if (input.action === "update") {
      const selected = db.prepare("SELECT class_id, series_id, original_date, session_date FROM sessions WHERE id=?").get(input.id) as
        { class_id: string; series_id: string | null; original_date: string | null; session_date: string };
      const dates = input.data.scope === "single" ? [input.data.date!] :
        (db.prepare("SELECT session_date FROM sessions WHERE series_id=? AND original_date>=? AND cancelled_at IS NULL AND is_exception=0")
          .all(selected.series_id!, selected.original_date!) as { session_date: string }[]).map(row => row.session_date);
      const find = db.prepare(`SELECT 1 FROM sessions s WHERE s.class_id=? AND s.session_date=? AND s.id!=? AND s.cancelled_at IS NULL
        AND s.session_type!='holiday' AND s.start_minute IS NULL AND (s.homework_assigned=1 OR EXISTS(SELECT 1 FROM attendance_records a WHERE a.session_id=s.id))`);
      const missingDates = [...new Set(dates.filter(date => Boolean(find.get(selected.class_id, date, input.id))))];
      if (missingDates.length) warnings.push(`Buổi cũ chưa có giờ vào ${missingDates.join(", ")}. Cô hãy rà soát giờ trước khi lưu.`);
    }
    return NextResponse.json({ canSave: true, count, skippedExceptions, warnings });
  } catch (error) {
    if (error instanceof SyntaxError) return scheduleError(error);
    if (!(error instanceof ScheduleConflict)) {
      const response = scheduleError(error);
      if (response.status >= 500) return response;
      const body = await response.json();
      return NextResponse.json({ canSave: false, count: 0, skippedExceptions: 0, ...body, conflicts: [] });
    }
    return NextResponse.json({ canSave: false, count: 0, skippedExceptions: 0,
      error: error.message, code: "OVERLAP", conflicts: error.conflicts });
  }
}
