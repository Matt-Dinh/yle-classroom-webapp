import ExcelJS from "exceljs";
import { getDb } from "./db/connection";
import { listMockExams, listStudents, listTuitionInvoices } from "./db/repository";

/**
 * Generates a 4-sheet production Excel (.xlsx) backup workbook (TC4 / NV-17):
 * Sheet 1: Danh sách Học sinh
 * Sheet 2: Nhật ký Điểm danh & Nhận xét
 * Sheet 3: Học phí & Công nợ
 * Sheet 4: Kết quả Thi thử Cambridge YLE (15 Khiên)
 */
export async function buildFullExcelExport(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Anh Ngữ Miss Trang";
  workbook.created = new Date();

  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: "FFFFFFFF" }, size: 11 },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF4F46E5" } },
    alignment: { vertical: "middle", horizontal: "center" },
  };

  // Sheet 1: Students
  const s1 = workbook.addWorksheet("Danh sach Hoc sinh");
  s1.columns = [
    { header: "Họ và tên", key: "fullName", width: 24 },
    { header: "Tên tiếng Anh", key: "englishName", width: 15 },
    { header: "Lớp", key: "className", width: 16 },
    { header: "Cấp độ YLE", key: "yleLevel", width: 14 },
    { header: "Khối", key: "grade", width: 8 },
    { header: "Phụ huynh", key: "parentName", width: 18 },
    { header: "SĐT / Zalo", key: "parentPhone", width: 15 },
    { header: "Tổng sao", key: "totalStars", width: 12 },
    { header: "Quỹ buổi bù", key: "makeupCredits", width: 14 },
    { header: "Ghi chú tính cách", key: "personalityNote", width: 38 },
  ];
  s1.getRow(1).eachCell((cell) => Object.assign(cell, headerStyle));
  for (const st of listStudents()) {
    s1.addRow({
      fullName: st.fullName,
      englishName: st.englishName,
      className: st.className ?? "",
      yleLevel: st.yleLevel.toUpperCase(),
      grade: st.grade,
      parentName: st.parentName,
      parentPhone: st.parentPhone,
      totalStars: st.totalStars,
      makeupCredits: st.makeupCredits,
      personalityNote: st.personalityNote,
    });
  }

  // Sheet 2: Attendance
  const s2 = workbook.addWorksheet("Diem danh & Nhan xet");
  s2.columns = [
    { header: "Ngày học", key: "sessionDate", width: 14 },
    { header: "Giờ bắt đầu", key: "startTime", width: 15 },
    { header: "Mã buổi học", key: "sessionId", width: 25 },
    { header: "Lớp", key: "className", width: 16 },
    { header: "Học sinh", key: "studentName", width: 24 },
    { header: "Trạng thái", key: "status", width: 15 },
    { header: "Sao buổi học", key: "sessionStars", width: 14 },
    { header: "Tag nhận xét", key: "tags", width: 32 },
    { header: "Ghi chú thêm", key: "customNote", width: 36 },
  ];
  s2.getRow(1).eachCell((cell) => Object.assign(cell, headerStyle));
  const db = getDb();
  const attRows = db
    .prepare(
      `SELECT ses.id AS session_id, ses.start_minute, ses.session_date, c.name as class_name, st.full_name as student_name,
              a.status, a.session_stars, a.quick_tags_json, a.custom_note
       FROM attendance_records a
       JOIN sessions ses ON ses.id = a.session_id
       JOIN classes c ON c.id = ses.class_id
       JOIN students st ON st.id = a.student_id
       ORDER BY ses.session_date DESC, c.name, st.full_name`
    )
    .all() as Record<string, unknown>[];

  for (const r of attRows) {
    let tagsText = "";
    try {
      tagsText = (JSON.parse(String(r.quick_tags_json)) as string[]).join(", ");
    } catch {
      tagsText = "";
    }
    s2.addRow({
      sessionDate: String(r.session_date),
      sessionId: String(r.session_id),
      startTime: r.start_minute == null ? "Chưa có giờ" : `${String(Math.floor(Number(r.start_minute) / 60)).padStart(2, "0")}:${String(Number(r.start_minute) % 60).padStart(2, "0")}`,
      className: String(r.class_name),
      studentName: String(r.student_name),
      status: String(r.status),
      sessionStars: Number(r.session_stars),
      tags: tagsText,
      customNote: String(r.custom_note ?? ""),
    });
  }

  // Sheet 3: Tuition & Invoices
  const s3 = workbook.addWorksheet("Hoc phi & Cong no");
  s3.columns = [
    { header: "Kỳ thu", key: "billingPeriod", width: 12 },
    { header: "Học sinh", key: "studentName", width: 24 },
    { header: "Lớp", key: "className", width: 15 },
    { header: "Mô hình", key: "billingMode", width: 14 },
    { header: "Số buổi tính phí", key: "billableSessions", width: 16 },
    { header: "Nghỉ phép", key: "excusedSessions", width: 12 },
    { header: "Học phí gốc (VNĐ)", key: "baseAmount", width: 18 },
    { header: "Điều chỉnh (VNĐ)", key: "adjustmentAmount", width: 18 },
    { header: "Lý do điều chỉnh", key: "adjustmentReason", width: 32 },
    { header: "Tổng cần đóng (VNĐ)", key: "finalAmount", width: 20 },
    { header: "Trạng thái", key: "status", width: 16 },
    { header: "Hạn đóng", key: "dueDate", width: 14 },
  ];
  s3.getRow(1).eachCell((cell) => Object.assign(cell, headerStyle));
  for (const inv of listTuitionInvoices()) {
    const row = s3.addRow({
      billingPeriod: inv.billingPeriod,
      studentName: inv.studentName,
      className: inv.className,
      billingMode: inv.billingMode === "monthly" ? "Theo tháng" : "Gói buổi",
      billableSessions: inv.billableSessions,
      excusedSessions: inv.excusedSessions,
      baseAmount: inv.baseAmount,
      adjustmentAmount: inv.adjustmentAmount,
      adjustmentReason: inv.adjustmentReason,
      finalAmount: inv.finalAmount,
      status: inv.status,
      dueDate: inv.dueDate,
    });
    row.getCell("baseAmount").numFmt = "#,##0";
    row.getCell("adjustmentAmount").numFmt = "#,##0";
    row.getCell("finalAmount").numFmt = "#,##0";
  }

  // Sheet 4: Cambridge YLE 15-Shield Results
  const s4 = workbook.addWorksheet("Ket qua YLE 15 Khien");
  s4.columns = [
    { header: "Ngày thi", key: "examDate", width: 14 },
    { header: "Học sinh", key: "studentName", width: 24 },
    { header: "Cấp độ", key: "yleLevel", width: 12 },
    { header: "Đợt thi", key: "examTitle", width: 28 },
    { header: "Listening (Khiên)", key: "listeningShields", width: 18 },
    { header: "Reading & Writing", key: "rwShields", width: 18 },
    { header: "Speaking (Khiên)", key: "speakingShields", width: 18 },
    { header: "Tổng / 15 Khiên", key: "totalShields", width: 16 },
    { header: "Nhận xét GV", key: "teacherSummary", width: 38 },
  ];
  s4.getRow(1).eachCell((cell) => Object.assign(cell, headerStyle));
  for (const ex of listMockExams()) {
    s4.addRow({
      examDate: ex.examDate,
      studentName: ex.studentName ?? "",
      yleLevel: ex.yleLevel.toUpperCase(),
      examTitle: ex.examTitle,
      listeningShields: ex.listeningShields,
      rwShields: ex.rwShields,
      speakingShields: ex.speakingShields,
      totalShields: ex.totalShields,
      teacherSummary: ex.teacherSummary,
    });
  }

  const arrBuf = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrBuf);
}
