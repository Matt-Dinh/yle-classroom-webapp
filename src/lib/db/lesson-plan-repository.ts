import { randomUUID } from "node:crypto";
import type { LessonFilters, LessonInput, LessonPlan } from "../lesson-plans";
import { worksheetSchema } from "../worksheet";
import { getDb } from "./connection";

type LessonSummary = Pick<LessonPlan, "id" | "title" | "topic" | "program" | "classId" | "plannedDate" | "updatedAt"> & {
  yleLevel: Extract<LessonInput, { program: "cambridge_yle" }>["yleLevel"] | null;
  grade: number | null;
  className: string | null;
  documentName: string | null;
};
type LessonRow = Omit<LessonSummary, "className"> & Pick<LessonPlan, "objectives" | "outline" | "activities" | "notes" | "durationMinutes" | "revision" | "createdAt"> & {
  unitId: string | null;
  unitLabel: string | null;
  worksheetJson: string;
};

export class LessonPlanError extends Error {
  constructor(message: string, readonly status: 400 | 404 | 409) {
    super(message);
  }
}

export function listLessonPlans(filters: LessonFilters = {}): LessonSummary[] {
  const conditions: string[] = [];
  const values: (string | number)[] = [];
  for (const [column, value] of [
    ["program", filters.program], ["yle_level", filters.yleLevel], ["grade", filters.grade],
    ["class_id", filters.classId], ["planned_date", filters.plannedDate],
  ] as const) {
    if (value !== undefined) {
      conditions.push(`l.${column} = ?`);
      values.push(value);
    }
  }
  const rows = getDb().prepare(`
    SELECT l.id, l.title, l.topic, l.program, l.yle_level AS yleLevel, l.grade, l.class_id AS classId,
           c.name AS className, l.planned_date AS plannedDate, l.updated_at AS updatedAt, d.filename AS documentName
    FROM lesson_plans l LEFT JOIN classes c ON c.id = l.class_id
    LEFT JOIN lesson_documents d ON d.lesson_id = l.id
    ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
    ORDER BY l.updated_at DESC, l.rowid DESC
  `).all(...values) as unknown as LessonSummary[];

  // SQLite's built-in case folding is ASCII-only. The metadata filters keep this search scoped.
  const query = filters.q?.normalize().toLocaleLowerCase("vi");
  return query ? rows.filter(({ title, topic }) =>
    [title, topic].some((text) => text.normalize().toLocaleLowerCase("vi").includes(query))
  ) : rows;
}

export function getLessonPlan(id: string): LessonPlan | null {
  const row = getDb().prepare(`
    SELECT id, title, program, yle_level AS yleLevel, grade, unit_id AS unitId, unit_label AS unitLabel,
           topic, objectives, outline, activities, notes, duration_minutes AS durationMinutes,
           class_id AS classId, planned_date AS plannedDate, revision, created_at AS createdAt, updated_at AS updatedAt,
           worksheet_json AS worksheetJson, d.filename AS documentName
    FROM lesson_plans l LEFT JOIN lesson_documents d ON d.lesson_id = l.id WHERE l.id = ?
  `).get(id) as LessonRow | undefined;
  if (!row) return null;
  const { program, yleLevel, grade, unitId, unitLabel, worksheetJson, ...fields } = row;
  const worksheet = worksheetSchema.parse(JSON.parse(worksheetJson));
  return program === "cambridge_yle"
    ? { ...fields, program, yleLevel: yleLevel!, unitId, worksheet }
    : { ...fields, program, grade: grade!, unitLabel: unitLabel!, worksheet };
}

function requireLessonPlan(id: string): LessonPlan {
  const lesson = getLessonPlan(id);
  if (!lesson) throw new LessonPlanError("Không tìm thấy giáo án.", 404);
  return lesson;
}

function lessonValues(input: LessonInput) {
  const db = getDb();
  if (input.classId && !db.prepare("SELECT id FROM classes WHERE id = ?").get(input.classId)) {
    throw new LessonPlanError("Lớp đã chọn không tồn tại.", 400);
  }
  const cambridge = input.program === "cambridge_yle";
  if (cambridge && input.unitId && !db.prepare("SELECT id FROM yle_units WHERE id = ? AND yle_level = ?").get(input.unitId, input.yleLevel)) {
    throw new LessonPlanError("Unit đã chọn không thuộc cấp YLE này.", 400);
  }
  return [
    input.title, input.program, cambridge ? input.yleLevel : null, cambridge ? null : input.grade,
    cambridge ? input.unitId : null, cambridge ? null : input.unitLabel, input.topic,
    input.objectives, input.outline, input.activities, input.notes, input.durationMinutes, input.classId, input.plannedDate,
  ];
}

