import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";
import { seedInitialData } from "./seed";
import { writeSqliteSnapshot } from "./sqlite-snapshot";
import { migrateScheduleSchema } from "./schedule-migration";

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  settings_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS staff_profiles (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('teacher', 'ta')),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  yle_level TEXT NOT NULL CHECK (yle_level IN ('starters', 'movers', 'flyers')),
  billing_mode TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_mode IN ('monthly', 'session_pack')),
  pack_size INTEGER NOT NULL DEFAULT 8,
  fee_per_session INTEGER NOT NULL DEFAULT 150000,
  schedule_text TEXT NOT NULL,
  planned_units INTEGER NOT NULL DEFAULT 15,
  completed_units INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  class_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  english_name TEXT NOT NULL,
  grade INTEGER NOT NULL DEFAULT 3,
  yle_level TEXT NOT NULL CHECK (yle_level IN ('starters', 'movers', 'flyers')),
  avatar_id TEXT NOT NULL DEFAULT 'fox',
  pin_hash TEXT NOT NULL,
  parent_token TEXT UNIQUE NOT NULL,
  parent_name TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  personality_note TEXT NOT NULL DEFAULT '',
  total_stars INTEGER NOT NULL DEFAULT 0,
  makeup_credits INTEGER NOT NULL DEFAULT 0,
  pack_remaining INTEGER NOT NULL DEFAULT 8,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS yle_units (
  id TEXT PRIMARY KEY,
  yle_level TEXT NOT NULL CHECK (yle_level IN ('starters', 'movers', 'flyers')),
  unit_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  grammar_focus TEXT NOT NULL,
  objectives TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE(yle_level, unit_number)
);

