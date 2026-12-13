import { beforeEach, describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { resetDbForTests } from "./connection";
import {
  createStudent,
  getClassMissedWords,
  getDashboardSnapshot,
  getParentPortalData,
  getStudentById,
  listClasses,
  listStudents,
  listTodayOrRecentSessions,
  listTuitionInvoices,
  recordPracticeLog,
  rotateParentToken,
  saveSessionAttendance,
  updateTuitionInvoice,
} from "./repository";
import { buildFullExcelExport } from "../excel-export";

describe("SQLite Repository, Billing Integrity & RBAC Redaction", () => {
  beforeEach(() => {
    process.env.SQLITE_DB_PATH = ":memory:";
    resetDbForTests();
  });

  it("auto-seeds 3 Cambridge YLE classes, 9 students, and computes all 8 Dashboard KPIs", () => {
    const classes = listClasses();
    const students = listStudents();
    expect(classes.length).toBe(3);
    expect(students.length).toBe(9);

    const dash = getDashboardSnapshot({ includeFinancials: true });
    expect(dash.kpis).toHaveLength(8);
    expect(dash.alerts.length).toBeGreaterThan(0);
    expect(dash.topMissedWords.length).toBeGreaterThan(0);
  });

  it("redacts financial KPIs, fees, and parentToken server-side for Teaching Assistant role", () => {
    const taDash = getDashboardSnapshot({ includeFinancials: false });
    expect(taDash.kpis.some((k) => k.id === "kpi-tuition")).toBe(false);
    expect(taDash.alerts.some((a) => a.category === "tuition")).toBe(false);
    expect(taDash.summaryCounts.monthlyRevenueCollected).toBe(0);
    expect(taDash.summaryCounts.monthlyRevenuePending).toBe(0);

    const taClasses = listClasses({ redactFinancials: true });
    expect(taClasses.every((c) => c.feePerSession === 0)).toBe(true);

    const taStudents = listStudents(undefined, { redactParentToken: true });
    expect(taStudents.every((s) => s.parentToken === "")).toBe(true);
  });

  it("protects sent & pending_verify invoices from silent recalculation when saving attendance", () => {
    const sessions = listTodayOrRecentSessions();
    const startersSession = sessions.find((s) => s.classSlug === "starters-01")!;
    const invBeforeSent = listTuitionInvoices({ studentId: "stu-01" })[0];
    const invBeforeVerify = listTuitionInvoices({ studentId: "stu-03" })[0];
    expect(invBeforeSent.status).toBe("sent");
    expect(invBeforeSent.finalAmount).toBe(1050000);
    expect(invBeforeVerify.status).toBe("pending_verify");
    expect(invBeforeVerify.finalAmount).toBe(900000);

    const firstStu = startersSession.attendance[0];
    const beforeStu = getStudentById(firstStu.studentId)!;

    saveSessionAttendance({
      sessionId: startersSession.id,
      version: startersSession.version!,
      unitId: startersSession.unitId,
      homeworkAssigned: true,
      records: startersSession.attendance.map((rec, idx) =>
        idx === 0
          ? {
              studentId: rec.studentId,
              status: "excused",
              quickTags: ["Phát âm tốt"],
              customNote: "Nghỉ có phép test",
              sessionStars: rec.sessionStars + 2,
            }
          : {
              studentId: rec.studentId,
              status: rec.status,
              quickTags: rec.quickTags,
              customNote: rec.customNote,
              sessionStars: rec.sessionStars,
            }
      ),
    });

    const afterStu = getStudentById(firstStu.studentId)!;
    expect(afterStu.totalStars).toBe(beforeStu.totalStars + 2);
    expect(afterStu.makeupCredits).toBe(beforeStu.makeupCredits + 1);

    // Sent & pending_verify invoices must stay intact!
    expect(listTuitionInvoices({ studentId: "stu-01" })[0].finalAmount).toBe(1050000);
    expect(listTuitionInvoices({ studentId: "stu-03" })[0].finalAmount).toBe(900000);

    // Paid invoices must reject amount mutations
    const paidInv = listTuitionInvoices().find((i) => i.status === "paid")!;
    expect(() =>
      updateTuitionInvoice({ invoiceId: paidInv.id, adjustmentAmount: -50000, adjustmentReason: "test" })
    ).toThrow(/đã đóng/i);
  });

  it("rejects cross-class student IDs during attendance save", () => {
    const startersSession = listTodayOrRecentSessions().find((s) => s.classSlug === "starters-01")!;
    expect(() =>
      saveSessionAttendance({
        sessionId: startersSession.id,
        version: startersSession.version!,
        unitId: startersSession.unitId,
        homeworkAssigned: false,
        records: [
          {
            studentId: "stu-08", // belongs to Flyers 01, NOT Starters 01
            status: "present",
            quickTags: [],
            customNote: "",
            sessionStars: 1,
          },
        ],
      })
    ).toThrow(/không thuộc lớp/i);
  });

  it("supports student onboarding, parent portal isolation, and token revocation", () => {
    const cls = listClasses()[0];
    const { student, plainPin } = createStudent({
      classId: cls.id,
      fullName: "Nguyễn Test Bảo",
      englishName: "Bobby",
      grade: 2,
      yleLevel: "starters",
      parentName: "Chị Lan",
      parentPhone: "0911222333",
    });

    expect(plainPin).toMatch(/^\d{4}$/);
    const oldToken = student.parentToken;
    expect(getParentPortalData(oldToken, true)?.student.id).toBe(student.id);

    const newToken = rotateParentToken(student.id);
    expect(newToken).not.toBe(oldToken);
    expect(getParentPortalData(oldToken, false)).toBeNull();
    expect(getParentPortalData(newToken, false)?.student.id).toBe(student.id);
  });

  it("feeds student practice missed words back to Teacher pre-class B1 warning", () => {
    const stu = listStudents("cls-flyers-01")[0];
    const outcome = recordPracticeLog({
      studentId: stu.id,
      unitId: "unit-fl-02",
      gameType: "listen_tap",
      scorePercent: 80,
      missedWords: ["telescope", "comet"],
    });
    expect(outcome.starsEarned).toBe(3);

    const missed = getClassMissedWords("cls-flyers-01", 5);
    expect(missed).toContain("telescope");
    expect(missed).toContain("comet");
  });

  it("exports a valid 4-sheet Excel (.xlsx) backup workbook with live data", async () => {
    const buf = await buildFullExcelExport();
    expect(buf.byteLength).toBeGreaterThan(4000);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as Parameters<typeof wb.xlsx.load>[0]);
    expect(wb.worksheets.map((w) => w.name)).toEqual([
      "Danh sach Hoc sinh",
      "Diem danh & Nhan xet",
      "Hoc phi & Cong no",
      "Ket qua YLE 15 Khien",
    ]);
    expect(wb.getWorksheet("Danh sach Hoc sinh")!.rowCount).toBeGreaterThan(9);
  });
});
