import crypto from "crypto";
import { getDb } from "./connection";
import { DEFAULT_SETTINGS } from "./seed";
import type {
  ActionAlert,
  AppSettings,
  AttendanceRecord,
  ClassRecord,
  DashboardKpiItem,
  DashboardSnapshot,
  MockExamResult,
  PracticeLog,
  SessionRecord,
  SpeakingSubmission,
  StaffProfile,
  StudentRecord,
  TuitionInvoice,
  VocabItem,
  YleUnit,
} from "./types";
import { calculateTuition, type AttendanceStatus, type BillingMode } from "../billing";
import { clampShield, evaluateShields, type YleLevel } from "../shields";
import { generateParentToken, hashSecret } from "../auth";
import { getCurrentBillingPeriod, getTodayIso, slugify } from "../utils";

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

function safeJsonArray(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

// ================= SETTINGS & STAFF =================

export function getAppSettings(): AppSettings {
  const db = getDb();
  const row = db.prepare("SELECT settings_json FROM app_settings WHERE id = 1").get() as
    | { settings_json: string }
    | undefined;
  if (!row) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.settings_json) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function updateAppSettings(patch: Partial<AppSettings>): AppSettings {
  const db = getDb();
  const next = { ...getAppSettings(), ...patch };
  db.prepare(
    "INSERT OR REPLACE INTO app_settings (id, settings_json, updated_at) VALUES (1, ?, ?)"
  ).run(JSON.stringify(next), new Date().toISOString());
  return next;
}

export function findStaffByEmail(email: string): StaffProfile | null {
  const db = getDb();
  const row = db
    .prepare("SELECT id, email, full_name, role, password_hash FROM staff_profiles WHERE lower(email) = lower(?)")
    .get(email.trim()) as
    | { id: string; email: string; full_name: string; role: "teacher" | "ta"; password_hash: string }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    passwordHash: row.password_hash,
  };
}

// ================= CLASSES (TC1) =================

export function listClasses(options?: { redactFinancials?: boolean }): ClassRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM students s WHERE s.class_id = c.id AND s.status = 'active') as student_count
       FROM classes c ORDER BY c.yle_level, c.name`
    )
    .all() as Record<string, unknown>[];

  const vietnamNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const today = vietnamNow.toISOString().slice(0, 10);
  const minuteNow = vietnamNow.getUTCHours() * 60 + vietnamNow.getUTCMinutes();
  const upcoming = db.prepare(`SELECT class_id, session_date, start_minute, end_minute FROM (
    SELECT s.*, ROW_NUMBER() OVER (PARTITION BY class_id ORDER BY session_date, start_minute IS NULL, start_minute, id) AS pos
    FROM sessions s WHERE (session_date > ? OR (session_date = ? AND (end_minute IS NULL OR end_minute > ?))) AND cancelled_at IS NULL AND session_type != 'holiday'
  ) WHERE pos = 1`).all(today, today, minuteNow) as { class_id: string; session_date: string; start_minute: number | null; end_minute: number | null }[];
  const byClass = new Map(upcoming.map(s => [s.class_id, s]));

  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    yleLevel: r.yle_level as YleLevel,
    billingMode: r.billing_mode as BillingMode,
    packSize: Number(r.pack_size),
    feePerSession: options?.redactFinancials ? 0 : Number(r.fee_per_session),
    scheduleText: String(r.schedule_text),
    plannedUnits: Number(r.planned_units),
    completedUnits: Number(r.completed_units),
    status: r.status as ClassRecord["status"],
    studentCount: Number(r.student_count ?? 0),
    nextSession: byClass.has(String(r.id)) ? { date: byClass.get(String(r.id))!.session_date, startMinute: byClass.get(String(r.id))!.start_minute, endMinute: byClass.get(String(r.id))!.end_minute } : null,
  }));
}

export function getClassBySlug(slug: string): ClassRecord | null {
  const db = getDb();
  const r = db.prepare("SELECT * FROM classes WHERE slug = ?").get(slug) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    yleLevel: r.yle_level as YleLevel,
    billingMode: r.billing_mode as BillingMode,
    packSize: Number(r.pack_size),
    feePerSession: Number(r.fee_per_session),
    scheduleText: String(r.schedule_text),
    plannedUnits: Number(r.planned_units),
    completedUnits: Number(r.completed_units),
    status: r.status as ClassRecord["status"],
  };
}

export function createClass(input: {
  name: string;
  yleLevel: YleLevel;
  billingMode: BillingMode;
  packSize: number;
  feePerSession: number;
  scheduleText: string;
  plannedUnits?: number;
}): ClassRecord {
  const db = getDb();
  const id = uid("cls");
  const baseSlug = slugify(input.name) || id;
  let slug = baseSlug;
  let suffix = 1;
  while (db.prepare("SELECT 1 FROM classes WHERE slug = ?").get(slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  db.prepare(
    `INSERT INTO classes (id, name, slug, yle_level, billing_mode, pack_size, fee_per_session, schedule_text, planned_units, completed_units, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'active', ?)`
  ).run(
    id,
    input.name.trim(),
    slug,
    input.yleLevel,
    input.billingMode,
    Math.max(1, input.packSize),
    Math.max(0, input.feePerSession),
    input.scheduleText.trim(),
    input.plannedUnits ?? 15,
    new Date().toISOString()
  );

  return getClassBySlug(slug)!;
}

export function previewClassArchive(classId: string): { count: number; blocked: boolean } {
  const rows = getDb().prepare(`SELECT s.session_date, s.homework_assigned,
    EXISTS(SELECT 1 FROM attendance_records a WHERE a.session_id=s.id) AS attended
    FROM sessions s WHERE s.class_id=? AND s.session_date>=? AND s.cancelled_at IS NULL AND s.session_type!='holiday'`).all(classId, getTodayIso()) as
    { session_date: string; homework_assigned: number; attended: number }[];
  return { count: rows.filter(s => !s.homework_assigned && !s.attended).length,
    blocked: rows.some(s => s.session_date > getTodayIso() && (!!s.homework_assigned || !!s.attended)) };
}

export function archiveClass(classId: string, expectedCount: number): void {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const today = getTodayIso();
    const future = db.prepare(`SELECT s.id, s.session_date, s.homework_assigned, s.series_id,
      EXISTS(SELECT 1 FROM attendance_records a WHERE a.session_id = s.id) AS attended
      FROM sessions s WHERE s.class_id = ? AND s.session_date >= ? AND s.cancelled_at IS NULL AND s.session_type != 'holiday'`).all(classId, today) as
      { id: string; session_date: string; homework_assigned: number; series_id: string | null; attended: number }[];
    if (future.some(s => s.session_date > today && (s.homework_assigned || s.attended))) throw new Error("Có ca tương lai đã ghi nhận, không thể lưu trữ lớp.");
    const pending = future.filter(s => !s.homework_assigned && !s.attended);
    if (pending.length !== expectedCount) throw new Error("Số ca đã thay đổi. Vui lòng xem lại trước khi lưu trữ.");
    const update = db.prepare("UPDATE sessions SET cancelled_at = ?, version = version + 1 WHERE id = ?");
    const now = new Date().toISOString();
    for (const session of pending) update.run(now, session.id);
    for (const series of new Set(pending.map(s => s.series_id).filter((id): id is string => !!id))) db.prepare("UPDATE schedule_series SET version = version + 1 WHERE id = ?").run(series);
    const result = db.prepare("UPDATE classes SET status = 'archived' WHERE id = ? AND status != 'archived'").run(classId);
    if (!result.changes) throw new Error("Không tìm thấy lớp đang hoạt động.");
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// ================= STUDENTS (TC1) =================

function mapStudentRow(
  r: Record<string, unknown>,
  options?: { includePinHash?: boolean; redactParentToken?: boolean }
): StudentRecord {
  const base: StudentRecord = {
    id: String(r.id),
    classId: r.class_id ? String(r.class_id) : null,
    className: r.class_name ? String(r.class_name) : undefined,
    classSlug: r.class_slug ? String(r.class_slug) : undefined,
    fullName: String(r.full_name),
    englishName: String(r.english_name),
    grade: Number(r.grade),
    yleLevel: r.yle_level as YleLevel,
    avatarId: String(r.avatar_id),
    parentToken: options?.redactParentToken ? "" : String(r.parent_token),
    parentName: String(r.parent_name),
    parentPhone: String(r.parent_phone),
    personalityNote: String(r.personality_note ?? ""),
    totalStars: Number(r.total_stars ?? 0),
    makeupCredits: Number(r.makeup_credits ?? 0),
    packRemaining: Number(r.pack_remaining ?? 8),
    status: r.status as StudentRecord["status"],
    createdAt: String(r.created_at),
  };
  if (options?.includePinHash) {
    base.pinHash = String(r.pin_hash);
  }
  return base;
}

export function listStudents(
  classId?: string,
  options?: { redactParentToken?: boolean }
): StudentRecord[] {
  const db = getDb();
  const sql = `
    SELECT s.*, c.name as class_name, c.slug as class_slug
    FROM students s
    LEFT JOIN classes c ON c.id = s.class_id
    ${classId ? "WHERE s.class_id = ?" : ""}
    ORDER BY s.status = 'active' DESC, s.full_name ASC
  `;
  const rows = (classId ? db.prepare(sql).all(classId) : db.prepare(sql).all()) as Record<string, unknown>[];
  return rows.map((r) => mapStudentRow(r, { redactParentToken: options?.redactParentToken }));
}

export function getStudentById(
  studentId: string,
  includePinHash = false,
  options?: { redactParentToken?: boolean }
): StudentRecord | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT s.*, c.name as class_name, c.slug as class_slug
       FROM students s LEFT JOIN classes c ON c.id = s.class_id
       WHERE s.id = ?`
    )
    .get(studentId) as Record<string, unknown> | undefined;
  return r ? mapStudentRow(r, { includePinHash, redactParentToken: options?.redactParentToken }) : null;
}

