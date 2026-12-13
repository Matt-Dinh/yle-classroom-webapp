const DAY_MS = 86_400_000;

/** Parse a calendar date without depending on the server's local timezone. */
function parseDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Ngày không hợp lệ");
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Ngày không hợp lệ");
  }
  return date;
}

export function addCalendarDays(value: string, days: number): string {
  if (!Number.isInteger(days)) throw new Error("Số ngày không hợp lệ");
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekStart(value: string): string {
  const date = parseDate(value);
  return addCalendarDays(value, -((date.getUTCDay() + 6) % 7));
}

export function timeToMinute(value: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error("Giờ không hợp lệ");
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

export function intervalsOverlap(start: number, end: number, otherStart: number, otherEnd: number): boolean {
  if (![start, end, otherStart, otherEnd].every(Number.isInteger) ||
      start < 0 || otherStart < 0 || end > 1439 || otherEnd > 1439 || start >= end || otherStart >= otherEnd) {
    throw new Error("Khoảng giờ không hợp lệ");
  }
  return start < otherEnd && otherStart < end;
}

export function recurringDates(start: string, until: string, weekdays: number[]): string[] {
  const first = parseDate(start).getTime();
  const last = parseDate(until).getTime();
  if (last < first || (last - first) / DAY_MS >= 364) throw new Error("Khoảng lặp không hợp lệ");
  if (!weekdays.length || new Set(weekdays).size !== weekdays.length ||
      weekdays.some(day => !Number.isInteger(day) || day < 1 || day > 7)) {
    throw new Error("Thứ trong tuần không hợp lệ");
  }
  const result: string[] = [];
  const found = new Set<number>();
  for (let time = first; time <= last; time += DAY_MS) {
    const date = new Date(time);
    const weekday = ((date.getUTCDay() + 6) % 7) + 1;
    if (weekdays.includes(weekday)) {
      result.push(date.toISOString().slice(0, 10));
      found.add(weekday);
    }
  }
  if (found.size !== weekdays.length) throw new Error("Có thứ không xuất hiện trong khoảng lặp");
  return result;
}
