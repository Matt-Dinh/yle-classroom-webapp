import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { strToU8, zipSync } from "fflate";
import { getStaffSession, type StaffSession } from "@/lib/auth";
import { resetDbForTests } from "@/lib/db/connection";
import { PATCH } from "./[id]/route";
import { POST as duplicate } from "./[id]/duplicate/route";
import { POST as upload } from "./upload/route";
import { GET as documentGet, PATCH as documentSave } from "./[id]/document/route";
import { GET, POST } from "./route";

vi.mock("@/lib/auth", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/auth")>(),
  getStaffSession: vi.fn(),
}));

const input = {
  program: "global_success",
  grade: 4,
  unitLabel: "Unit 8",
  title: "Các môn học",
  topic: "Trường học",
  objectives: "Gọi tên các môn học.",
  outline: "Ôn từ vựng, rồi thực hành hỏi đáp.",
  activities: "Hỏi nhau về thời khóa biểu.",
  notes: "Mang theo tranh.",
  durationMinutes: 35,
  classId: "cls-starters-01",
  plannedDate: "2099-10-20",
};

function request(method: string, suffix = "", body?: unknown) {
  return new Request(`http://localhost/api/lesson-plans${suffix}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function staff(role: StaffSession["role"]): StaffSession {
  return { kind: "staff", userId: "staff-test", fullName: "Kiểm thử", email: "example@example.com", role, exp: 9999999999 };
}

function fileRequest(name: string, bytes: Uint8Array, revision?: number) {
  const form = new FormData();
  form.set("file", new Blob([Uint8Array.from(bytes)]), name);
  form.set("program", "global_success");
  form.set("grade", "4");
  if (revision) form.set("revision", String(revision));
  return new Request("http://localhost/api/lesson-plans/upload", { method: revision ? "PATCH" : "POST", body: form });
}

function word(text: string) {
  return zipSync({
    "[Content_Types].xml": strToU8("<Types/>"),
    "word/document.xml": strToU8(`<w:document><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`),
  });
}

describe("API kho giáo án", () => {
  beforeEach(() => {
    resetDbForTests();
    vi.stubEnv("SQLITE_DB_PATH", ":memory:");
    vi.mocked(getStaffSession).mockResolvedValue(staff("teacher"));
  });

  afterEach(() => {
    resetDbForTests();
    vi.unstubAllEnvs();
  });

  it.each([[null, 401], [staff("ta"), 403]] as const)("chặn các route khi phiên là %j", async (session, status) => {
    vi.mocked(getStaffSession).mockResolvedValue(session);
    const context = { params: Promise.resolve({ id: "sample-id" }) };

    expect((await GET(request("GET"))).status).toBe(status);
    expect((await POST(request("POST", "", input))).status).toBe(status);
    expect((await PATCH(request("PATCH", "/sample-id", { ...input, revision: 1 }), context)).status).toBe(status);
    expect((await duplicate(request("POST", "/sample-id/duplicate"), context)).status).toBe(status);
    expect((await upload(request("POST"))).status).toBe(status);
    expect((await documentGet(request("GET"), context)).status).toBe(status);
    expect((await documentSave(request("PATCH"), context)).status).toBe(status);
  });

  it("lưu Word riêng, bảo toàn bản gốc, kiểm tra phiên bản và nhân bản độc lập", async () => {
    const original = word("Bài 1");
    const revised = word("Bài 2");
    const response = await upload(fileRequest("Động vật.DOCX", original));
    expect(response.status).toBe(201);
    const { lesson } = await response.json();
    expect(lesson).toMatchObject({ title: "Động vật", documentName: "Động vật.DOCX", grade: 4 });
    const context = { params: Promise.resolve({ id: lesson.id }) };
    const save = await documentSave(fileRequest(lesson.documentName, revised, lesson.revision), context);
    expect(save.status).toBe(200);
    expect((await documentSave(fileRequest("x.docx", original, lesson.revision), context)).status).toBe(409);
    const current = await documentGet(request("GET"), context);
    expect(current.headers.get("cache-control")).toContain("no-store");
    expect(new Uint8Array(await current.arrayBuffer())).toEqual(revised);
    const source = await documentGet(request("GET", "?original"), context);
    expect(source.headers.get("content-disposition")).toContain("attachment");
    expect(new Uint8Array(await source.arrayBuffer())).toEqual(original);

    const copy = await (await duplicate(request("POST"), context)).json();
    const copyContext = { params: Promise.resolve({ id: copy.lesson.id }) };
    expect(new Uint8Array(await (await documentGet(request("GET"), copyContext)).arrayBuffer())).toEqual(revised);
    expect((await documentSave(fileRequest("x.docx", original, copy.lesson.revision), copyContext)).status).toBe(200);
    expect(new Uint8Array(await (await documentGet(request("GET"), context)).arrayBuffer())).toEqual(revised);
  });

  it("chỉ cho xem PDF, từ chối tệp sai định dạng, trống hoặc quá lớn", async () => {
    const pdf = strToU8("%PDF-1.7\n%%EOF");
    const { lesson } = await (await upload(fileRequest("Unit 1.pdf", pdf))).json();
    const context = { params: Promise.resolve({ id: lesson.id }) };
    const preview = await documentGet(request("GET"), context);
    expect(preview.headers.get("content-type")).toBe("application/pdf");
    expect(preview.headers.get("content-disposition")).toContain("inline");
    expect((await documentSave(fileRequest("x.docx", word("x"), lesson.revision), context)).status).toBe(400);
    for (const name of ["x.html", "x.docx", "x.ppt", "x.png", "x.pptx"]) {
      expect((await upload(fileRequest(name, pdf))).status).toBe(400);
    }
    expect((await upload(fileRequest("x.pptx", word("x")))).status).toBe(400);
    expect((await upload(fileRequest("x.txt", new Uint8Array()))).status).toBe(400);
    const tooLarge = fileRequest("x.pdf", pdf);
    tooLarge.headers.set("content-length", String(26 * 1024 * 1024));
    expect((await upload(tooLarge)).status).toBe(400);
    expect((await (await GET(request("GET"))).json()).lessons).toHaveLength(1);
  });

  it("chỉ lưu khối và ngày hợp lệ do giáo viên gửi", async () => {
    for (const changes of [{ grade: 6 }, { plannedDate: "2099-02-29" }]) {
      const response = await POST(request("POST", "", { ...input, ...changes }));
      expect(response.status).toBe(400);
    }

    const response = await POST(request("POST", "", input));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ lesson: input });
  });

  it("giữ phiếu khi form cũ sửa giáo án và giữ nội dung độc lập khi nhân bản", async () => {
    const worksheet = {
      instructions: "Đọc kỹ đề và viết câu trả lời.",
      questions: [
        { id: "pick-1", type: "multiple_choice", prompt: "Which subject uses maps?", options: ["Art", "Geography"], correctIndex: 1 },
        { id: "fill-1", type: "fill_blank", prompt: "I have ___ on Monday.", answer: "English" },
        { id: "short-1", type: "short_answer", prompt: "What is your favourite subject?", answer: "My favourite subject is art." },
      ],
    };
    const create = await POST(request("POST", "", { ...input, worksheet }));
    expect(create.status).toBe(201);
    const { lesson } = await create.json();
    expect(lesson.worksheet).toEqual(worksheet);
    const context = { params: Promise.resolve({ id: lesson.id }) };

    const legacy = await PATCH(request("PATCH", `/${lesson.id}`, { ...input, title: "Các môn học, bài 2", revision: lesson.revision }), context);
    expect(legacy.status).toBe(200);
    const { lesson: saved } = await legacy.json();
    expect(saved).toMatchObject({ title: "Các môn học, bài 2", worksheet, revision: lesson.revision + 1 });

    const copyResponse = await duplicate(request("POST", `/${lesson.id}/duplicate`), context);
    expect(copyResponse.status).toBe(201);
    const { lesson: copy } = await copyResponse.json();
    expect(copy.id).not.toBe(lesson.id);
    expect(copy).toMatchObject({ worksheet, classId: null, plannedDate: null });

    const reordered = { ...worksheet, questions: [worksheet.questions[2], worksheet.questions[0], worksheet.questions[1]] };
    const revised = await PATCH(request("PATCH", `/${lesson.id}`, { ...input, worksheet: reordered, revision: saved.revision }), context);
    expect(revised.status).toBe(200);
    const { lesson: newest } = await revised.json();
    expect(newest.worksheet).toEqual(reordered);

    const stale = await PATCH(request("PATCH", `/${lesson.id}`, { ...input, worksheet, revision: saved.revision }), context);
    expect(stale.status).toBe(409);
    const checkCopy = await duplicate(request("POST", `/${lesson.id}/duplicate`), context);
    expect(await checkCopy.json()).toMatchObject({ lesson: { worksheet: reordered } });

    const copyCheck = await duplicate(request("POST", `/${copy.id}/duplicate`), { params: Promise.resolve({ id: copy.id }) });
    expect(await copyCheck.json()).toMatchObject({ lesson: { worksheet } });
  });

  it("từ chối đề và đáp án phiếu không nhất quán", async () => {
    const questions = [
      { id: "pick", type: "multiple_choice", prompt: "Choose the subject.", options: ["Art", "Music"], correctIndex: 2 },
      { id: "fill", type: "fill_blank", prompt: "A prompt with no blank.", answer: "Art" },
      { id: "short", type: "short_answer", prompt: "What subject do you like?", answer: "   " },
    ];

    for (const question of questions) {
      const response = await POST(request("POST", "", { ...input, worksheet: { instructions: "", questions: [question] } }));
      expect(response.status).toBe(400);
    }
  });
});