export function getStudentByParentToken(token: string): StudentRecord | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT s.*, c.name as class_name, c.slug as class_slug
       FROM students s LEFT JOIN classes c ON c.id = s.class_id
       WHERE s.parent_token = ?`
    )
    .get(token) as Record<string, unknown> | undefined;
  return r ? mapStudentRow(r) : null;
}

export function createStudent(input: {
  classId: string | null;
  fullName: string;
  englishName: string;
  grade: number;
  yleLevel: YleLevel;
  avatarId?: string;
  pin?: string;
  parentName: string;
  parentPhone: string;
  personalityNote?: string;
}): { student: StudentRecord; plainPin: string } {
  const db = getDb();
  if (input.classId) {
    const target = db.prepare("SELECT status FROM classes WHERE id = ?").get(input.classId) as { status: string } | undefined;
    if (!target || target.status !== "active") throw new Error("Chỉ có thể xếp học sinh vào lớp đang hoạt động.");
  }
  const id = uid("stu");
  const plainPin = input.pin && /^\d{4}$/.test(input.pin) ? input.pin : String(1000 + crypto.randomInt(9000));
  const parentToken = generateParentToken();
  const cls = input.classId
    ? (db.prepare("SELECT pack_size, billing_mode, fee_per_session FROM classes WHERE id = ?").get(input.classId) as
        | { pack_size: number; billing_mode: BillingMode; fee_per_session: number }
        | undefined)
    : undefined;

  const packRemaining = cls?.pack_size ?? 8;
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO students (
      id, class_id, full_name, english_name, grade, yle_level, avatar_id,
      pin_hash, parent_token, parent_name, parent_phone, personality_note,
      total_stars, makeup_credits, pack_remaining, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'active', ?)`
  ).run(
    id,
    input.classId,
    input.fullName.trim(),
    input.englishName.trim() || input.fullName.trim().split(" ").slice(-1)[0],
    Math.max(1, Math.min(6, input.grade)),
    input.yleLevel,
    input.avatarId || "fox",
    hashSecret(plainPin),
    parentToken,
    input.parentName.trim(),
    input.parentPhone.trim(),
    (input.personalityNote ?? "").trim(),
    packRemaining,
    nowIso
  );

  if (input.classId && cls) {
    const period = getCurrentBillingPeriod();
    const dueDate = `${period}-10`;
    const baseAmt = cls.billing_mode === "session_pack" ? cls.pack_size * cls.fee_per_session : 0;
    db.prepare(
      `INSERT OR IGNORE INTO tuition_invoices (
        id, student_id, class_id, billing_period, billing_mode, billable_sessions,
        excused_sessions, fee_per_session, base_amount, adjustment_amount,
        adjustment_reason, final_amount, status, due_date, paid_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, 0, '', ?, 'draft', ?, NULL, ?)`
    ).run(
      uid("inv"),
      id,
      input.classId,
      period,
      cls.billing_mode,
      cls.billing_mode === "session_pack" ? cls.pack_size : 0,
      cls.fee_per_session,
      baseAmt,
      baseAmt,
      dueDate,
      nowIso
    );
  }

  return { student: getStudentById(id)!, plainPin };
}

export function rotateParentToken(studentId: string): string {
  const db = getDb();
  const existing = db.prepare("SELECT 1 FROM students WHERE id = ?").get(studentId);
  if (!existing) throw new Error("Không tìm thấy học sinh.");
  const nextToken = generateParentToken();
  db.prepare("UPDATE students SET parent_token = ? WHERE id = ?").run(nextToken, studentId);
  return nextToken;
}

export function updateStudentMakeupCredits(studentId: string, delta: number): number {
  const db = getDb();
  const existing = db.prepare("SELECT 1 FROM students WHERE id = ?").get(studentId);
  if (!existing) throw new Error("Không tìm thấy học sinh.");
  db.prepare("UPDATE students SET makeup_credits = MAX(0, makeup_credits + ?) WHERE id = ?").run(delta, studentId);
  const row = db.prepare("SELECT makeup_credits FROM students WHERE id = ?").get(studentId) as {
    makeup_credits: number;
  };
  return row.makeup_credits;
}

export function archiveStudent(studentId: string): void {
  const db = getDb();
  db.prepare("UPDATE students SET status = 'archived' WHERE id = ?").run(studentId);
}

// ================= SESSIONS & 1-TAP ATTENDANCE (B1-B4) =================

