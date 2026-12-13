import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { migrateScheduleSchema } from "./schedule-migration";

function oldDatabase(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE classes (id TEXT PRIMARY KEY);
    CREATE TABLE yle_units (id TEXT PRIMARY KEY);
    CREATE TABLE sessions (id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id),
      unit_id TEXT REFERENCES yle_units(id), session_date TEXT NOT NULL, session_type TEXT NOT NULL,
      homework_assigned INTEGER NOT NULL, notes TEXT NOT NULL, created_at TEXT NOT NULL,
      UNIQUE(class_id, session_date, session_type));
    CREATE UNIQUE INDEX idx_sessions_unique_slot ON sessions(class_id, session_date, session_type);
    CREATE INDEX idx_sessions_date_class ON sessions(session_date, class_id);
    CREATE TABLE attendance_records (id TEXT PRIMARY KEY, session_id TEXT REFERENCES sessions(id) ON DELETE CASCADE);
    INSERT INTO classes VALUES ('class');
    INSERT INTO yle_units VALUES ('unit');
    INSERT INTO sessions VALUES ('session', 'class', 'unit', '2026-12-13', 'regular', 1, 'note', 'now');
    INSERT INTO attendance_records VALUES ('attendance', 'session');`);
  return db;
}

describe("nâng cấp dữ liệu lịch", () => {
  it("giữ dữ liệu và liên kết điểm danh sau nhiều lần mở", () => {
    const db = oldDatabase();
    try {
      migrateScheduleSchema(db);
      migrateScheduleSchema(db);
      expect(db.prepare("SELECT id, notes, homework_assigned FROM sessions").get()).toMatchObject({ id: "session", notes: "note", homework_assigned: 1 });
      expect(db.prepare("SELECT session_id FROM attendance_records").get()).toMatchObject({ session_id: "session" });
      expect(db.prepare("PRAGMA foreign_key_check").all()).toHaveLength(0);
      db.exec("INSERT INTO sessions (id,class_id,session_date,session_type,created_at,start_minute,end_minute) VALUES ('second','class','2026-12-13','regular','now',1140,1200)");
      expect(db.prepare("SELECT COUNT(*) AS count FROM sessions").get()).toMatchObject({ count: 2 });
    } finally { db.close(); }
  });

  it("khôi phục bảng cũ nếu có lỗi trong giao dịch", () => {
    const db = oldDatabase();
    try {
      db.exec("CREATE TABLE schedule_series (id TEXT)");
      expect(() => migrateScheduleSchema(db)).toThrow();
      expect(db.prepare("SELECT id FROM sessions").get()).toMatchObject({ id: "session" });
      expect(db.prepare("SELECT session_id FROM attendance_records").get()).toMatchObject({ session_id: "session" });
      expect(db.prepare("PRAGMA foreign_keys").get()).toMatchObject({ foreign_keys: 1 });
    } finally { db.close(); }
  });
});
