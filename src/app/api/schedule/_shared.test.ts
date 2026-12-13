import { describe, expect, it } from "vitest";
import { changeSchema, createSchema, scheduleError } from "./_shared";
import { ScheduleConflict } from "@/lib/db/schedule-repository";

describe("xác thực API lịch", () => {
  it("chặn trường thừa và phạm vi hoặc phiên bản sai", () => {
    expect(createSchema.safeParse({ classId: "a", date: "2026-12-14", startTime: "18:00", endTime: "19:00", sessionType: "regular", ignored: true }).success).toBe(false);
    expect(changeSchema.safeParse({ scope: "following", version: -1 }).success).toBe(false);
  });

  it("trả lỗi xung đột và che chi tiết lỗi nội bộ", async () => {
    const overlap = scheduleError(new ScheduleConflict([{ date: "2026-12-14", className: "A", startMinute: 1080, endMinute: 1140 }]));
    expect(overlap.status).toBe(409);
    expect(await overlap.json()).toMatchObject({ code: "OVERLAP", conflicts: [{ className: "A" }] });
    const internal = scheduleError(new Error("sqlite failure secret"));
    expect(internal.status).toBe(500);
    expect(JSON.stringify(await internal.json())).not.toContain("secret");
    expect(scheduleError(new SyntaxError()).status).toBe(400);
  });
});