export function listTodayOrRecentSessions(options?: { redactParentToken?: boolean }): (SessionRecord & {
  attendance: AttendanceRecord[];
  missedWords: string[];
})[] {
  const db = getDb();
  const today = getTodayIso();
  const rows = db
    .prepare(
      `SELECT s.*, c.name as class_name, c.slug as class_slug, c.yle_level, u.title as unit_title
       FROM sessions s
       JOIN classes c ON c.id = s.class_id
       LEFT JOIN yle_units u ON u.id = s.unit_id
       WHERE s.session_date = ? AND s.cancelled_at IS NULL AND s.session_type != 'holiday' AND c.status = 'active'
       ORDER BY s.start_minute IS NULL, s.start_minute, c.name, s.id`
    )
    .all(today) as Record<string, unknown>[];

  return rows.map((r) => {
    const sessionId = String(r.id);
    const classId = String(r.class_id);
    const studentsInClass = listStudents(classId, { redactParentToken: options?.redactParentToken }).filter(
      (s) => s.status === "active"
    );

    const attRows = db
      .prepare("SELECT * FROM attendance_records WHERE session_id = ?")
      .all(sessionId) as Record<string, unknown>[];
    const attByStudent = new Map(attRows.map((a) => [String(a.student_id), a]));

    const attendance: AttendanceRecord[] = studentsInClass.map((st) => {
      const existing = attByStudent.get(st.id);
      return {
        id: existing ? String(existing.id) : `new-${sessionId}-${st.id}`,
        sessionId,
        studentId: st.id,
        studentName: st.fullName,
        englishName: st.englishName,
        avatarId: st.avatarId,
        parentToken: st.parentToken,
        status: existing ? (existing.status as AttendanceStatus) : "present",
        quickTags: existing ? safeJsonArray(existing.quick_tags_json) : [],
        customNote: existing ? String(existing.custom_note ?? "") : "",
        sessionStars: existing ? Number(existing.session_stars ?? 0) : 0,
        updatedAt: existing ? String(existing.updated_at) : "",
      };
    });

    const missedWords = getClassMissedWords(classId, 4);

    return {
      id: sessionId,
      classId,
      className: String(r.class_name),
      classSlug: String(r.class_slug),
      yleLevel: r.yle_level as YleLevel,
      unitId: r.unit_id ? String(r.unit_id) : null,
      unitTitle: r.unit_title ? String(r.unit_title) : "Chưa chọn Unit",
      sessionDate: String(r.session_date),
      startMinute: r.start_minute == null ? null : Number(r.start_minute),
      endMinute: r.end_minute == null ? null : Number(r.end_minute),
      version: Number(r.version),
      sessionType: r.session_type as SessionRecord["sessionType"],
      homeworkAssigned: Boolean(r.homework_assigned),
      notes: String(r.notes ?? ""),
      attendance,
      missedWords,
    };
  });
}

export function getClassMissedWords(classId: string, limit = 5): string[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.missed_words_json
       FROM practice_logs p
       JOIN students s ON s.id = p.student_id
       WHERE s.class_id = ?
       ORDER BY p.completed_at DESC
       LIMIT 40`
    )
    .all(classId) as { missed_words_json: string }[];

  const freq = new Map<string, number>();
  for (const row of rows) {
    for (const w of safeJsonArray(row.missed_words_json)) {
      freq.set(w, (freq.get(w) ?? 0) + 1);
    }
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}

export function getGlobalTopMissedWords(limit = 6): { word: string; count: number; unitTitle: string }[] {
  const db = getDb();
  const missedRows = db
    .prepare(
      `SELECT p.missed_words_json, u.title as unit_title
       FROM practice_logs p JOIN yle_units u ON u.id = p.unit_id
       ORDER BY p.completed_at DESC LIMIT 100`
    )
    .all() as { missed_words_json: string; unit_title: string }[];

  const wordMap = new Map<string, { count: number; unitTitle: string }>();
  for (const row of missedRows) {
    for (const w of safeJsonArray(row.missed_words_json)) {
      const prev = wordMap.get(w);
      wordMap.set(w, { count: (prev?.count ?? 0) + 1, unitTitle: row.unit_title });
    }
  }
  return [...wordMap.entries()]
    .map(([word, info]) => ({ word, count: info.count, unitTitle: info.unitTitle }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/**
 * Single Source of Truth atomic save (B2 -> B3 -> B4):
 * - Enforces student membership in session's class.
 * - Computes exact deltas for total_stars, makeup_credits, and session_pack pack_remaining.
 * - Only auto-recalculates DRAFT invoices (never mutates sent, pending_verify, or paid invoices).
 */
export function saveSessionAttendance(input: {
  sessionId: string;
  version: number;
  unitId: string | null;
  homeworkAssigned: boolean;
  records: {
    studentId: string;
    status: AttendanceStatus;
    quickTags: string[];
    customNote: string;
    sessionStars: number;
  }[];
}): { savedCount: number; invoicesUpdated: number; version: number } {
  const db = getDb();
  const nowIso = new Date().toISOString();
  let invoicesUpdated = 0;

  db.exec("BEGIN IMMEDIATE");
  try {
    const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(input.sessionId) as
      | { id: string; class_id: string; session_date: string; session_type: string; cancelled_at: string | null; version: number; series_id: string | null; start_minute: number | null; homework_assigned: number }
      | undefined;
    if (!session || session.cancelled_at || session.session_type === "holiday" || session.session_date !== getTodayIso() || input.version !== session.version) throw new Error("Lịch học đã thay đổi hoặc không thuộc hôm nay. Vui lòng tải lại.");
    const cls = db.prepare("SELECT billing_mode, pack_size, fee_per_session, status FROM classes WHERE id = ?").get(session.class_id) as
      | { billing_mode: BillingMode; pack_size: number; fee_per_session: number; status: string } | undefined;
    if (!cls || cls.status !== "active") throw new Error("Lớp học không hoạt động.");
    const existingAttendance = db.prepare("SELECT 1 FROM attendance_records WHERE session_id = ? LIMIT 1").get(input.sessionId);
    if (session.start_minute === null && !existingAttendance && !session.homework_assigned) throw new Error("Cần bổ sung giờ học trước khi điểm danh.");
    const billingPeriod = session.session_date.slice(0, 7);
    db.prepare("UPDATE sessions SET unit_id = ?, homework_assigned = ?, version = version + 1 WHERE id = ?").run(
      input.unitId,
      input.homeworkAssigned ? 1 : 0,
      input.sessionId
    );
    if (session.series_id) db.prepare("UPDATE schedule_series SET version = version + 1 WHERE id = ?").run(session.series_id);

    for (const rec of input.records) {
      const stu = db.prepare("SELECT id, class_id FROM students WHERE id = ?").get(rec.studentId) as
        | { id: string; class_id: string | null }
        | undefined;
      if (!stu || stu.class_id !== session.class_id) {
        throw new Error("Học sinh không thuộc lớp của buổi học này.");
      }

      const prev = db
        .prepare("SELECT id, status, session_stars FROM attendance_records WHERE session_id = ? AND student_id = ?")
        .get(input.sessionId, rec.studentId) as
        | { id: string; status: AttendanceStatus; session_stars: number }
        | undefined;

      const starDelta = rec.sessionStars - (prev?.session_stars ?? 0);
      if (starDelta !== 0) {
        db.prepare("UPDATE students SET total_stars = MAX(0, total_stars + ?) WHERE id = ?").run(
          starDelta,
          rec.studentId
        );
      }

      const prevWasExcused = prev?.status === "excused";
      const nextIsExcused = rec.status === "excused";
      const prevWasMakeup = prev?.status === "makeup";
      const nextIsMakeup = rec.status === "makeup";

      let makeupDelta = 0;
      if (!prevWasExcused && nextIsExcused) makeupDelta += 1;
      if (prevWasExcused && !nextIsExcused) makeupDelta -= 1;
      if (!prevWasMakeup && nextIsMakeup) makeupDelta -= 1;
      if (prevWasMakeup && !nextIsMakeup) makeupDelta += 1;

      if (makeupDelta !== 0) {
        db.prepare("UPDATE students SET makeup_credits = MAX(0, makeup_credits + ?) WHERE id = ?").run(
          makeupDelta,
          rec.studentId
        );
      }

      // Accurate session_pack remaining delta (only for session_pack classes)
      if (cls.billing_mode === "session_pack") {
        const consumes = (s?: AttendanceStatus) => s === "present" || s === "unexcused" || s === "makeup";
        const wasConsumed = consumes(prev?.status);
        const nowConsumed = consumes(rec.status);
        const packDelta = (wasConsumed ? 1 : 0) - (nowConsumed ? 1 : 0);
        if (packDelta !== 0) {
          db.prepare("UPDATE students SET pack_remaining = MAX(0, pack_remaining + ?) WHERE id = ?").run(
            packDelta,
            rec.studentId
          );
        }
      }

      if (prev) {
        db.prepare(
          `UPDATE attendance_records
           SET status = ?, quick_tags_json = ?, custom_note = ?, session_stars = ?, updated_at = ?
           WHERE id = ?`
        ).run(
          rec.status,
          JSON.stringify(rec.quickTags),
          rec.customNote.trim(),
          Math.max(0, rec.sessionStars),
          nowIso,
          prev.id
        );
      } else {
        db.prepare(
          `INSERT INTO attendance_records (id, session_id, student_id, status, quick_tags_json, custom_note, session_stars, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          uid("att"),
          input.sessionId,
          rec.studentId,
          rec.status,
          JSON.stringify(rec.quickTags),
          rec.customNote.trim(),
          Math.max(0, rec.sessionStars),
          nowIso
        );
      }

      if (syncStudentDraftInvoiceInTx(db, rec.studentId, session.class_id, cls, billingPeriod)) {
        invoicesUpdated++;
      }
    }

    db.exec("COMMIT");
    return { savedCount: input.records.length, invoicesUpdated, version: session.version + 1 };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function syncStudentDraftInvoiceInTx(
  db: ReturnType<typeof getDb>,
  studentId: string,
  classId: string,
  cls: { billing_mode: BillingMode; pack_size: number; fee_per_session: number },
  billingPeriod: string
): boolean {
  const existing = db
    .prepare("SELECT * FROM tuition_invoices WHERE student_id = ? AND billing_period = ?")
    .get(studentId, billingPeriod) as
    | { id: string; status: string; adjustment_amount: number; adjustment_reason: string }
    | undefined;

  // Protect sent, pending_verify, and paid invoices from silent recalculation
  if (existing && existing.status !== "draft") return false;

  const attRows = db
    .prepare(
      `SELECT a.status
       FROM attendance_records a
       JOIN sessions s ON s.id = a.session_id
       WHERE a.student_id = ? AND substr(s.session_date, 1, 7) = ? AND s.session_type != 'holiday'`
    )
    .all(studentId, billingPeriod) as { status: AttendanceStatus }[];

  const calc = calculateTuition({
    billingMode: cls.billing_mode,
    feePerSession: cls.fee_per_session,
    packSize: cls.pack_size,
    attendanceStatuses: attRows.map((r) => r.status),
    adjustmentAmount: existing?.adjustment_amount ?? 0,
    adjustmentReason: existing?.adjustment_reason ?? "",
  });

  if (existing) {
    db.prepare(
      `UPDATE tuition_invoices
       SET billable_sessions = ?, excused_sessions = ?, fee_per_session = ?, base_amount = ?, final_amount = ?
       WHERE id = ?`
    ).run(
      calc.billableSessions,
      calc.excusedSessions,
      cls.fee_per_session,
      calc.baseAmount,
      calc.finalAmount,
      existing.id
    );
  } else {
    db.prepare(
      `INSERT INTO tuition_invoices (
        id, student_id, class_id, billing_period, billing_mode, billable_sessions,
        excused_sessions, fee_per_session, base_amount, adjustment_amount,
        adjustment_reason, final_amount, status, due_date, paid_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', ?, 'draft', ?, NULL, ?)`
    ).run(
      uid("inv"),
      studentId,
      classId,
      billingPeriod,
      cls.billing_mode,
      calc.billableSessions,
      calc.excusedSessions,
      cls.fee_per_session,
      calc.baseAmount,
      calc.finalAmount,
      `${billingPeriod}-10`,
      new Date().toISOString()
    );
  }
  return true;
}

