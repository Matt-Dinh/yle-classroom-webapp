import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { addCalendarDays, recurringDates, timeToMinute, weekStart } from "../schedule";

export type CreateScheduleInput = {
  classId: string;
  date: string;
  startTime: string;
  endTime: string;
  sessionType: "regular" | "makeup";
  repeat?: { weekdays: number[]; until: string };
};

export class ScheduleConflict extends Error {
  constructor(public readonly conflicts: { date: string; className: string; startMinute: number; endMinute: number }[]) {
    super("Ca học bị trùng giờ");
  }
}

/** This function owns the transaction so conflict checks and insertion are atomic. */
export function createScheduledSessions(db: DatabaseSync, input: CreateScheduleInput, today: string, preview = false) {
  const start = timeToMinute(input.startTime);
  const end = timeToMinute(input.endTime);
  if (start >= end) throw new Error("Giờ kết thúc phải sau giờ bắt đầu");
  if (input.date < today) throw new Error("Không thể tạo ca trong quá khứ");
  if (input.sessionType !== "regular" && input.sessionType !== "makeup") throw new Error("Loại ca không hợp lệ");
  const dates = input.repeat ? recurringDates(input.date, input.repeat.until, input.repeat.weekdays) : recurringDates(input.date, input.date, [((new Date(`${input.date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1]);
  db.exec("BEGIN IMMEDIATE");
  try {
    const cls = db.prepare("SELECT status FROM classes WHERE id = ?").get(input.classId) as { status: string } | undefined;
    if (!cls || cls.status !== "active") throw new Error("Lớp không tồn tại hoặc không hoạt động");
    const rows = db.prepare(`SELECT s.session_date, s.start_minute, s.end_minute, c.name AS class_name
      FROM sessions s JOIN classes c ON c.id = s.class_id
      WHERE s.session_date BETWEEN ? AND ? AND s.cancelled_at IS NULL AND s.session_type != 'holiday'
        AND s.start_minute < ? AND ? < s.end_minute`).all(dates[0], dates[dates.length - 1], end, start) as
        { session_date: string; start_minute: number; end_minute: number; class_name: string }[];
    const dateSet = new Set(dates);
    const conflicts = rows.filter(row => dateSet.has(row.session_date)).map(row => ({ date: row.session_date, className: row.class_name, startMinute: row.start_minute, endMinute: row.end_minute }));
    if (conflicts.length) throw new ScheduleConflict(conflicts);
    const missingTime = db.prepare(`SELECT s.session_date FROM sessions s WHERE s.class_id = ? AND s.session_date BETWEEN ? AND ?
      AND s.cancelled_at IS NULL AND s.session_type != 'holiday' AND s.start_minute IS NULL
      AND s.session_date >= ? AND s.homework_assigned = 0 AND NOT EXISTS (SELECT 1 FROM attendance_records a WHERE a.session_id=s.id)`).all(input.classId, dates[0], dates[dates.length - 1], today) as { session_date: string }[];
    if (missingTime.some(row => dateSet.has(row.session_date))) throw new Error("Lớp có buổi cũ chưa có giờ cần rà soát");
    const seriesIds = new Map<number, string>();
    if (input.repeat) {
      const insertSeries = db.prepare("INSERT INTO schedule_series (id,class_id,weekday,start_date,end_date) VALUES (?,?,?,?,?)");
      for (const weekday of input.repeat.weekdays) {
        const id = randomUUID();
        insertSeries.run(id, input.classId, weekday, input.date, input.repeat.until);
        seriesIds.set(weekday, id);
      }
    }
    const insert = db.prepare(`INSERT INTO sessions (id,class_id,unit_id,session_date,session_type,homework_assigned,notes,created_at,start_minute,end_minute,series_id,original_date)
      VALUES (?,?,NULL,?,?,0,'',?,?,?,?,?)`);
    const created = dates.map(date => {
      const id = randomUUID();
      const weekday = ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
      const seriesId = seriesIds.get(weekday) ?? null;
      insert.run(id, input.classId, date, input.sessionType, new Date().toISOString(), start, end, seriesId, seriesId ? date : null);
      return { id, date };
    });
    db.exec(preview ? "ROLLBACK" : "COMMIT");
    return created;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export type ScheduleChange = {
  id: string;
  version: number;
  seriesVersion?: number;
  scope: "single" | "following";
  action: "update" | "delete";
  date?: string;
  startTime?: string;
  endTime?: string;
};

type SessionRow = {
  id: string; class_id: string; session_date: string; session_type: string;
  start_minute: number | null; end_minute: number | null; cancelled_at: string | null;
  version: number; series_id: string | null; original_date: string | null;
  is_exception: number; homework_assigned: number; attendance_count: number;
};

export function changeScheduledSessions(db: DatabaseSync, input: ScheduleChange, today: string, preview = false): number {
  db.exec("BEGIN IMMEDIATE");
  try {
    const select = `SELECT s.*, (SELECT COUNT(*) FROM attendance_records a WHERE a.session_id = s.id) AS attendance_count FROM sessions s`;
    const selected = db.prepare(`${select} WHERE s.id = ?`).get(input.id) as SessionRow | undefined;
    if (!selected) throw new Error("Không tìm thấy ca học");
    const cls = db.prepare("SELECT status FROM classes WHERE id=?").get(selected.class_id) as { status: string } | undefined;
    if (!cls || cls.status !== "active") throw new Error("Lớp không tồn tại hoặc không hoạt động");
    if (selected.version !== input.version) throw new Error("Lịch đã thay đổi, vui lòng tải lại");
    let targets = [selected];
    if (selected.series_id) {
      const series = db.prepare("SELECT version FROM schedule_series WHERE id = ?").get(selected.series_id) as { version: number } | undefined;
      if (!series || (input.seriesVersion !== undefined && series.version !== input.seriesVersion) || (input.scope === "following" && input.seriesVersion === undefined)) throw new Error("Chuỗi lịch đã thay đổi, vui lòng tải lại");
      if (input.scope === "following") {
        if (selected.is_exception || !selected.original_date) throw new Error("Không thể sửa cả chuỗi từ ca đã đổi riêng");
        targets = db.prepare(`${select} WHERE s.series_id = ? AND s.original_date >= ? AND s.cancelled_at IS NULL AND s.is_exception = 0`)
          .all(selected.series_id, selected.original_date) as SessionRow[];
      }
    } else if (input.scope === "following") throw new Error("Ca này không thuộc lịch lặp");
    if (targets.some(s => s.cancelled_at || s.session_type === "holiday" || s.session_date < today || s.homework_assigned || s.attendance_count)) {
      throw new Error("Ca đã qua, đã hủy hoặc đã có điểm danh hay bài tập");
    }
    if (input.action === "update") {
      if (!input.startTime || !input.endTime || (input.scope === "single" && !input.date)) throw new Error("Thiếu ngày hoặc giờ");
      const start = timeToMinute(input.startTime), end = timeToMinute(input.endTime);
      if (start >= end) throw new Error("Giờ kết thúc phải sau giờ bắt đầu");
      const targetIds = new Set(targets.map(s => s.id));
      const missingTime = db.prepare(`SELECT s.id FROM sessions s WHERE s.class_id = ? AND s.session_date = ? AND s.cancelled_at IS NULL
        AND s.session_type != 'holiday' AND s.start_minute IS NULL AND s.session_date >= ? AND s.homework_assigned=0
        AND NOT EXISTS (SELECT 1 FROM attendance_records a WHERE a.session_id=s.id)`);
      const find = db.prepare(`SELECT s.id, s.session_date, s.start_minute, s.end_minute, c.name AS class_name FROM sessions s
        JOIN classes c ON c.id=s.class_id WHERE s.session_date = ? AND s.cancelled_at IS NULL AND s.session_type != 'holiday'
        AND s.start_minute < ? AND ? < s.end_minute`);
      const conflicts: ScheduleConflict["conflicts"] = [];
      for (const target of targets) {
        const date = input.scope === "single" ? input.date! : target.session_date;
        recurringDates(date, date, [((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1]);
        if (date < today) throw new Error("Không thể dời ca vào quá khứ");
        const missing = missingTime.all(target.class_id, date, today) as { id: string }[];
        if (missing.some(row => !targetIds.has(row.id))) throw new Error("Lớp có buổi cũ chưa có giờ cần rà soát");
        const rows = find.all(date, end, start) as { id: string; session_date: string; start_minute: number; end_minute: number; class_name: string }[];
        for (const row of rows) if (!targetIds.has(row.id)) conflicts.push({ date, className: row.class_name, startMinute: row.start_minute, endMinute: row.end_minute });
      }
      if (conflicts.length) throw new ScheduleConflict(conflicts);
      const update = db.prepare("UPDATE sessions SET session_date=?, start_minute=?, end_minute=?, is_exception=?, version=version+1 WHERE id=?");
      for (const target of targets) update.run(input.scope === "single" ? input.date! : target.session_date, start, end, input.scope === "single" && target.series_id ? 1 : target.is_exception, target.id);
    } else {
      const cancel = db.prepare("UPDATE sessions SET cancelled_at=?, version=version+1 WHERE id=?");
      for (const target of targets) cancel.run(new Date().toISOString(), target.id);
    }
    if (selected.series_id) db.prepare("UPDATE schedule_series SET version=version+1 WHERE id=?").run(selected.series_id);
    db.exec(preview ? "ROLLBACK" : "COMMIT");
    return targets.length;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function readScheduleWeek(db: DatabaseSync, day: string, today: string) {
  const week = weekStart(day);
  const rows = db.prepare(`SELECT s.id,s.class_id,s.session_date,s.start_minute,s.end_minute,s.session_type,
    s.version,s.series_id,s.is_exception,s.homework_assigned,c.name AS class_name,c.yle_level,c.status AS class_status,
    ss.version AS series_version,
    EXISTS(SELECT 1 FROM attendance_records a WHERE a.session_id=s.id) AS has_attendance
    FROM sessions s JOIN classes c ON c.id=s.class_id
    LEFT JOIN schedule_series ss ON ss.id=s.series_id
    WHERE s.session_date >= ? AND s.session_date < ? AND s.cancelled_at IS NULL AND s.session_type != 'holiday'
    ORDER BY s.session_date, s.start_minute IS NULL, s.start_minute, c.name, s.id`)
    .all(week, addCalendarDays(week, 7)) as Record<string, unknown>[];
  const sessions = rows.map(row => {
    const lockedReason = row.class_status !== "active" ? "Lớp không hoạt động" : String(row.session_date) < today ? "Buổi học đã qua" :
      row.has_attendance ? "Đã điểm danh" : row.homework_assigned ? "Đã giao bài" : null;
    return {
      id: String(row.id), classId: String(row.class_id), className: String(row.class_name),
      yleLevel: String(row.yle_level), sessionDate: String(row.session_date), date: String(row.session_date),
      startMinute: row.start_minute === null ? null : Number(row.start_minute),
      endMinute: row.end_minute === null ? null : Number(row.end_minute),
      sessionType: String(row.session_type), version: Number(row.version),
      seriesId: row.series_id === null ? null : String(row.series_id),
      seriesVersion: row.series_version === null ? null : Number(row.series_version),
      isException: Boolean(row.is_exception), lockedReason,
    };
  });
  const classes = db.prepare("SELECT id,name,yle_level,status,schedule_text FROM classes WHERE status='active' ORDER BY name,id").all()
    .map(row => ({ id: String(row.id), name: String(row.name), yleLevel: String(row.yle_level), status: String(row.status), scheduleText: String(row.schedule_text ?? "") }));
  return { week, today, sessions, classes };
}