export function createLessonPlan(input: LessonInput): LessonPlan {
  const id = randomUUID();
  const now = new Date().toISOString();
  getDb().prepare(`
    INSERT INTO lesson_plans (id, title, program, yle_level, grade, unit_id, unit_label, topic, objectives,
      outline, activities, notes, duration_minutes, class_id, planned_date, worksheet_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, ...lessonValues(input), JSON.stringify(input.worksheet ?? {}), now, now);
  return requireLessonPlan(id);
}

export function updateLessonPlan(id: string, input: LessonInput, revision: number): LessonPlan {
  const current = requireLessonPlan(id);
  const conflict = "Giáo án đã được cập nhật ở nơi khác. Nội dung bạn đang soạn vẫn còn trong biểu mẫu.";
  if (current.revision !== revision) throw new LessonPlanError(conflict, 409);
  const result = getDb().prepare(`
    UPDATE lesson_plans SET title = ?, program = ?, yle_level = ?, grade = ?, unit_id = ?, unit_label = ?,
      topic = ?, objectives = ?, outline = ?, activities = ?, notes = ?, duration_minutes = ?, class_id = ?,
      planned_date = ?, worksheet_json = COALESCE(?, worksheet_json), updated_at = ?, revision = revision + 1
    WHERE id = ? AND revision = ?
  `).run(...lessonValues(input), input.worksheet ? JSON.stringify(input.worksheet) : null, new Date().toISOString(), id, revision);
  if (!result.changes) throw new LessonPlanError(conflict, 409);
  return requireLessonPlan(id);
}

function transaction<T>(write: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = write();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function createDocumentLesson(input: LessonInput, filename: string, bytes: Uint8Array) {
  return transaction(() => {
    const { id } = createLessonPlan(input);
    getDb().prepare("INSERT INTO lesson_documents (lesson_id, filename, original) VALUES (?, ?, ?)").run(id, filename, bytes);
    return requireLessonPlan(id);
  });
}

export function getLessonDocument(id: string, original: boolean) {
  return getDb().prepare(`
    SELECT filename, CASE WHEN ? THEN original ELSE COALESCE(edited, original) END AS bytes
    FROM lesson_documents WHERE lesson_id = ?
  `).get(Number(original), id) as { filename: string; bytes: Uint8Array } | undefined;
}

export function saveWordDocument(id: string, revision: number, bytes: Uint8Array) {
  return transaction(() => {
    const lesson = requireLessonPlan(id);
    if (!lesson.documentName?.toLowerCase().endsWith(".docx")) {
      throw new LessonPlanError("Giáo án này không có tệp Word.", 400);
    }
    if (lesson.revision !== revision) {
      throw new LessonPlanError("Giáo án đã thay đổi ở nơi khác. Hãy tải bản đang sửa về máy trước khi mở lại.", 409);
    }
    getDb().prepare("UPDATE lesson_documents SET edited = ? WHERE lesson_id = ?").run(bytes, id);
    getDb().prepare("UPDATE lesson_plans SET revision = revision + 1, updated_at = ? WHERE id = ?")
      .run(new Date().toISOString(), id);
    return requireLessonPlan(id);
  });
}

export function duplicateLessonPlan(id: string): LessonPlan {
  return transaction(() => copyLesson(id));
}

function copyLesson(id: string): LessonPlan {
  const copyId = randomUUID();
  const now = new Date().toISOString();
  const result = getDb().prepare(`
    INSERT INTO lesson_plans (id, title, program, yle_level, grade, unit_id, unit_label, topic, objectives,
      outline, activities, notes, duration_minutes, worksheet_json, created_at, updated_at)
    SELECT ?, title, program, yle_level, grade, unit_id, unit_label, topic, objectives,
      outline, activities, notes, duration_minutes, worksheet_json, ?, ?
    FROM lesson_plans WHERE id = ?
  `).run(copyId, now, now, id);
  if (!result.changes) throw new LessonPlanError("Không tìm thấy giáo án.", 404);
  getDb().prepare(`
    INSERT INTO lesson_documents (lesson_id, filename, original, edited)
    SELECT ?, filename, original, edited FROM lesson_documents WHERE lesson_id = ?
  `).run(copyId, id);
  return requireLessonPlan(copyId);
}