CREATE TABLE IF NOT EXISTS vocab_items (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL REFERENCES yle_units(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  ipa TEXT NOT NULL,
  meaning_vi TEXT NOT NULL,
  example_sentence TEXT NOT NULL,
  illustration_key TEXT NOT NULL DEFAULT 'star',
  audio_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_plans (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  program TEXT NOT NULL CHECK (program IN ('cambridge_yle', 'global_success')),
  yle_level TEXT CHECK (yle_level IN ('starters', 'movers', 'flyers')),
  grade INTEGER CHECK (grade BETWEEN 1 AND 5),
  unit_id TEXT REFERENCES yle_units(id) ON DELETE SET NULL,
  unit_label TEXT,
  topic TEXT NOT NULL,
  objectives TEXT NOT NULL,
  outline TEXT NOT NULL,
  activities TEXT NOT NULL,
  notes TEXT NOT NULL,
  duration_minutes INTEGER CHECK (duration_minutes > 0),
  class_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
  planned_date TEXT,
  worksheet_json TEXT NOT NULL DEFAULT '{}',
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (program = 'cambridge_yle' AND yle_level IS NOT NULL AND grade IS NULL AND unit_label IS NULL)
    OR (program = 'global_success' AND grade IS NOT NULL AND unit_label IS NOT NULL AND yle_level IS NULL AND unit_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_lesson_plans_class_date ON lesson_plans (class_id, planned_date);

CREATE TABLE IF NOT EXISTS lesson_documents (
  lesson_id TEXT PRIMARY KEY REFERENCES lesson_plans(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  original BLOB NOT NULL,
  edited BLOB
);

CREATE TABLE IF NOT EXISTS lesson_ai_usage (
  teacher_id TEXT NOT NULL,
  usage_date TEXT NOT NULL,
  request_count INTEGER NOT NULL,
  PRIMARY KEY (teacher_id, usage_date)
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  unit_id TEXT REFERENCES yle_units(id) ON DELETE SET NULL,
  session_date TEXT NOT NULL,
  session_type TEXT NOT NULL DEFAULT 'regular' CHECK (session_type IN ('regular', 'makeup', 'holiday')),
  homework_assigned INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE(class_id, session_date, session_type)
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'excused', 'unexcused', 'makeup', 'paused')),
  quick_tags_json TEXT NOT NULL DEFAULT '[]',
  custom_note TEXT NOT NULL DEFAULT '',
  session_stars INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  UNIQUE(session_id, student_id)
);

CREATE TABLE IF NOT EXISTS tuition_invoices (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  billing_period TEXT NOT NULL,
  billing_mode TEXT NOT NULL CHECK (billing_mode IN ('monthly', 'session_pack')),
  billable_sessions INTEGER NOT NULL DEFAULT 0,
  excused_sessions INTEGER NOT NULL DEFAULT 0,
  fee_per_session INTEGER NOT NULL DEFAULT 150000,
  base_amount INTEGER NOT NULL DEFAULT 0,
  adjustment_amount INTEGER NOT NULL DEFAULT 0,
  adjustment_reason TEXT NOT NULL DEFAULT '',
  final_amount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'pending_verify', 'paid')),
  due_date TEXT NOT NULL,
  paid_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(student_id, billing_period)
);

CREATE TABLE IF NOT EXISTS practice_logs (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES yle_units(id) ON DELETE CASCADE,
  game_type TEXT NOT NULL CHECK (game_type IN ('flashcard', 'listen_tap', 'word_builder', 'read_match')),
  score_percent INTEGER NOT NULL,
  missed_words_json TEXT NOT NULL DEFAULT '[]',
  stars_earned INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mock_exam_results (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  yle_level TEXT NOT NULL CHECK (yle_level IN ('starters', 'movers', 'flyers')),
  exam_title TEXT NOT NULL,
  exam_date TEXT NOT NULL,
  listening_score INTEGER NOT NULL DEFAULT 0,
  rw_score INTEGER NOT NULL DEFAULT 0,
  listening_shields INTEGER NOT NULL,
  rw_shields INTEGER NOT NULL,
  speaking_shields INTEGER NOT NULL,
  teacher_summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS speaking_submissions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES yle_units(id) ON DELETE CASCADE,
  prompt_text TEXT NOT NULL,
  audio_data_url TEXT,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  teacher_stars INTEGER,
  teacher_feedback TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS parent_views (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  viewed_at TEXT NOT NULL
);

-- Secondary indexes for fast queries & dashboard aggregation
CREATE INDEX IF NOT EXISTS idx_students_class_status ON students(class_id, status);
CREATE INDEX IF NOT EXISTS idx_sessions_date_class ON sessions(session_date, class_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance_records(student_id);
CREATE INDEX IF NOT EXISTS idx_tuition_student_period ON tuition_invoices(student_id, billing_period);
CREATE INDEX IF NOT EXISTS idx_practice_student_date ON practice_logs(student_id, completed_at);
CREATE INDEX IF NOT EXISTS idx_exams_student_date ON mock_exam_results(student_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_parent_views_student ON parent_views(student_id, viewed_at);
`;

declare global {
  var __yleDbInstance: DatabaseSync | undefined;
  var __yleDbPath: string | undefined;
  var __yleDbSchema: string | undefined;
}

export function resolveDbPath(): string {
  const configured = process.env.SQLITE_DB_PATH?.trim();
  if (configured === ":memory:") return ":memory:";
  if (configured) return path.resolve(configured);
  return path.resolve(process.cwd(), "data", "yle-classroom.db");
}

export function getDb(): DatabaseSync {
  const targetPath = resolveDbPath();
  if (globalThis.__yleDbInstance && globalThis.__yleDbPath === targetPath) {
    // During development a connection can survive a schema hot reload.
    if (globalThis.__yleDbSchema !== SCHEMA_SQL) {
      globalThis.__yleDbInstance.exec(SCHEMA_SQL);
      migrateScheduleSchema(globalThis.__yleDbInstance);
      globalThis.__yleDbSchema = SCHEMA_SQL;
    }
    return globalThis.__yleDbInstance;
  }

  if (globalThis.__yleDbInstance) {
    try {
      globalThis.__yleDbInstance.close();
    } catch {
      // Ignore close error on reload
    }
  }

  if (targetPath !== ":memory:") {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec("PRAGMA busy_timeout = 5000;");
  if (targetPath !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
  }
  db.exec(SCHEMA_SQL);

  const staffCount = db.prepare("SELECT COUNT(*) as c FROM staff_profiles").get() as { c: number };
  if (staffCount.c === 0) {
    seedInitialData(db);
  }

  migrateScheduleSchema(db);
  if (staffCount.c === 0) {
    const setTime = db.prepare("UPDATE sessions SET start_minute = ?, end_minute = ? WHERE id = ?");
    setTime.run(900, 990, "ses-st-today");
    setTime.run(990, 1080, "ses-mv-today");
    setTime.run(1080, 1170, "ses-fl-today");
  }

  globalThis.__yleDbInstance = db;
  globalThis.__yleDbPath = targetPath;
  globalThis.__yleDbSchema = SCHEMA_SQL;
  return db;
}

export function resetDbForTests(): void {
  if (globalThis.__yleDbInstance) {
    try {
      globalThis.__yleDbInstance.close();
    } catch {
      // Ignore
    }
  }
  globalThis.__yleDbInstance = undefined;
  globalThis.__yleDbPath = undefined;
  globalThis.__yleDbSchema = undefined;
}

/**
 * Creates a consistent, WAL-safe snapshot using SQLite VACUUM INTO (never raw copyFileSync).
 */
export function createLocalDbBackup(): { fileName: string; filePath: string; sizeBytes: number } {
  const dbPath = resolveDbPath();
  if (dbPath === ":memory:") {
    throw new Error("Không thể tạo bản sao lưu file cho CSDL in-memory.");
  }
  const db = getDb();
  const backupDir = path.resolve(process.cwd(), "data", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 23);
  const nonce = Math.random().toString(36).slice(2, 6);
  const fileName = `yle-backup-${stamp}-${nonce}.db`;
  const filePath = path.join(backupDir, fileName);
  writeSqliteSnapshot(db, filePath);
  const stat = fs.statSync(filePath);
  return { fileName, filePath, sizeBytes: stat.size };
}
