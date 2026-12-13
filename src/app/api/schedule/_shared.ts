import { NextResponse } from "next/server";
import { z } from "zod";
import { ScheduleConflict } from "@/lib/db/schedule-repository";

export const createSchema = z.object({
  classId: z.string().min(1).max(128), date: z.string(), startTime: z.string(), endTime: z.string(),
  sessionType: z.enum(["regular", "makeup"]),
  repeat: z.object({ weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7), until: z.string() }).strict().optional(),
}).strict();

export const changeSchema = z.object({
  scope: z.enum(["single", "following"]).default("single"), version: z.number().int().positive(),
  seriesVersion: z.number().int().positive().nullable().optional().transform(value => value ?? undefined),
  date: z.string().optional(), startTime: z.string().optional(), endTime: z.string().optional(),
}).strict();

export function scheduleError(error: unknown) {
  if (error instanceof ScheduleConflict) return NextResponse.json({ error: error.message, code: "OVERLAP", conflicts: error.conflicts }, { status: 409 });
  if (error instanceof SyntaxError) return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ", code: "INVALID" }, { status: 400 });
  const message = error instanceof Error ? error.message : "Không thể xử lý lịch học";
  if (/database is (locked|busy)/i.test(message)) return NextResponse.json({ error: "Lịch đang được cập nhật. Vui lòng tải lại và thử lại.", code: "STALE" }, { status: 409 });
  const known = /^(Ngày không hợp lệ|Giờ không hợp lệ|Khoảng giờ không hợp lệ|Khoảng lặp không hợp lệ|Thứ trong tuần không hợp lệ|Có thứ không xuất hiện trong khoảng lặp|Giờ kết thúc phải sau giờ bắt đầu|Không thể tạo ca trong quá khứ|Loại ca không hợp lệ|Lớp không tồn tại hoặc không hoạt động|Lớp có buổi cũ chưa có giờ cần rà soát|Không tìm thấy ca học|Lịch đã thay đổi, vui lòng tải lại|Chuỗi lịch đã thay đổi, vui lòng tải lại|Không thể sửa cả chuỗi từ ca đã đổi riêng|Ca này không thuộc lịch lặp|Ca đã qua, đã hủy hoặc đã có điểm danh hay bài tập|Thiếu ngày hoặc giờ|Không thể dời ca vào quá khứ)$/;
  if (!known.test(message)) return NextResponse.json({ error: "Không thể xử lý lịch học", code: "INTERNAL" }, { status: 500 });
  const code = /đã thay đổi/.test(message) ? "STALE" : /không tìm thấy ca/i.test(message) ? "NOT_FOUND" :
    /chưa có giờ/.test(message) ? "MISSING_TIME" : /đã qua|đã hủy|đã có điểm danh/.test(message) ? "LOCKED" : "INVALID";
  return NextResponse.json({ error: message, code }, { status: code === "NOT_FOUND" ? 404 : code === "INVALID" ? 400 : 409 });
}