// ================= TUITION & VIETQR (TC1) =================

export function listTuitionInvoices(options?: { billingPeriod?: string; studentId?: string }): TuitionInvoice[] {
  const db = getDb();
  const today = getTodayIso();
  const where: string[] = [];
  const params: string[] = [];
  if (options?.billingPeriod) {
    where.push("i.billing_period = ?");
    params.push(options.billingPeriod);
  }
  if (options?.studentId) {
    where.push("i.student_id = ?");
    params.push(options.studentId);
  }
  const sql = `
    SELECT i.*, s.full_name as student_name, s.parent_token, c.name as class_name, c.yle_level
    FROM tuition_invoices i
    JOIN students s ON s.id = i.student_id
    JOIN classes c ON c.id = i.class_id
    ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY i.status = 'paid' ASC, i.billing_period DESC, i.due_date ASC, s.full_name ASC
  `;
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];

  return rows.map((r) => {
    const status = r.status as TuitionInvoice["status"];
    const dueDate = String(r.due_date);
    const overdueDays = Math.floor(
      (new Date(`${today}T00:00:00Z`).getTime() - new Date(`${dueDate}T00:00:00Z`).getTime()) / 86400000
    );
    return {
      id: String(r.id),
      studentId: String(r.student_id),
      studentName: String(r.student_name),
      classId: String(r.class_id),
      className: String(r.class_name),
      yleLevel: r.yle_level as YleLevel,
      parentToken: String(r.parent_token),
      billingPeriod: String(r.billing_period),
      billingMode: r.billing_mode as BillingMode,
      billableSessions: Number(r.billable_sessions),
      excusedSessions: Number(r.excused_sessions),
      feePerSession: Number(r.fee_per_session),
      baseAmount: Number(r.base_amount),
      adjustmentAmount: Number(r.adjustment_amount),
      adjustmentReason: String(r.adjustment_reason ?? ""),
      finalAmount: Number(r.final_amount),
      status,
      dueDate,
      paidAt: r.paid_at ? String(r.paid_at) : null,
      isOverdue: status !== "paid" && overdueDays > 10,
    };
  });
}

