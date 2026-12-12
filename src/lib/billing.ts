import { formatVnd } from "./utils";

export type BillingMode = "monthly" | "session_pack";
export type AttendanceStatus = "present" | "excused" | "unexcused" | "makeup" | "paused";

export interface TuitionCalculationInput {
  billingMode: BillingMode;
  feePerSession: number;
  packSize: number;
  attendanceStatuses: AttendanceStatus[];
  adjustmentAmount?: number;
  adjustmentReason?: string;
}

export interface TuitionCalculationResult {
  billableSessions: number;
  excusedSessions: number;
  baseAmount: number;
  adjustmentAmount: number;
  adjustmentReason: string;
  finalAmount: number;
}

/**
 * Single Source of Truth tuition engine (TC1 / HD-02):
 * - Monthly: charges present + unexcused + makeup sessions; excused & paused sessions are 0 VND
 *   (so an excused absence is free, and attending its makeup session bills 1 normal session — no double-credit).
 * - Session pack: bills full packSize * feePerSession when a cycle opens.
 * - Occam's Razor manual adjustment requires a non-empty reason whenever adjustmentAmount !== 0.
 */
export function calculateTuition(input: TuitionCalculationInput): TuitionCalculationResult {
  const adjustmentAmount = Math.round(input.adjustmentAmount ?? 0);
  const adjustmentReason = (input.adjustmentReason ?? "").trim();

  if (adjustmentAmount !== 0 && adjustmentReason.length === 0) {
    throw new Error("Điều chỉnh học phí thủ công bắt buộc phải ghi rõ lý do đối soát.");
  }

  let billableCount = 0;
  let excusedCount = 0;

  for (const status of input.attendanceStatuses) {
    if (status === "present" || status === "unexcused" || status === "makeup") {
      billableCount++;
    } else if (status === "excused") {
      excusedCount++;
    }
  }

  const billableSessions =
    input.billingMode === "session_pack" ? Math.max(1, input.packSize) : billableCount;

  const baseAmount = billableSessions * input.feePerSession;
  const finalAmount = Math.max(0, baseAmount + adjustmentAmount);

  return {
    billableSessions,
    excusedSessions: excusedCount,
    baseAmount,
    adjustmentAmount,
    adjustmentReason,
    finalAmount,
  };
}

export interface ZaloSummaryInput {
  studentName: string;
  className: string;
  unitTitle: string;
  attendanceStatus: AttendanceStatus;
  sessionStars: number;
  quickTags: string[];
  customNote?: string;
  parentPortalUrl: string;
  pendingAmount?: number;
}

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Có mặt",
  excused: "Nghỉ có phép (chờ xếp học bù)",
  unexcused: "Nghỉ không phép",
  makeup: "Đi học bù",
  paused: "Bảo lưu",
};

export function buildZaloSummary(input: ZaloSummaryInput): string {
  const statusText = STATUS_LABELS[input.attendanceStatus] ?? "Có mặt";
  const starText = input.sessionStars > 0 ? ` · +${input.sessionStars} sao` : "";
  const comments: string[] = [];
  if (input.quickTags.length > 0) comments.push(input.quickTags.join(", "));
  if (input.customNote && input.customNote.trim()) comments.push(input.customNote.trim());
  const commentLine = comments.length > 0 ? comments.join(". ") : "Con tham gia buổi học đều đặn.";

  const lines = [
    `BÁO CÁO BUỔI HỌC — ${input.studentName} (${input.className})`,
    `• Hôm nay: ${input.unitTitle} (${statusText}${starText})`,
    `• Nhận xét: ${commentLine}`,
  ];

  if (input.pendingAmount && input.pendingAmount > 0) {
    lines.push(
      `• Bài ôn 5 phút & Học phí (${formatVnd(input.pendingAmount)} - có VietQR): ${input.parentPortalUrl}`
    );
  } else {
    lines.push(`• Bài ôn 5 phút & Tiến độ 15 Khiên của con: ${input.parentPortalUrl}`);
  }

  return lines.join("\n");
}
