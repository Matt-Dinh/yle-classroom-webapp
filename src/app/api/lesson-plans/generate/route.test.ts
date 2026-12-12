import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getStaffSession, type StaffSession } from "@/lib/auth";
import { resetDbForTests } from "@/lib/db/connection";
import { POST } from "./route";

vi.mock("@/lib/auth", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/auth")>(),
  getStaffSession: vi.fn(),
}));

const globalSuccess = {
  program: "global_success",
  grade: 4,
  unitLabel: "Unit 8 – My timetable",
  title: "Luyện hỏi về thời khóa biểu",
  topic: "School subjects",
  objectives: "Name common school subjects and ask when they are taught.",
  outline: "Use Monday, Tuesday, maths, art and English in short sentences.",
  notes: "Bài này có ghi chú riêng của giáo viên",
  classId: "cls-starters-01",
};
const cambridge = {
  program: "cambridge_yle",
  yleLevel: "starters",
  unitId: "unit-st-04",
  title: "Ôn con vật",
  topic: "Wild animals",
  objectives: "Name animals and use It is a…",
  outline: "Practice elephant and monkey in short answers.",
};
const choice = { type: "multiple_choice", prompt: "Which one is a school subject?", options: ["Maths", "Monday"], correctIndex: 0 };
const fill = { type: "fill_blank", prompt: "I have ___ on Monday.", answer: "art" };
const short = { type: "short_answer", prompt: "What animal has a long trunk?", answer: "An elephant." };

function staff(role: StaffSession["role"], userId = "teacher-worksheet-test"): StaffSession {
  return { kind: "staff", userId, fullName: "Test teacher", email: "teacher@example.test", role, exp: 9999999999 };
}

function request(body: unknown = { lesson: globalSuccess, type: "multiple_choice", count: 1 }) {
  return new Request("http://localhost/api/lesson-plans/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function completion(content: string) {
  return Response.json({ choices: [{ message: { content }, finish_reason: "stop" }] });
}

describe("API gợi ý câu hỏi cho phiếu bài tập", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    resetDbForTests();
    vi.stubEnv("SQLITE_DB_PATH", ":memory:");
    vi.stubEnv("LESSON_AI_API_KEY", "test-key");
    vi.stubEnv("LESSON_AI_MODEL", "fixture-model");
    vi.stubEnv("LESSON_AI_DAILY_LIMIT", "20");
    vi.stubEnv("LESSON_AI_TIMEOUT_MS", "15000");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    vi.mocked(getStaffSession).mockResolvedValue(staff("teacher"));
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    resetDbForTests();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([[null, 401], [staff("ta"), 403]] as const)("chặn người dùng ngoài vai trò giáo viên", async (session, status) => {
    vi.mocked(getStaffSession).mockResolvedValue(session);
    expect((await POST(request())).status).toBe(status);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    { lesson: globalSuccess, type: "multiple_choice", count: 0 },
    { lesson: globalSuccess, type: "multiple_choice", count: 9 },
    { lesson: globalSuccess, type: "true_false", count: 1 },
    { lesson: { ...globalSuccess, grade: 6 }, type: "multiple_choice", count: 1 },
  ])("từ chối kiểu hoặc tham số ngoài phạm vi", async (body) => {
    expect((await POST(request(body))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    { lesson: globalSuccess, type: "multiple_choice", expected: choice, context: "My timetable" },
    { lesson: globalSuccess, type: "fill_blank", expected: fill, context: "My timetable" },
    { lesson: cambridge, type: "short_answer", expected: short, context: "crocodile" },
  ])("tạo đúng dạng $type và chỉ cung cấp bối cảnh cần thiết", async ({ lesson, type, expected, context }) => {
    fetchMock.mockResolvedValueOnce(completion(JSON.stringify({ questions: [expected] })));
    const response = await POST(request({ lesson, type, count: 1 }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ questions: [{ ...expected, id: expect.any(String) }] });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const body = String(fetchMock.mock.calls[0]?.[1]?.body);
    expect(JSON.parse(body)).toMatchObject({ model: "fixture-model" });
    expect(body).toContain(context);
    expect(body).not.toContain(globalSuccess.notes);
    expect(body).not.toContain(globalSuccess.classId);
  });

  it.each([
    "{bad json",
    JSON.stringify({ questions: [] }),
    JSON.stringify({ questions: [choice, choice] }),
    JSON.stringify({ questions: [short] }),
    JSON.stringify({ questions: [{ ...choice, correctIndex: 3 }] }),
  ])("xử lý JSON sai cú pháp, dạng, đáp án hoặc số lượng", async (content) => {
    fetchMock.mockResolvedValueOnce(completion(content));
    const response = await POST(request());
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: expect.any(String) });
  });

  it("xử lý khi nhà cung cấp không sẵn sàng", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: { message: "private upstream details" } }, { status: 503 }));
    const response = await POST(request());
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("private upstream details");
  });

  it("phân loại yêu cầu hết thời gian chờ", async () => {
    fetchMock.mockRejectedValueOnce(new DOMException("The operation timed out", "TimeoutError"));
    const response = await POST(request());
    expect(response.status).toBe(504);
    expect(await response.json()).toEqual({ error: expect.any(String) });
  });

  it("áp dụng hạn mức riêng theo giáo viên và từ chối trước khi gọi dịch vụ", async () => {
    vi.stubEnv("LESSON_AI_DAILY_LIMIT", "1");
    vi.setSystemTime(new Date("2026-12-12T16:59:59Z"));
    fetchMock.mockImplementation(async () => completion(JSON.stringify({ questions: [choice] })));
    expect((await POST(request())).status).toBe(200);
    expect((await POST(request())).status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.mocked(getStaffSession).mockResolvedValue(staff("teacher", "another-teacher-worksheet-test"));
    expect((await POST(request())).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    vi.setSystemTime(new Date("2026-12-12T17:00:00Z"));
    vi.mocked(getStaffSession).mockResolvedValue(staff("teacher"));
    expect((await POST(request())).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it.each([["LESSON_AI_API_KEY", ""], ["NEXT_PUBLIC_DEMO_MODE", "true"]] as const)("bỏ qua dịch vụ khi %s chưa cho phép sử dụng AI", async (key, value) => {
    vi.stubEnv(key, value);
    const response = await POST(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: expect.any(String) });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