export function updateTuitionInvoice(input: {
  invoiceId: string;
  status?: TuitionInvoice["status"];
  adjustmentAmount?: number;
  adjustmentReason?: string;
}): TuitionInvoice {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM tuition_invoices WHERE id = ?").get(input.invoiceId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) throw new Error("Không tìm thấy phiếu học phí.");

  const currentStatus = existing.status as TuitionInvoice["status"];
  if (currentStatus === "paid") {
    if (input.adjustmentAmount !== undefined || input.adjustmentReason !== undefined) {
      throw new Error("Không thể chỉnh sửa số tiền của phiếu học phí đã đóng.");
    }
    if (input.status !== undefined && input.status !== "paid") {
      throw new Error("Phiếu học phí đã xác nhận đóng tiền không thể chuyển ngược lại trạng thái chưa đóng.");
    }
  }

  const adjAmt =
    input.adjustmentAmount !== undefined ? Math.round(input.adjustmentAmount) : Number(existing.adjustment_amount);
  const adjReason =
    input.adjustmentReason !== undefined ? input.adjustmentReason.trim() : String(existing.adjustment_reason ?? "");

  if (adjAmt !== 0 && adjReason.length === 0) {
    throw new Error("Điều chỉnh học phí thủ công bắt buộc phải có lý do rõ ràng.");
  }

  const baseAmount = Number(existing.base_amount);
  const finalAmount = Math.max(0, baseAmount + adjAmt);
  const nextStatus = input.status ?? currentStatus;
  const paidAt = nextStatus === "paid" ? String(existing.paid_at || new Date().toISOString()) : null;

  db.exec("BEGIN");
  try {
    db.prepare(
      `UPDATE tuition_invoices
       SET adjustment_amount = ?, adjustment_reason = ?, final_amount = ?, status = ?, paid_at = ?
       WHERE id = ?`
    ).run(adjAmt, adjReason, finalAmount, nextStatus, paidAt, input.invoiceId);

    // Refill session pack remaining when transitioning from unpaid -> paid
    if (currentStatus !== "paid" && nextStatus === "paid" && existing.billing_mode === "session_pack") {
      db.prepare("UPDATE students SET pack_remaining = pack_remaining + ? WHERE id = ?").run(
        Number(existing.billable_sessions),
        String(existing.student_id)
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return listTuitionInvoices().find((i) => i.id === input.invoiceId)!;
}

export function markParentReportedTransfer(parentToken: string, invoiceId: string): boolean {
  const db = getDb();
  const student = getStudentByParentToken(parentToken);
  if (!student) return false;
  const result = db
    .prepare(
      `UPDATE tuition_invoices SET status = 'pending_verify'
       WHERE id = ? AND student_id = ? AND status != 'paid'`
    )
    .run(invoiceId, student.id);
  return Number(result.changes) > 0;
}

// ================= CURRICULUM & VOCAB (TC2) =================

export function listYleUnits(level?: YleLevel): YleUnit[] {
  const db = getDb();
  const sql = `
    SELECT u.*, (SELECT COUNT(*) FROM vocab_items v WHERE v.unit_id = u.id) as vocab_count
    FROM yle_units u
    ${level ? "WHERE u.yle_level = ?" : ""}
    ORDER BY CASE u.yle_level WHEN 'starters' THEN 1 WHEN 'movers' THEN 2 ELSE 3 END, u.unit_number ASC
  `;
  const rows = (level ? db.prepare(sql).all(level) : db.prepare(sql).all()) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    yleLevel: r.yle_level as YleLevel,
    unitNumber: Number(r.unit_number),
    title: String(r.title),
    topic: String(r.topic),
    grammarFocus: String(r.grammar_focus),
    objectives: String(r.objectives ?? ""),
    vocabCount: Number(r.vocab_count ?? 0),
  }));
}

export function listUnitsWithAllVocab(): (YleUnit & { vocab: VocabItem[] })[] {
  const db = getDb();
  const units = listYleUnits();
  const allVocab = db.prepare("SELECT * FROM vocab_items ORDER BY created_at ASC").all() as Record<string, unknown>[];
  const byUnit = new Map<string, VocabItem[]>();

  for (const v of allVocab) {
    const uId = String(v.unit_id);
    const list = byUnit.get(uId) ?? [];
    list.push({
      id: String(v.id),
      unitId: uId,
      word: String(v.word),
      ipa: String(v.ipa),
      meaningVi: String(v.meaning_vi),
      exampleSentence: String(v.example_sentence),
      illustrationKey: String(v.illustration_key || "star"),
      audioUrl: v.audio_url ? String(v.audio_url) : null,
    });
    byUnit.set(uId, list);
  }

  return units.map((u) => ({ ...u, vocab: byUnit.get(u.id) ?? [] }));
}

export function getUnitWithVocab(unitId: string): { unit: YleUnit; vocab: VocabItem[] } | null {
  const db = getDb();
  const u = db.prepare("SELECT * FROM yle_units WHERE id = ?").get(unitId) as Record<string, unknown> | undefined;
  if (!u) return null;
  const vocabRows = db
    .prepare("SELECT * FROM vocab_items WHERE unit_id = ? ORDER BY created_at ASC")
    .all(unitId) as Record<string, unknown>[];

  return {
    unit: {
      id: String(u.id),
      yleLevel: u.yle_level as YleLevel,
      unitNumber: Number(u.unit_number),
      title: String(u.title),
      topic: String(u.topic),
      grammarFocus: String(u.grammar_focus),
      objectives: String(u.objectives ?? ""),
      vocabCount: vocabRows.length,
    },
    vocab: vocabRows.map((v) => ({
      id: String(v.id),
      unitId: String(v.unit_id),
      word: String(v.word),
      ipa: String(v.ipa),
      meaningVi: String(v.meaning_vi),
      exampleSentence: String(v.example_sentence),
      illustrationKey: String(v.illustration_key || "star"),
      audioUrl: v.audio_url ? String(v.audio_url) : null,
    })),
  };
}

