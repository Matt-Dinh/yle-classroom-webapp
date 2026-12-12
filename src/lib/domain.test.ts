import { describe, expect, it } from "vitest";
import { buildVietQrPayload, computeCrc16Ccitt, renderVietQrDataUrl } from "./vietqr";
import { buildZaloSummary, calculateTuition } from "./billing";
import { evaluateShields, percentToShields } from "./shields";
import {
  checkPinRateLimit,
  checkStaffLoginRateLimit,
  hashSecret,
  recordPinFailure,
  recordStaffLoginFailure,
  resetPinAttempts,
  resetStaffLoginAttempts,
  signToken,
  verifySecret,
  verifySecretAsync,
  verifyToken,
} from "./auth";
import { buildReadMatchStatement } from "@/components/student/kid-portal-client";

describe("VietQR EMVCo Generator", () => {
  it("builds a valid NAPAS 247 VietQR payload with verified CRC16-CCITT checksum", () => {
    const payload = buildVietQrPayload({
      bankBin: "970436",
      accountNo: "1029-3847-56",
      amount: 1050000,
      description: "HP 202612 Minh Anh Starters",
    });

    expect(payload.startsWith("000201010212")).toBe(true);
    expect(payload).toContain("A000000727");
    expect(payload).toContain("970436");
    expect(payload).toContain("1029384756");
    expect(payload).toContain("5303704");
    expect(payload).toContain("54071050000");

    const bodyWithoutCrc = payload.slice(0, -4);
    const actualCrc = payload.slice(-4);
    expect(actualCrc).toBe(computeCrc16Ccitt(bodyWithoutCrc));
  });

  it("renders a real PNG Data URL QR code saveable in Zalo without external network calls", async () => {
    const dataUrl = await renderVietQrDataUrl({
      bankBin: "970436",
      accountNo: "1029384756",
      amount: 1200000,
      description: "HP T12",
    });
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });
});

describe("Tuition Billing Engine (TC1)", () => {
  it("calculates monthly tuition billing present, unexcused, and makeup while deducting excused & paused", () => {
    const res = calculateTuition({
      billingMode: "monthly",
      feePerSession: 150000,
      packSize: 8,
      attendanceStatuses: ["present", "present", "makeup", "excused", "unexcused", "paused"],
      adjustmentAmount: -100000,
      adjustmentReason: "Ưu đãi anh chị em",
    });
    expect(res.billableSessions).toBe(4); // 2 present + 1 makeup + 1 unexcused
    expect(res.excusedSessions).toBe(1);
    expect(res.baseAmount).toBe(600000);
    expect(res.finalAmount).toBe(500000);
  });

  it("calculates session pack tuition using pack size", () => {
    const res = calculateTuition({
      billingMode: "session_pack",
      feePerSession: 170000,
      packSize: 8,
      attendanceStatuses: ["present"],
    });
    expect(res.billableSessions).toBe(8);
    expect(res.finalAmount).toBe(1360000);
  });

  it("enforces mandatory reason on manual adjustments (Occam's Razor)", () => {
    expect(() =>
      calculateTuition({
        billingMode: "monthly",
        feePerSession: 150000,
        packSize: 8,
        attendanceStatuses: ["present"],
        adjustmentAmount: -50000,
        adjustmentReason: "   ",
      })
    ).toThrow(/lý do/i);
  });

  it("builds a concise 4-line Zalo summary containing parent portal URL", () => {
    const text = buildZaloSummary({
      studentName: "Nguyễn Minh Anh",
      className: "Starters 01",
      unitTitle: "Unit 4: Wild Animals",
      attendanceStatus: "present",
      sessionStars: 3,
      quickTags: ["Phát âm tốt"],
      parentPortalUrl: "http://localhost:3000/p/demo",
      pendingAmount: 1050000,
    });
    expect(text.split("\n")).toHaveLength(4);
    expect(text).toContain("1.050.000đ");
    expect(text).toContain("http://localhost:3000/p/demo");
  });
});

describe("Cambridge YLE 15-Shield Evaluator & Grammar Helpers", () => {
  it("converts accuracy percentages to 1-5 shields accurately", () => {
    expect(percentToShields(95)).toBe(5);
    expect(percentToShields(80)).toBe(4);
    expect(percentToShields(65)).toBe(3);
    expect(percentToShields(45)).toBe(2);
    expect(percentToShields(20)).toBe(1);
  });

  it("marks >= 12/15 with no skill <= 2 as green readiness", () => {
    const res = evaluateShields(5, 4, 4, "starters");
    expect(res.total).toBe(13);
    expect(res.status).toBe("green");
  });

  it("triggers red alert when any skill is <= 2 even if total is 10+", () => {
    const res = evaluateShields(5, 2, 4, "movers");
    expect(res.total).toBe(11);
    expect(res.status).toBe("red");
    expect(res.verdict).toContain("Reading & Writing");
  });

  it("generates grammatically accurate Read & Match English statements", () => {
    expect(buildReadMatchStatement("elephant")).toBe("This is an elephant.");
    expect(buildReadMatchStatement("umbrella")).toBe("This is an umbrella.");
    expect(buildReadMatchStatement("giraffe")).toBe("This is a giraffe.");
    expect(buildReadMatchStatement("sunny")).toBe("The weather is sunny today.");
    expect(buildReadMatchStatement("snowing")).toBe("It is snowing outside.");
  });
});

describe("Auth, Cross-Role Token Isolation & Rate Limiting", () => {
  it("verifies hashed secrets both sync and async", async () => {
    const hash = hashSecret("1234");
    expect(verifySecret("1234", hash)).toBe(true);
    expect(verifySecret("9999", hash)).toBe(false);
    expect(await verifySecretAsync("1234", hash)).toBe(true);
    expect(await verifySecretAsync("0000", hash)).toBe(false);
  });

  it("strictly prevents cross-role session confusion between student and staff cookies", () => {
    const studentToken = signToken({
      kind: "student",
      studentId: "stu-01",
      exp: Date.now() + 60_000,
    });
    const staffToken = signToken({
      kind: "staff",
      userId: "staff-1",
      role: "teacher",
      exp: Date.now() + 60_000,
    });

    expect(verifyToken<{ kind: "student"; studentId: string; exp: number }>(studentToken, "student")?.studentId).toBe("stu-01");
    expect(verifyToken<{ kind: "staff"; exp: number }>(studentToken, "staff")).toBeNull();
    expect(verifyToken<{ kind: "student"; exp: number }>(staffToken, "student")).toBeNull();
    expect(verifyToken<{ kind: "staff"; exp: number }>(`${staffToken}x`, "staff")).toBeNull();
  });

  it("rate limits student PIN and staff login brute-force attempts", () => {
    const sid = "rate-test-student";
    resetPinAttempts(sid);
    for (let i = 0; i < 5; i++) {
      expect(checkPinRateLimit(sid).allowed).toBe(true);
      recordPinFailure(sid);
    }
    expect(checkPinRateLimit(sid).allowed).toBe(false);
    resetPinAttempts(sid);
    expect(checkPinRateLimit(sid).allowed).toBe(true);

    const email = "brute@yle.vn";
    resetStaffLoginAttempts(email);
    for (let i = 0; i < 6; i++) {
      expect(checkStaffLoginRateLimit(email).allowed).toBe(true);
      recordStaffLoginFailure(email);
    }
    expect(checkStaffLoginRateLimit(email).allowed).toBe(false);
    resetStaffLoginAttempts(email);
  });
});
