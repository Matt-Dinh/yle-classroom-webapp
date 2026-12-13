import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { changeScheduledSessions, createScheduledSessions, readScheduleWeek, ScheduleConflict } from "./schedule-repository";
import { migrateScheduleSchema } from "./schedule-migration";

describe("lưu lịch học", () => {
  it("đọc ca lịch sử của lớp lưu trữ nhưng không đưa lớp đó vào danh sách tạo ca", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(`CREATE TABLE classes (id TEXT PRIMARY KEY, name TEXT, status TEXT, yle_level TEXT, schedule_text TEXT);
        CREATE TABLE yle_units (id TEXT PRIMARY KEY);
        CREATE TABLE sessions (id TEXT PRIMARY KEY, class_id TEXT, unit_id TEXT, session_date TEXT, session_type TEXT,
          homework_assigned INTEGER, notes TEXT, created_at TEXT, UNIQUE(class_id, session_date, session_type));
        CREATE TABLE attendance_records (id TEXT PRIMARY KEY, session_id TEXT REFERENCES sessions(id));
        INSERT INTO classes VALUES ('a','Lớp A','archived','starters',''),('b','Lớp B','active','movers','');
        INSERT INTO sessions VALUES ('old','a',NULL,'2026-12-14','regular',0,'','now');`);
      migrateScheduleSchema(db);
      const result = readScheduleWeek(db, "2026-12-17", "2026-12-17");
      expect(result.sessions).toEqual([expect.objectContaining({ id: "old", lockedReason: "Lớp không hoạt động" })]);
      expect(result.classes).toEqual([expect.objectContaining({ id: "b" })]);
    } finally { db.close(); }
  });
  it("không ghi đồng thời khi kết nối khác giữ khóa ghi", () => {
    const dir = mkdtempSync(join(tmpdir(), "schedule-test-"));
    const first = new DatabaseSync(join(dir, "test.db"));
    const second = new DatabaseSync(join(dir, "test.db"));
    try {
      first.exec(`CREATE TABLE classes (id TEXT PRIMARY KEY, name TEXT, status TEXT);
        CREATE TABLE yle_units (id TEXT PRIMARY KEY);
        CREATE TABLE sessions (id TEXT PRIMARY KEY, class_id TEXT, unit_id TEXT, session_date TEXT, session_type TEXT,
          homework_assigned INTEGER, notes TEXT, created_at TEXT, UNIQUE(class_id, session_date, session_type));
        CREATE TABLE attendance_records (id TEXT PRIMARY KEY, session_id TEXT REFERENCES sessions(id));
        INSERT INTO classes VALUES ('a','Lớp A','active'),('b','Lớp B','active');`);
      migrateScheduleSchema(first);
      first.exec("BEGIN IMMEDIATE");
      second.exec("PRAGMA busy_timeout=0");
      const input = { classId: "b", date: "2027-01-04", startTime: "18:00", endTime: "19:00", sessionType: "regular" as const };
      expect(() => createScheduledSessions(second, input, "2026-12-13")).toThrow();
      first.exec("INSERT INTO sessions(id,class_id,session_date,session_type,created_at,start_minute,end_minute) VALUES ('one','a','2027-01-04','regular','now',1080,1140); COMMIT");
      expect(() => createScheduledSessions(second, input, "2026-12-13")).toThrow(ScheduleConflict);
    } finally {
      first.close(); second.close(); rmSync(dir, { recursive: true, force: true });
    }
  });
  it("tạo chuỗi nguyên vẹn và không ghi gì nếu tuần cuối trùng giờ", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(`PRAGMA foreign_keys=ON;
        CREATE TABLE classes (id TEXT PRIMARY KEY, name TEXT, status TEXT);
        CREATE TABLE yle_units (id TEXT PRIMARY KEY);
        CREATE TABLE sessions (id TEXT PRIMARY KEY, class_id TEXT, unit_id TEXT, session_date TEXT, session_type TEXT,
          homework_assigned INTEGER, notes TEXT, created_at TEXT, UNIQUE(class_id, session_date, session_type));
        CREATE TABLE attendance_records (id TEXT PRIMARY KEY, session_id TEXT REFERENCES sessions(id));
        INSERT INTO classes VALUES ('a','Lớp A','active'),('b','Lớp B','active');`);
      migrateScheduleSchema(db);
      const base = { classId: "a", date: "2026-12-28", startTime: "18:00", endTime: "19:00", sessionType: "regular" as const };
      createScheduledSessions(db, base, "2026-12-13");
      expect(() => createScheduledSessions(db, { ...base, classId: "b", date: "2026-12-14", repeat: { weekdays: [1], until: "2026-12-28" } }, "2026-12-13")).toThrow(ScheduleConflict);
      expect(db.prepare("SELECT COUNT(*) AS count FROM sessions").get()).toMatchObject({ count: 1 });
      expect(db.prepare("SELECT COUNT(*) AS count FROM schedule_series").get()).toMatchObject({ count: 0 });
      expect(createScheduledSessions(db, { ...base, classId: "b", startTime: "19:00", endTime: "20:00" }, "2026-12-13")).toHaveLength(1);
      const recurring = createScheduledSessions(db, { ...base, date: "2027-01-04", repeat: { weekdays: [1], until: "2027-01-18" } }, "2026-12-13");
      expect(createScheduledSessions(db, { ...base, date: "2027-01-05" }, "2026-12-13", true)).toHaveLength(1);
      expect(db.prepare("SELECT COUNT(*) AS count FROM sessions WHERE session_date='2027-01-05'").get()).toMatchObject({ count: 0 });
      expect(changeScheduledSessions(db, { id: recurring[0].id, version: 1, seriesVersion: 1, scope: "following", action: "delete" }, "2026-12-13", true)).toBe(3);
      expect(db.prepare("SELECT COUNT(*) AS count FROM sessions WHERE cancelled_at IS NOT NULL").get()).toMatchObject({ count: 0 });
      changeScheduledSessions(db, { id: recurring[1].id, version: 1, seriesVersion: 1, scope: "single", action: "update", date: "2027-01-12", startTime: "18:00", endTime: "19:00" }, "2026-12-13");
      expect(changeScheduledSessions(db, { id: recurring[0].id, version: 1, seriesVersion: 2, scope: "following", action: "delete" }, "2026-12-13")).toBe(2);
      expect(db.prepare("SELECT session_date, cancelled_at FROM sessions WHERE id=?").get(recurring[1].id)).toMatchObject({ session_date: "2027-01-12", cancelled_at: null });
      expect(() => changeScheduledSessions(db, { id: recurring[1].id, version: 2, seriesVersion: 1, scope: "single", action: "delete" }, "2026-12-13")).toThrow(/đã thay đổi/);
      db.exec("UPDATE classes SET status='archived' WHERE id='a'");
      expect(() => createScheduledSessions(db, { ...base, classId: 'b', date: '2027-01-12' }, '2026-12-13')).toThrow(ScheduleConflict);
      db.exec("UPDATE classes SET status='active' WHERE id='a'");
      db.exec("INSERT INTO sessions(id,class_id,session_date,session_type,homework_assigned,notes,created_at) VALUES('old','a','2027-02-01','regular',0,'','now')");
      expect(() => createScheduledSessions(db, { ...base, date: '2027-02-01' }, '2026-12-13')).toThrow(/chưa có giờ/);
      db.exec("UPDATE sessions SET homework_assigned=1 WHERE id='old'");
      expect(createScheduledSessions(db, { ...base, date: '2027-02-01' }, '2026-12-13')).toHaveLength(1);
    } finally { db.close(); }
  });
});