export function createYleUnit(input: {
  yleLevel: YleLevel;
  unitNumber: number;
  title: string;
  topic: string;
  grammarFocus: string;
  objectives?: string;
}): YleUnit {
  const db = getDb();
  const id = uid("unit");
  db.prepare(
    `INSERT INTO yle_units (id, yle_level, unit_number, title, topic, grammar_focus, objectives, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.yleLevel,
    input.unitNumber,
    input.title.trim(),
    input.topic.trim(),
    input.grammarFocus.trim(),
    (input.objectives ?? "").trim(),
    new Date().toISOString()
  );
  return getUnitWithVocab(id)!.unit;
}

export function addVocabItems(
  unitId: string,
  items: { word: string; ipa: string; meaningVi: string; exampleSentence: string; illustrationKey?: string }[]
): number {
  const db = getDb();
  const exists = db.prepare("SELECT 1 FROM yle_units WHERE id = ?").get(unitId);
  if (!exists) throw new Error("Không tìm thấy Unit giáo trình.");

  const nowIso = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT INTO vocab_items (id, unit_id, word, ipa, meaning_vi, example_sentence, illustration_key, audio_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`
  );
  let count = 0;
  db.exec("BEGIN");
  try {
    for (const item of items) {
      if (!item.word.trim()) continue;
      stmt.run(
        uid("v"),
        unitId,
        item.word.trim(),
        item.ipa.trim() || "/.../",
        item.meaningVi.trim(),
        item.exampleSentence.trim() || `Look at the ${item.word.trim()}.`,
        item.illustrationKey?.trim() || item.word.trim().toLowerCase(),
        nowIso
      );
      count++;
    }
    db.exec("COMMIT");
    return count;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// ================= PRACTICE & SPEAKING (TC3) =================

export function recordPracticeLog(input: {
  studentId: string;
  unitId: string;
  gameType: PracticeLog["gameType"];
  scorePercent: number;
  missedWords: string[];
}): { starsEarned: number; totalStars: number } {
  const db = getDb();
  const score = Math.max(0, Math.min(100, Math.round(input.scorePercent)));
  const starsEarned = score >= 90 ? 4 : score >= 70 ? 3 : score >= 50 ? 2 : 1;

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO practice_logs (id, student_id, unit_id, game_type, score_percent, missed_words_json, stars_earned, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      uid("pr"),
      input.studentId,
      input.unitId,
      input.gameType,
      score,
      JSON.stringify(input.missedWords.slice(0, 20)),
      starsEarned,
      new Date().toISOString()
    );
    db.prepare("UPDATE students SET total_stars = total_stars + ? WHERE id = ?").run(starsEarned, input.studentId);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const row = db.prepare("SELECT total_stars FROM students WHERE id = ?").get(input.studentId) as {
    total_stars: number;
  };
  return { starsEarned, totalStars: row.total_stars };
}

export function createSpeakingSubmission(input: {
  studentId: string;
  unitId: string;
  promptText: string;
  audioDataUrl: string | null;
  durationSeconds: number;
}): SpeakingSubmission {
  const db = getDb();
  const id = uid("spk");
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO speaking_submissions (id, student_id, unit_id, prompt_text, audio_data_url, duration_seconds, teacher_stars, teacher_feedback, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, '', ?)`
  ).run(
    id,
    input.studentId,
    input.unitId,
    input.promptText.trim(),
    input.audioDataUrl,
    Math.min(30, Math.max(1, Math.round(input.durationSeconds))),
    nowIso
  );
  return listSpeakingSubmissions().find((s) => s.id === id)!;
}

export function listSpeakingSubmissions(studentId?: string): SpeakingSubmission[] {
  const db = getDb();
  const sql = `
    SELECT sp.*, s.full_name as student_name, u.title as unit_title
    FROM speaking_submissions sp
    JOIN students s ON s.id = sp.student_id
    JOIN yle_units u ON u.id = sp.unit_id
    ${studentId ? "WHERE sp.student_id = ?" : ""}
    ORDER BY sp.created_at DESC
    LIMIT 40
  `;
  const rows = (studentId ? db.prepare(sql).all(studentId) : db.prepare(sql).all()) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    studentId: String(r.student_id),
    studentName: String(r.student_name),
    unitId: String(r.unit_id),
    unitTitle: String(r.unit_title),
    promptText: String(r.prompt_text),
    audioDataUrl: r.audio_data_url ? String(r.audio_data_url) : null,
    durationSeconds: Number(r.duration_seconds),
    teacherStars: r.teacher_stars !== null ? Number(r.teacher_stars) : null,
    teacherFeedback: String(r.teacher_feedback ?? ""),
    createdAt: String(r.created_at),
  }));
}

export function gradeSpeakingSubmission(id: string, stars: number, feedback: string): void {
  const db = getDb();
  const clamped = Math.max(1, Math.min(5, Math.round(stars)));

  db.exec("BEGIN");
  try {
    const existing = db.prepare("SELECT student_id, teacher_stars FROM speaking_submissions WHERE id = ?").get(id) as
      | { student_id: string; teacher_stars: number | null }
      | undefined;
    if (!existing) throw new Error("Không tìm thấy bài ghi âm Speaking.");

    const starDelta = clamped - (existing.teacher_stars ?? 0);
    db.prepare("UPDATE speaking_submissions SET teacher_stars = ?, teacher_feedback = ? WHERE id = ?").run(
      clamped,
      feedback.trim(),
      id
    );
    if (starDelta !== 0) {
      db.prepare("UPDATE students SET total_stars = MAX(0, total_stars + ?) WHERE id = ?").run(
        starDelta,
        existing.student_id
      );
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function cleanupOldSpeakingAudio(retentionDays = 60): number {
  const db = getDb();
  const cutoff = new Date(Date.now() - retentionDays * 86400000).toISOString();
  const res = db
    .prepare("UPDATE speaking_submissions SET audio_data_url = NULL WHERE created_at < ? AND audio_data_url IS NOT NULL")
    .run(cutoff);
  return Number(res.changes);
}

// ================= MOCK EXAMS 15 SHIELDS (TC2) =================

export function listMockExams(studentId?: string): MockExamResult[] {
  const db = getDb();
  const sql = `
    SELECT m.*, s.full_name as student_name
    FROM mock_exam_results m
    JOIN students s ON s.id = m.student_id
    ${studentId ? "WHERE m.student_id = ?" : ""}
    ORDER BY m.exam_date DESC, m.created_at DESC
  `;
  const rows = (studentId ? db.prepare(sql).all(studentId) : db.prepare(sql).all()) as Record<string, unknown>[];
  return rows.map((r) => {
    const l = Number(r.listening_shields);
    const rw = Number(r.rw_shields);
    const sp = Number(r.speaking_shields);
    return {
      id: String(r.id),
      studentId: String(r.student_id),
      studentName: String(r.student_name),
      yleLevel: r.yle_level as YleLevel,
      examTitle: String(r.exam_title),
      examDate: String(r.exam_date),
      listeningScore: Number(r.listening_score),
      rwScore: Number(r.rw_score),
      listeningShields: l,
      rwShields: rw,
      speakingShields: sp,
      totalShields: l + rw + sp,
      teacherSummary: String(r.teacher_summary ?? ""),
    };
  });
}

export function createMockExamResult(input: {
  studentId: string;
  yleLevel: YleLevel;
  examTitle: string;
  examDate: string;
  listeningScore: number;
  rwScore: number;
  listeningShields: number;
  rwShields: number;
  speakingShields: number;
  teacherSummary: string;
}): MockExamResult {
  const db = getDb();
  const stuExists = db.prepare("SELECT 1 FROM students WHERE id = ?").get(input.studentId);
  if (!stuExists) throw new Error("Không tìm thấy học sinh.");

  const id = uid("ex");
  db.prepare(
    `INSERT INTO mock_exam_results (
      id, student_id, yle_level, exam_title, exam_date, listening_score, rw_score,
      listening_shields, rw_shields, speaking_shields, teacher_summary, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.studentId,
    input.yleLevel,
    input.examTitle.trim(),
    input.examDate || getTodayIso(),
    Math.max(0, Math.min(100, Math.round(input.listeningScore))),
    Math.max(0, Math.min(100, Math.round(input.rwScore))),
    clampShield(input.listeningShields),
    clampShield(input.rwShields),
    clampShield(input.speakingShields),
    input.teacherSummary.trim(),
    new Date().toISOString()
  );
  return listMockExams(input.studentId).find((e) => e.id === id)!;
}

// ================= STUDENT & PARENT PORTAL AGGREGATORS =================

export function getStudentProfileDetail(studentId: string, options?: { redactParentToken?: boolean }) {
  const db = getDb();
  const student = getStudentById(studentId, false, { redactParentToken: options?.redactParentToken });
  if (!student) return null;

  const recentAttendance = db
    .prepare(
      `SELECT a.*, s.session_date, u.title as unit_title, s.unit_id, s.homework_assigned
       FROM attendance_records a
       JOIN sessions s ON s.id = a.session_id
       LEFT JOIN yle_units u ON u.id = s.unit_id
       WHERE a.student_id = ?
       ORDER BY s.session_date DESC
       LIMIT 10`
    )
    .all(studentId) as Record<string, unknown>[];

  const practiceLogs = db
    .prepare(
      `SELECT p.*, u.title as unit_title
       FROM practice_logs p
       JOIN yle_units u ON u.id = p.unit_id
       WHERE p.student_id = ?
       ORDER BY p.completed_at DESC
       LIMIT 15`
    )
    .all(studentId) as Record<string, unknown>[];

  const exams = listMockExams(studentId);
  const invoices = options?.redactParentToken ? [] : listTuitionInvoices({ studentId });
  const speaking = listSpeakingSubmissions(studentId);

  const missedSet = new Set<string>();
  for (const p of practiceLogs) {
    for (const w of safeJsonArray(p.missed_words_json)) missedSet.add(w);
  }

  return {
    student,
    recentAttendance: recentAttendance.map((r) => ({
      id: String(r.id),
      sessionDate: String(r.session_date),
      unitId: r.unit_id ? String(r.unit_id) : null,
      unitTitle: r.unit_title ? String(r.unit_title) : "Buổi học YLE",
      homeworkAssigned: Boolean(r.homework_assigned),
      status: r.status as AttendanceStatus,
      quickTags: safeJsonArray(r.quick_tags_json),
      customNote: String(r.custom_note ?? ""),
      sessionStars: Number(r.session_stars ?? 0),
    })),
    practiceLogs: practiceLogs.map((p) => ({
      id: String(p.id),
      unitId: String(p.unit_id),
      unitTitle: String(p.unit_title),
      gameType: p.game_type as PracticeLog["gameType"],
      scorePercent: Number(p.score_percent),
      missedWords: safeJsonArray(p.missed_words_json),
      starsEarned: Number(p.stars_earned),
      completedAt: String(p.completed_at),
    })),
    missedWords: [...missedSet],
    exams,
    invoices,
    speaking,
  };
}

export function getParentPortalData(parentToken: string, recordView = true) {
  const student = getStudentByParentToken(parentToken);
  if (!student) return null;

  if (recordView) {
    const db = getDb();
    // Deduplicate view logs per student within the last 6 hours to prevent refresh/crawler inflation
    const cutoff = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
    const recent = db
      .prepare("SELECT 1 FROM parent_views WHERE student_id = ? AND viewed_at > ? LIMIT 1")
      .get(student.id, cutoff);
    if (!recent) {
      db.prepare("INSERT INTO parent_views (id, student_id, viewed_at) VALUES (?, ?, ?)").run(
        uid("pv"),
        student.id,
        new Date().toISOString()
      );
    }
  }

  const detail = getStudentProfileDetail(student.id)!;
  const settings = getAppSettings();
  const latestUnitId = detail.recentAttendance[0]?.unitId;
  const latestUnit = latestUnitId ? getUnitWithVocab(latestUnitId) : null;

  return {
    ...detail,
    settings,
    latestUnit,
  };
}

export function getStudentActiveMission(studentId: string) {
  const db = getDb();
  const student = getStudentById(studentId);
  if (!student) return null;

  const ses = student.classId
    ? (db
        .prepare(
          `SELECT unit_id FROM sessions
           WHERE class_id = ? AND unit_id IS NOT NULL AND cancelled_at IS NULL AND session_type != 'holiday' AND session_date <= ?
           ORDER BY homework_assigned DESC, session_date DESC, start_minute DESC, id DESC LIMIT 1`
        )
        .get(student.classId, getTodayIso()) as { unit_id: string } | undefined)
    : undefined;

  const unitId =
    ses?.unit_id ??
    (
      db
        .prepare("SELECT id FROM yle_units WHERE yle_level = ? ORDER BY unit_number ASC LIMIT 1")
        .get(student.yleLevel) as { id: string } | undefined
    )?.id;

  const activeUnit = unitId ? getUnitWithVocab(unitId) : null;
  const allLevelUnits = listYleUnits(student.yleLevel);
  const completedCount = (
    db.prepare("SELECT COUNT(*) as c FROM practice_logs WHERE student_id = ?").get(studentId) as { c: number }
  ).c;

  return {
    student,
    activeUnit,
    allLevelUnits,
    completedMissions: completedCount,
  };
}

// ================= 8-KPI TRAFFIC-LIGHT DASHBOARD (TC4 / SHEET 3 PART B) =================

export function getDashboardSnapshot(options?: { includeFinancials?: boolean }): DashboardSnapshot {
  const includeFinancials = options?.includeFinancials ?? true;
  const db = getDb();
  const settings = getAppSettings();
  const classes = listClasses({ redactFinancials: !includeFinancials }).filter((c) => c.status === "active");
  const students = listStudents(undefined, { redactParentToken: !includeFinancials }).filter((s) => s.status === "active");
  const invoices = includeFinancials ? listTuitionInvoices() : [];
  const allExams = listMockExams();

  // Keep only latest mock exam per active student for KPI #7
  const activeStudentIds = new Set(students.map((s) => s.id));
  const latestExamByStudent = new Map<string, MockExamResult>();
  for (const ex of allExams) {
    if (activeStudentIds.has(ex.studentId) && !latestExamByStudent.has(ex.studentId)) {
      latestExamByStudent.set(ex.studentId, ex);
    }
  }
  const latestExams = [...latestExamByStudent.values()];

  const attStats = db
    .prepare(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN a.status IN ('present', 'makeup') THEN 1 ELSE 0 END) as present_cnt
       FROM attendance_records a
       JOIN students st ON st.id = a.student_id
       WHERE st.status = 'active'`
    )
    .get() as { total: number; present_cnt: number };
  const attRate = attStats.total > 0 ? Math.round((attStats.present_cnt / attStats.total) * 100) : 100;

  const consecutiveAbsentStudents: StudentRecord[] = [];
  for (const st of students) {
    const lastTwo = db
      .prepare(
        `SELECT a.status FROM attendance_records a
         JOIN sessions s ON s.id = a.session_id
         WHERE a.student_id = ?
         ORDER BY s.session_date DESC LIMIT 2`
      )
      .all(st.id) as { status: AttendanceStatus }[];
    if (
      lastTwo.length === 2 &&
      lastTwo.every((r) => r.status === "excused" || r.status === "unexcused")
    ) {
      consecutiveAbsentStudents.push(st);
    }
  }

  const paidInvoices = invoices.filter((i) => i.status === "paid");
  const overdueInvoices = invoices.filter((i) => i.isOverdue);
  const makeupBacklogStudents = students.filter((s) => s.makeupCredits > 3);
  const tuitionPaidRate = invoices.length > 0 ? Math.round((paidInvoices.length / invoices.length) * 100) : 100;

  const totalPlanned = classes.reduce((acc, c) => acc + c.plannedUnits, 0);
  const totalCompleted = classes.reduce((acc, c) => acc + c.completedUnits, 0);
  const curriculumPct = totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;

  const practiceAvg = db
    .prepare(
      `SELECT AVG(p.score_percent) as avg_score
       FROM practice_logs p JOIN students st ON st.id = p.student_id
       WHERE st.status = 'active'`
    )
    .get() as { avg_score: number | null };
  const masteryRate = Math.round(practiceAvg.avg_score ?? 85);

  const completedStuCnt = (
    db
      .prepare(
        `SELECT COUNT(DISTINCT p.student_id) as c
         FROM practice_logs p JOIN students st ON st.id = p.student_id
         WHERE st.status = 'active'`
      )
      .get() as { c: number }
  ).c;
  const homeworkRate = students.length > 0 ? Math.min(100, Math.round((completedStuCnt / students.length) * 100)) : 0;

  const viewedParentsCnt = (
    db
      .prepare(
        `SELECT COUNT(DISTINCT pv.student_id) as c
         FROM parent_views pv JOIN students st ON st.id = pv.student_id
         WHERE st.status = 'active'`
      )
      .get() as { c: number }
  ).c;
  const parentOpenRate = students.length > 0 ? Math.min(100, Math.round((viewedParentsCnt / students.length) * 100)) : 0;

  const avgShields =
    latestExams.length > 0
      ? Number((latestExams.reduce((sum, e) => sum + e.totalShields, 0) / latestExams.length).toFixed(1))
      : 0;
  const weakShieldExams = latestExams.filter(
    (e) => evaluateShields(e.listeningShields, e.rwShields, e.speakingShields, e.yleLevel).status === "red"
  );

  const backupHealthy = Boolean(
    settings.lastBackupAt &&
      Date.now() - new Date(settings.lastBackupAt).getTime() <= 7 * 86400 * 1000
  );

  const kpis: DashboardKpiItem[] = [
    {
      id: "kpi-attendance",
      index: 1,
      pillar: "TC1",
      label: "Tỷ lệ chuyên cần tuần",
      valueDisplay: `${attRate}%`,
      targetDisplay: "Chuẩn Xanh: ≥ 90%",
      status: attRate >= 90 && consecutiveAbsentStudents.length === 0 ? "green" : "red",
      progressPercent: attRate,
      detail:
        consecutiveAbsentStudents.length > 0
          ? `${consecutiveAbsentStudents.length} bé nghỉ ≥ 2 buổi liền`
          : "Các lớp đi học đều đặn",
    },
    ...(includeFinancials
      ? [
          {
            id: "kpi-tuition",
            index: 2,
            pillar: "TC1" as const,
            label: "Thu học phí & Tồn bù",
            valueDisplay: `${paidInvoices.length}/${invoices.length} phiếu`,
            targetDisplay: "0 quá hạn · ≤ 3 buổi bù",
            status: (overdueInvoices.length === 0 && makeupBacklogStudents.length === 0 ? "green" : "red") as
              | "green"
              | "red",
            progressPercent: tuitionPaidRate,
            detail: `${overdueInvoices.length} quá hạn > 10 ngày · ${makeupBacklogStudents.length} tồn > 3 buổi bù`,
          },
        ]
      : []),
    {
      id: "kpi-curriculum",
      index: 3,
      pillar: "TC2",
      label: "Tiến độ giáo trình YLE",
      valueDisplay: `${totalCompleted}/${totalPlanned} Unit`,
      targetDisplay: "Chuẩn Xanh: ≥ 25% lộ trình",
      status: curriculumPct >= 25 ? "green" : "red",
      progressPercent: curriculumPct,
      detail: `${classes.length} lớp Starters · Movers · Flyers`,
    },
    {
      id: "kpi-mastery",
      index: 4,
      pillar: "TC2",
      label: "Nắm vững từ & cấu trúc",
      valueDisplay: `${masteryRate}%`,
      targetDisplay: "Chuẩn Xanh: ≥ 80%",
      status: masteryRate >= 80 ? "green" : "red",
      progressPercent: masteryRate,
      detail: "Điểm TB mini-quiz cuối Unit",
    },
    {
      id: "kpi-homework",
      index: 5,
      pillar: "TC3",
      label: "Hoàn thành bài ở nhà",
      valueDisplay: `${homeworkRate}%`,
      targetDisplay: "Chuẩn Xanh: ≥ 85%",
      status: homeworkRate >= 85 ? "green" : "red",
      progressPercent: homeworkRate,
      detail: `${completedStuCnt}/${students.length} bé đã luyện tuần này`,
    },
    {
      id: "kpi-parent-open",
      index: 6,
      pillar: "TC3",
      label: "Phụ huynh mở phiếu",
      valueDisplay: `${parentOpenRate}%`,
      targetDisplay: "Chuẩn Xanh: ≥ 90%",
      status: parentOpenRate >= 90 ? "green" : "red",
      progressPercent: parentOpenRate,
      detail: `${viewedParentsCnt}/${students.length} phụ huynh đã xem`,
    },
    {
      id: "kpi-shields",
      index: 7,
      pillar: "TC2-3",
      label: "Điểm khiên thi thử YLE",
      valueDisplay: `${avgShields} / 15`,
      targetDisplay: "Chuẩn: ≥ 12/15 · Không ≤ 2",
      status: avgShields >= 12 && weakShieldExams.length === 0 ? "green" : "red",
      progressPercent: Math.round((avgShields / 15) * 100),
      detail:
        weakShieldExams.length > 0
          ? `${weakShieldExams.length} bé có kỹ năng ≤ 2 khiên`
          : "Sẵn sàng thi Cambridge YLE",
    },
    {
      id: "kpi-system",
      index: 8,
      pillar: "TC4",
      label: "Vận hành & Backup CSDL",
      valueDisplay: backupHealthy ? "Xanh 100%" : "Cần sao lưu",
      targetDisplay: "Backup trong 7 ngày gần nhất",
      status: backupHealthy ? "green" : "red",
      progressPercent: backupHealthy ? 100 : 20,
      detail: settings.lastBackupAt
        ? `Backup gần nhất: ${settings.lastBackupAt.slice(0, 10)}`
        : "Cần bấm sao lưu trong Cài đặt",
    },
  ];

  const alerts: ActionAlert[] = [];

  for (const st of consecutiveAbsentStudents) {
    alerts.push({
      id: `al-abs-${st.id}`,
      severity: "red",
      category: "attendance",
      title: `${st.fullName} (${st.className ?? "YLE"}) nghỉ ≥ 2 buổi liên tiếp`,
      description: "Cần nhắn hỏi thăm sức khỏe bé và thống nhất lịch học bù với phụ huynh.",
      actionLabel: "Copy tin hỏi thăm",
      copyMessage: `Chào ${st.parentName}, ${settings.teacherDisplayName} thấy bé ${st.fullName} nghỉ 2 buổi liền nên nhắn hỏi thăm sức khỏe của con ạ. Khi nào con đỡ mệt, gia đình nhắn cô xếp lịch học bù cho con nhé!`,
    });
  }

  if (includeFinancials) {
    for (const inv of overdueInvoices) {
      alerts.push({
        id: `al-tuition-${inv.id}`,
        severity: "red",
        category: "tuition",
        title: `Học phí quá hạn > 10 ngày: ${inv.studentName}`,
        description: `Phiếu kỳ ${inv.billingPeriod} (${inv.finalAmount.toLocaleString("vi-VN")}đ) đến hạn ${inv.dueDate}.`,
        actionLabel: "Mở phiếu VietQR",
        actionHref: "/tuition",
      });
    }
  }

  for (const st of makeupBacklogStudents) {
    alerts.push({
      id: `al-makeup-${st.id}`,
      severity: "amber",
      category: "makeup",
      title: `${st.fullName} tồn ${st.makeupCredits} buổi chờ học bù`,
      description: "Vượt ngưỡng 3 buổi bù tồn — nên xếp ca kèm riêng hoặc ghép lớp phù hợp.",
      actionLabel: "Xem hồ sơ bé",
      actionHref: `/classes/students/${st.id}`,
    });
  }

  for (const ex of weakShieldExams) {
    alerts.push({
      id: `al-shield-${ex.id}`,
      severity: "red",
      category: "shields",
      title: `${ex.studentName} đạt ${ex.totalShields}/15 khiên (${ex.examTitle})`,
      description: "Có kỹ năng ≤ 2 khiên — cần ôn bổ trợ chuyên sâu trước đợt thi tới.",
      actionLabel: "Xem phiếu điểm",
      actionHref: "/exams",
    });
  }

  const topMissedWords = getGlobalTopMissedWords(6);
  const monthlyRevenueCollected = includeFinancials
    ? paidInvoices.reduce((sum, i) => sum + i.finalAmount, 0)
    : 0;
  const monthlyRevenuePending = includeFinancials
    ? invoices.filter((i) => i.status !== "paid").reduce((sum, i) => sum + i.finalAmount, 0)
    : 0;

  return {
    kpis,
    alerts,
    topMissedWords,
    summaryCounts: {
      activeClasses: classes.length,
      activeStudents: students.length,
      monthlyRevenueCollected,
      monthlyRevenuePending,
    },
  };
}
