import type { DatabaseSync } from "node:sqlite";

/** Upgrade sessions while retaining identifiers referenced by attendance. */
export function migrateScheduleSchema(db: DatabaseSync): void {
  const columns = db.prepare("PRAGMA table_info(sessions)").all() as { name: string }[];
  if (columns.some((column) => column.name === "start_minute")) return;
  if (!columns.length) throw new Error("Không tìm thấy bảng buổi học");

  db.exec("PRAGMA foreign_keys = OFF");
  try {
    db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE schedule_series (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL REFERENCES classes(id),
        weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE sessions_new (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        unit_id TEXT REFERENCES yle_units(id) ON DELETE SET NULL,
        session_date TEXT NOT NULL,
        session_type TEXT NOT NULL DEFAULT 'regular' CHECK (session_type IN ('regular', 'makeup', 'holiday')),
        homework_assigned INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        start_minute INTEGER,
        end_minute INTEGER,
        cancelled_at TEXT,
        version INTEGER NOT NULL DEFAULT 1,
        series_id TEXT REFERENCES schedule_series(id),
        original_date TEXT,
        is_exception INTEGER NOT NULL DEFAULT 0 CHECK (is_exception IN (0, 1)),
        CHECK ((start_minute IS NULL AND end_minute IS NULL) OR
          (start_minute IS NOT NULL AND end_minute IS NOT NULL AND start_minute >= 0 AND end_minute <= 1439 AND start_minute < end_minute)),
        CHECK ((series_id IS NULL AND original_date IS NULL) OR (series_id IS NOT NULL AND original_date IS NOT NULL)),
        UNIQUE(series_id, original_date)
      );
      INSERT INTO sessions_new (id, class_id, unit_id, session_date, session_type, homework_assigned, notes, created_at)
        SELECT id, class_id, unit_id, session_date, session_type, homework_assigned, notes, created_at FROM sessions;
      DROP TABLE sessions;
      ALTER TABLE sessions_new RENAME TO sessions;
      CREATE INDEX idx_sessions_date_class ON sessions(session_date, class_id);
      CREATE INDEX idx_sessions_date_time ON sessions(session_date, start_minute);
      CREATE INDEX idx_sessions_series_date ON sessions(series_id, original_date);`);
    const violations = db.prepare("PRAGMA foreign_key_check").all();
    if (violations.length) throw new Error("Dữ liệu có liên kết không hợp lệ sau khi nâng cấp lịch học");
    db.exec("COMMIT");
  } catch (error) {
    try { db.exec("ROLLBACK"); } catch { /* The transaction may not have started. */ }
    throw error;
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
}
