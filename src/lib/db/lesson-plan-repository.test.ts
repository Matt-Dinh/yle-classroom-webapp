import { mkdtempSync, rmdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LessonInput } from "../lesson-plans";
import { getDb, resetDbForTests } from "./connection";
import {
  createLessonPlan,
  duplicateLessonPlan,
  getLessonPlan,
  listLessonPlans,
  updateLessonPlan,
} from "./lesson-plan-repository";

const cambridge = {
  program: "cambridge_yle",
  yleLevel: "starters",
  unitId: "unit-st-04",
  title: "Ôn từ vựng động vật",
  topic: "Động vật",
  objectives: "Gọi tên sáu con vật.",
  outline: "Khởi động bằng tranh.\nLuyện nói theo cặp.",
  activities: "Đoán con vật.",
  notes: "Chuẩn bị tranh cả lớp.",
  durationMinutes: 45,
  classId: null,
  plannedDate: null,
} satisfies LessonInput;

const globalSuccess = {
  program: "global_success",
  grade: 4,
  unitLabel: "Unit 2 — Time and daily routines",
  title: "Hỏi giờ và hoạt động hằng ngày",
  topic: "Thời gian",
  objectives: "Hỏi và trả lời về giờ giấc.",
  outline: "Ôn giờ đúng.\nTập hỏi về giờ đến trường.",
  activities: "Hỏi đáp theo cặp.",
  notes: "Mang đồng hồ giấy.",
  durationMinutes: 35,
  classId: "cls-starters-01",
  plannedDate: "2099-10-20",
} satisfies LessonInput;

describe("Kho giáo án SQLite", () => {
  beforeEach(() => {
    resetDbForTests();
    vi.stubEnv("SQLITE_DB_PATH", ":memory:");
  });

  afterEach(() => {
    resetDbForTests();
    vi.unstubAllEnvs();
  });

  it("lưu và chỉnh sửa nội dung có dấu của cả hai chương trình", () => {
    const template = createLessonPlan(cambridge);
    const planned = createLessonPlan(globalSuccess);

    expect(getLessonPlan(template.id)).toMatchObject(cambridge);
    expect(getLessonPlan(planned.id)).toMatchObject(globalSuccess);

    const changed = { ...globalSuccess, outline: "Ôn giờ đúng.\nLuyện mẫu câu What time …?" };
    const saved = updateLessonPlan(planned.id, changed, planned.revision);

    expect(saved.revision).toBe(planned.revision + 1);
    expect(getLessonPlan(planned.id)).toMatchObject(changed);
  });

  it("lọc kết hợp theo chương trình, khối hoặc cấp, chủ đề, lớp và ngày mà không tạo buổi học", () => {
    const target = createLessonPlan(globalSuccess);
    const sameDay = createLessonPlan({ ...globalSuccess, title: "Bài tiếp theo", topic: "Môi trường" });
    createLessonPlan({ ...globalSuccess, plannedDate: "2099-10-21" });
    createLessonPlan({ ...globalSuccess, classId: "cls-movers-02" });
    createLessonPlan({ ...globalSuccess, grade: 5 });
    const template = createLessonPlan(cambridge);

    const sessionFilters = { classId: "cls-starters-01", plannedDate: "2099-10-20" };
    expect(listLessonPlans(sessionFilters).map(({ id }) => id)).toEqual(
      expect.arrayContaining([target.id, sameDay.id])
    );
    expect(listLessonPlans({ ...sessionFilters, program: "global_success", grade: 4, q: "THỜI GIAN" }))
      .toEqual([expect.objectContaining({ id: target.id })]);
    expect(listLessonPlans({ program: "cambridge_yle", yleLevel: "starters", q: "ÔN TỪ VỰNG" }))
      .toEqual([expect.objectContaining({ id: template.id })]);
    expect(listLessonPlans({ program: "cambridge_yle", yleLevel: "flyers" })).toEqual([]);
    expect(getDb().prepare("SELECT id FROM sessions WHERE session_date = ?").all(sessionFilters.plannedDate))
      .toEqual([]);
  });

  it("tạo bản sao độc lập và giữ thông tin buổi học gốc khi gắn bản sao sang buổi khác", () => {
    const original = createLessonPlan(globalSuccess);
    const duplicate = duplicateLessonPlan(original.id);

    expect(duplicate.id).not.toBe(original.id);
    expect(duplicate).toMatchObject({
      outline: original.outline, classId: null, plannedDate: null,
    });

    const reworked = {
      ...globalSuccess,
      outline: "Luyện lại nội dung cho lớp khác.",
      classId: "cls-movers-02",
      plannedDate: "2099-10-27",
    };
    updateLessonPlan(duplicate.id, reworked, duplicate.revision);
    expect(getLessonPlan(duplicate.id)).toMatchObject(reworked);
    expect(getLessonPlan(original.id)).toEqual(original);
  });

  it("báo xung đột phiên bản mà không ghi đè lần lưu mới hơn", () => {
    const opened = createLessonPlan(cambridge);
    const saved = updateLessonPlan(opened.id, { ...cambridge, notes: "Tab đầu đã lưu." }, opened.revision);

    expect(() => updateLessonPlan(opened.id, { ...cambridge, notes: "Tab cũ." }, opened.revision))
      .toThrow(expect.objectContaining({ status: 409 }));
    expect(getLessonPlan(opened.id)).toEqual(saved);
  });

  it("từ chối Unit khác cấp và lớp không tồn tại", () => {
    expect(() => createLessonPlan({ ...cambridge, unitId: "unit-fl-02" }))
      .toThrow(expect.objectContaining({ status: 400 }));
    expect(() => createLessonPlan({ ...globalSuccess, classId: "cls-missing" }))
      .toThrow(expect.objectContaining({ status: 400 }));
    expect(listLessonPlans()).toEqual([]);
  });

  it("mở cơ sở dữ liệu cũ mà giữ nguyên lớp, Unit, điểm danh và hóa đơn", () => {
    const directory = mkdtempSync(join(tmpdir(), "yle-lessons-"));
    const dbPath = join(directory, "previous.sqlite");
    vi.stubEnv("SQLITE_DB_PATH", dbPath);

    try {
      const oldDb = getDb();
      oldDb.exec("DROP TABLE lesson_plans");
      oldDb.prepare("UPDATE classes SET name = ? WHERE id = ?").run("Lớp đã sửa", "cls-starters-01");
      const tables = ["classes", "yle_units", "sessions", "attendance_records", "tuition_invoices"];
      const oldRows = tables.map((table) => oldDb.prepare(`SELECT * FROM ${table} ORDER BY id`).all());
      resetDbForTests();

      expect(listLessonPlans()).toEqual([]);
      createLessonPlan(cambridge);
      resetDbForTests();

      const reopened = getDb();
      expect(tables.map((table) => reopened.prepare(`SELECT * FROM ${table} ORDER BY id`).all())).toEqual(oldRows);
      expect(listLessonPlans()).toEqual([expect.objectContaining({ title: cambridge.title })]);
    } finally {
      resetDbForTests();
      for (const suffix of ["", "-wal", "-shm"]) {
        rmSync(`${dbPath}${suffix}`, { force: true });
      }
      rmdirSync(directory);
    }
  });
});
