import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getStaffSession, type StaffSession } from "@/lib/auth";
import { getDb, resetDbForTests } from "@/lib/db/connection";
import { getTodayIso } from "@/lib/utils";
import { addCalendarDays } from "@/lib/schedule";
import { GET, POST } from "./route";
import { PATCH, DELETE } from "./[id]/route";
import { POST as preview } from "./preview/route";
import { POST as attendance } from "../attendance/route";
import { GET as classesGet, DELETE as archive } from "../classes/route";
import { listClasses, listTodayOrRecentSessions } from "@/lib/db/repository";
import { POST as createStudent } from "../students/route";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { existsSync, unlinkSync } from "node:fs";
import { writeSqliteSnapshot } from "@/lib/db/sqlite-snapshot";

vi.mock("@/lib/auth", async (original) => ({
  ...await original<typeof import("@/lib/auth")>(), getStaffSession: vi.fn(),
}));

function staff(role: StaffSession["role"]): StaffSession {
  return { kind: "staff", userId: "test", fullName: "Test", email: "test@example.com", role, exp: 9999999999 };
}
function request(path: string, method: string, body?: unknown) {
  return new Request(`http://localhost/api/${path}`, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });

describe("API lịch học và điểm danh", () => {
  beforeEach(() => { vi.stubEnv("SQLITE_DB_PATH", ":memory:"); resetDbForTests(); vi.mocked(getStaffSession).mockResolvedValue(staff("teacher")); });
  afterEach(() => { resetDbForTests(); vi.unstubAllEnvs(); });

  it("bảo vệ quyền đọc và ghi ở từng API", async () => {
    const create = { classId: "cls-starters-01", date: "2099-01-05", startTime: "08:00", endTime: "09:00", sessionType: "regular" };
    vi.mocked(getStaffSession).mockResolvedValue(null);
    expect((await GET(request("schedule", "GET"))).status).toBe(401);
    expect((await POST(request("schedule", "POST", create))).status).toBe(401);
    vi.mocked(getStaffSession).mockResolvedValue(staff("ta"));
    expect((await GET(request("schedule?week=2099-01-05", "GET"))).status).toBe(200);
    expect((await POST(request("schedule", "POST", create))).status).toBe(403);
    expect((await preview(request("schedule/preview", "POST", { action: "create", data: create }))).status).toBe(403);
    expect((await PATCH(request("schedule/x", "PATCH", { version: 1 }), context("x"))).status).toBe(403);
    expect((await DELETE(request("schedule/x?version=1", "DELETE"), context("x"))).status).toBe(403);
  });

  it("tạo chuỗi, dời riêng, xóa riêng và chặn trùng giờ qua API", async () => {
    const start = "2099-01-05";
    const weekday = ((new Date(`${start}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
    const input = { classId: "cls-starters-01", date: start, startTime: "08:00", endTime: "09:00", sessionType: "regular", repeat: { weekdays: [weekday], until: "2099-01-26" } };
    const check = await preview(request("schedule/preview", "POST", { action: "create", data: input }));
    expect(await check.json()).toMatchObject({ canSave: true, count: 4 });
    const created = await POST(request("schedule", "POST", input));
    expect(created.status).toBe(201);
    const sessions = (await created.json()).sessions as { id: string; date: string }[];
    expect(sessions).toHaveLength(4);
    const change = await PATCH(request(`schedule/${sessions[1].id}`, "PATCH", { scope: "single", version: 1, seriesVersion: 1, date: "2099-01-13", startTime: "10:00", endTime: "11:00" }), context(sessions[1].id));
    expect(change.status).toBe(200);
    expect((await DELETE(request(`schedule/${sessions[2].id}?scope=single&version=1&seriesVersion=2`, "DELETE"), context(sessions[2].id))).status).toBe(200);
    const db = getDb();
    expect(db.prepare("SELECT session_date,is_exception FROM sessions WHERE id=?").get(sessions[1].id)).toMatchObject({ session_date: "2099-01-13", is_exception: 1 });
    expect(db.prepare("SELECT cancelled_at FROM sessions WHERE id=?").get(sessions[2].id)?.cancelled_at).toBeTruthy();
    const overlapping = await POST(request("schedule", "POST", { classId: "cls-movers-02", date: "2099-01-13", startTime: "10:59", endTime: "11:30", sessionType: "makeup" }));
    expect(overlapping.status).toBe(409);
    const adjacent = await POST(request("schedule", "POST", { classId: "cls-movers-02", date: "2099-01-13", startTime: "11:00", endTime: "11:30", sessionType: "makeup" }));
    expect(adjacent.status).toBe(201);
  });

  it("từ chối điểm danh ở tab cũ sau khi dời ca và ngăn sửa ca đã điểm danh", async () => {
    const today = getTodayIso();
    const input = { classId: "cls-starters-01", date: today, startTime: "08:00", endTime: "09:00", sessionType: "regular" };
    const response = await POST(request("schedule", "POST", input));
    expect(response.status).toBe(201);
    const id = (await response.json()).sessions[0].id as string;
    const save = { sessionId: id, version: 1, unitId: null, homeworkAssigned: false, records: [{ studentId: "stu-01", status: "present", quickTags: [], customNote: "", sessionStars: 0 }] };
    const moved = await PATCH(request(`schedule/${id}`, "PATCH", { scope: "single", version: 1, date: addCalendarDays(today, 1), startTime: "08:00", endTime: "09:00" }), context(id));
    expect(moved.status).toBe(200);
    expect((await attendance(request("attendance", "POST", save))).status).toBe(409);
    expect(getDb().prepare("SELECT COUNT(*) AS n FROM attendance_records WHERE session_id=?").get(id)).toMatchObject({ n: 0 });
    const other = await POST(request("schedule", "POST", { ...input, startTime: "09:00", endTime: "10:00" }));
    expect(other.status).toBe(201);
    const otherId = (await other.json()).sessions[0].id as string;
    const saved = await attendance(request("attendance", "POST", { ...save, sessionId: otherId }));
    expect(saved.status).toBe(200);
    expect((await DELETE(request(`schedule/${otherId}?version=1`, "DELETE"), context(otherId))).status).toBe(409);
  });

  it("đọc Hôm nay không tự thêm ca và lưu trữ chỉ hủy sau khi xác nhận số ca", async () => {
    const db = getDb();
    const before = db.prepare("SELECT COUNT(*) AS n FROM sessions").get();
    listTodayOrRecentSessions();
    listTodayOrRecentSessions();
    expect(db.prepare("SELECT COUNT(*) AS n FROM sessions").get()).toEqual(before);
    const input = { classId: "cls-starters-01", date: addCalendarDays(getTodayIso(), 7), startTime: "08:00", endTime: "09:00", sessionType: "regular" };
    const added = await POST(request("schedule", "POST", input));
    expect(added.status).toBe(201);
    const id = (await added.json()).sessions[0].id as string;
    const result = await classesGet(request("classes?archivePreview=cls-starters-01", "GET"));
    const resultData = await result.json();
    expect(resultData).toMatchObject({ count: 1, blocked: false });
    expect((await archive(request("classes?id=cls-starters-01&expectedCount=0", "DELETE"))).status).toBe(409);
    expect(db.prepare("SELECT cancelled_at FROM sessions WHERE id=?").get(id)).toMatchObject({ cancelled_at: null });
    expect((await archive(request("classes?id=cls-starters-01&expectedCount=1", "DELETE"))).status).toBe(200);
    expect(db.prepare("SELECT cancelled_at FROM sessions WHERE id=?").get(id)?.cancelled_at).toBeTruthy();
    expect(db.prepare("SELECT status FROM classes WHERE id='cls-starters-01'").get()).toMatchObject({ status: "archived" });
  });

  it("không lưu trữ lớp khi ca tương lai đã giao bài", async () => {
    const input = { classId: "cls-starters-01", date: addCalendarDays(getTodayIso(), 7), startTime: "08:00", endTime: "09:00", sessionType: "regular" };
    const added = await POST(request("schedule", "POST", input));
    expect(added.status).toBe(201);
    const id = (await added.json()).sessions[0].id as string;
    getDb().prepare("UPDATE sessions SET homework_assigned=1 WHERE id=?").run(id);
    expect(await (await classesGet(request("classes?archivePreview=cls-starters-01", "GET"))).json()).toMatchObject({ count: 0, blocked: true });
    expect((await archive(request("classes?id=cls-starters-01&expectedCount=0", "DELETE"))).status).toBe(409);
    expect(getDb().prepare("SELECT status FROM classes WHERE id='cls-starters-01'").get()).toMatchObject({ status: "active" });
    expect(getDb().prepare("SELECT cancelled_at FROM sessions WHERE id=?").get(id)).toMatchObject({ cancelled_at: null });
  });

  it("chặn thêm học sinh đơn và CSV vào lớp đã lưu trữ", async () => {
    const db = getDb();
    db.prepare("UPDATE classes SET status='archived' WHERE id=?").run("cls-starters-01");
    const before = db.prepare("SELECT COUNT(*) AS n FROM students").get();
    const single = await createStudent(request("students", "POST", { classId: "cls-starters-01", fullName: "Học sinh mới", yleLevel: "starters", parentName: "Phụ huynh", parentPhone: "0900000000" }));
    expect(single.status).toBe(400);
    const csv = await createStudent(request("students", "POST", { classId: "cls-starters-01", csvText: "Họ tên,English,Khối,Cấp,Phụ huynh,SĐT\nNguyễn An,An,2,starters,Mẹ An,0900000000" }));
    expect(csv.status).toBe(400);
    expect(db.prepare("SELECT COUNT(*) AS n FROM students").get()).toEqual(before);
  });

  it("lấy ca kế tiếp sớm nhất còn hiệu lực cho từng lớp", async () => {
    const db = getDb();
    db.prepare("UPDATE sessions SET cancelled_at='now' WHERE class_id=?").run("cls-starters-01");
    const date = addCalendarDays(getTodayIso(), 7);
    for (const [id, minute, cancelled] of [["future-late", 600, null], ["future-early", 480, null], ["future-cancelled", 420, "now"]] as const) {
      db.prepare("INSERT INTO sessions (id,class_id,session_date,session_type,created_at,start_minute,end_minute,cancelled_at) VALUES (?,?,?,?,?,?,?,?)")
        .run(id, "cls-starters-01", date, "regular", "now", minute, minute + 60, cancelled);
    }
    expect(listClasses().find(c => c.id === "cls-starters-01")?.nextSession).toEqual({ date, startMinute: 480, endMinute: 540 });
  });

  it("sao lưu và mở bản phục hồi giữ ca đã dời, ca hủy và liên kết điểm danh", async () => {
    const start = "2099-03-02";
    const weekday = ((new Date(`${start}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
    const added = await POST(request("schedule", "POST", { classId: "cls-starters-01", date: start, startTime: "08:00", endTime: "09:00", sessionType: "regular", repeat: { weekdays: [weekday], until: "2099-03-16" } }));
    expect(added.status).toBe(201);
    const sessions = (await added.json()).sessions as { id: string }[];
    expect((await PATCH(request(`schedule/${sessions[0].id}`, "PATCH", { scope: "single", version: 1, seriesVersion: 1, date: "2099-03-03", startTime: "08:00", endTime: "09:00" }), context(sessions[0].id))).status).toBe(200);
    expect((await DELETE(request(`schedule/${sessions[1].id}?version=1&seriesVersion=2`, "DELETE"), context(sessions[1].id))).status).toBe(200);
    const path = join(tmpdir(), `schedule-snapshot-${randomUUID()}.sqlite`);
    try {
      writeSqliteSnapshot(getDb(), path);
      const restored = new DatabaseSync(path);
      try {
        expect(restored.prepare("PRAGMA integrity_check").get()).toMatchObject({ integrity_check: "ok" });
        expect(restored.prepare("PRAGMA foreign_key_check").all()).toHaveLength(0);
        expect(restored.prepare("SELECT session_date,original_date,is_exception,version FROM sessions WHERE id=?").get(sessions[0].id)).toMatchObject({ session_date: "2099-03-03", original_date: start, is_exception: 1, version: 2 });
        expect(restored.prepare("SELECT cancelled_at,version FROM sessions WHERE id=?").get(sessions[1].id)).toMatchObject({ version: 2, cancelled_at: expect.any(String) });
        expect(restored.prepare("SELECT session_id FROM attendance_records WHERE id='att-5'").get()).toMatchObject({ session_id: "ses-st-today" });
      } finally { restored.close(); }
    } finally { unlinkSync(path); }
  });

  it("mở lại tệp SQLite đã nâng cấp không khôi phục ràng buộc ca cũ", () => {
    const path = join(tmpdir(), `schedule-reopen-${randomUUID()}.sqlite`);
    resetDbForTests();
    vi.stubEnv("SQLITE_DB_PATH", path);
    try {
      const db = getDb();
      db.prepare("INSERT INTO sessions (id,class_id,session_date,session_type,created_at,start_minute,end_minute) VALUES (?,?,?,?,?,?,?)").run("one", "cls-starters-01", "2099-08-01", "regular", "now", 480, 540);
      db.prepare("INSERT INTO sessions (id,class_id,session_date,session_type,created_at,start_minute,end_minute) VALUES (?,?,?,?,?,?,?)").run("two", "cls-starters-01", "2099-08-01", "regular", "now", 540, 600);
      resetDbForTests();
      expect(getDb().prepare("SELECT COUNT(*) AS n FROM sessions WHERE session_date='2099-08-01'").get()).toMatchObject({ n: 2 });
      expect(getDb().prepare("PRAGMA foreign_key_check").all()).toHaveLength(0);
    } finally {
      resetDbForTests();
      for (const suffix of ["", "-wal", "-shm"]) if (existsSync(path + suffix)) unlinkSync(path + suffix);
    }
  });
});
