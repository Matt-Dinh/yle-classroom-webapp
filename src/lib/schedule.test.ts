import { describe, expect, it } from "vitest";
import { addCalendarDays, intervalsOverlap, recurringDates, timeToMinute, weekStart } from "./schedule";

describe("quy tắc lịch học", () => {
  it("tính tuần từ thứ Hai qua ranh giới năm", () => {
    expect(weekStart("2027-01-03")).toBe("2026-12-28");
    expect(addCalendarDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(() => weekStart("2026-02-31")).toThrow();
  });

  it("sinh đúng các buổi của nhiều thứ và bao gồm ngày cuối", () => {
    expect(recurringDates("2026-12-14", "2027-01-04", [1, 4])).toEqual([
      "2026-12-14", "2026-12-17", "2026-12-21", "2026-12-24",
      "2026-12-28", "2026-12-31", "2027-01-04",
    ]);
    expect(() => recurringDates("2026-12-14", "2026-12-14", [2])).toThrow();
    expect(() => recurringDates("2026-01-01", "2027-01-01", [1])).toThrow();
  });

  it("chặn giờ giao nhau và cho phép hai ca liền nhau", () => {
    const start = timeToMinute("17:30");
    const end = timeToMinute("19:00");
    expect(intervalsOverlap(start, end, timeToMinute("18:59"), timeToMinute("20:00"))).toBe(true);
    expect(intervalsOverlap(start, end, timeToMinute("19:00"), timeToMinute("20:00"))).toBe(false);
    expect(() => timeToMinute("24:00")).toThrow();
  });
});
