---
phase: 1
title: Dữ liệu và lịch cũ
status: completed
priority: P2
dependencies: []
---

# 1 · Dữ liệu và lịch cũ

[Tổng quan](./plan.md)

## Mục tiêu

Dùng một bản ghi `sessions` cho mỗi lần học thực tế hoặc dự kiến. Khi cô lưu chuỗi có ngày cuối, tạo đủ các ca ngay trong một giao dịch. Mỗi ca có ID ổn định để dời ngày, hủy và điểm danh. Không cần tác vụ chạy nền hay sinh lại lịch khi mở trang.

## Hiện trạng và tệp liên quan

- `src/lib/db/connection.ts` khai báo cả `UNIQUE(class_id, session_date, session_type)` trong bảng và `idx_sessions_unique_slot` bên ngoài. Cả hai đều cản hai ca thường cùng lớp cùng ngày dù khác giờ. Khóa ngoại từ `attendance_records` có `ON DELETE CASCADE`.
- `src/lib/db/types.ts` có `SessionRecord` thiếu giờ. `src/lib/db/seed.ts` đã gắn điểm danh với ID buổi mẫu. `classes.schedule_text` là văn bản tự do, ví dụ “Thứ 2 & Thứ 5 · 17:30–19:00”.
- Thêm tệp nâng cấp schema và kiểm thử cạnh `connection.ts`. SQLite là nơi ứng dụng đang chạy. Không đổi hệ lưu trữ hay phụ thuộc dịch vụ bên ngoài.

## Thiết kế dữ liệu đề xuất

| Vị trí | Dữ liệu và ràng buộc |
| --- | --- |
| `sessions` hiện có | Giữ ID, lớp, ngày học thực `session_date`, loại, Unit, bài tập, ghi chú và thời điểm tạo. Ca mới để Unit rỗng đến khi giáo viên chọn bài ở Hôm nay. |
| Giờ | `start_minute`, `end_minute` là số phút nguyên từ 00:00, từ 0 đến 1439, đầu nhỏ hơn cuối. Cho phép cả hai rỗng cho dữ liệu cũ. API tạo mới bắt buộc đủ hai giờ. |
| Trạng thái | `cancelled_at` rỗng nếu còn hiệu lực. `version` số nguyên tăng sau mỗi lần thay đổi. Ca nghỉ `holiday` cũ giữ nguyên, không chiếm giờ dạy. |
| Lặp | `series_id` và `original_date` cùng rỗng với ca lẻ. Ca lặp giữ ngày gốc bất biến, duy nhất theo cặp này. `is_exception` đánh dấu buổi chỉnh riêng kể cả khi dời sang tuần khác. |
| `schedule_series` | Một hàng cho một lớp × một thứ, có ID, thứ ISO 1–7, ngày đầu, ngày cuối và phiên bản chuỗi. Dùng để nhận diện nhóm và phát hiện tranh chấp. Giờ thực đọc từ từng ca. |
| Chỉ mục | Tìm khoảng ngày theo `session_date, start_minute`, tra theo lớp và ngày, theo chuỗi và ngày gốc. Kiểm tra giao giờ trong giao dịch ở giai đoạn 2. |

Ngày nghiệp vụ lưu `YYYY-MM-DD`, giờ địa phương Việt Nam theo `getTodayIso()` ở `src/lib/utils.ts`. Thời điểm kỹ thuật lưu UTC. Dùng phép cộng ngày lịch và kiểm tra ngày tồn tại, tránh lấy thứ theo múi giờ thiết bị.

## Trình tự nâng cấp

1. Viết fixture SQLite schema cũ có ca thường, bù, nghỉ, học sinh, điểm danh, ghi chú và phiếu phí. Chụp số hàng, ID, giá trị quan trọng. Kiểm tra luồng trên tệp thử riêng.
2. Tách khởi tạo mới và nâng cấp có phiên bản. Kiểm tra cả nhánh mở mới lẫn kết nối còn sống khi hot reload trong `getDb()`. Tránh tạo index tham chiếu cột chưa có hoặc tạo lại index cũ khi khởi động lần hai.
3. Với DB cũ, dựng lại bảng để bỏ cả hai ràng buộc duy nhất cũ. Dùng quy trình SQLite an toàn trên kết nối riêng, tạm tắt kiểm tra khóa ngoại trước giao dịch nếu cần, tạo bảng mới, chép rõ từng cột giữ nguyên ID, thay bảng, tạo lại index. Đối chiếu dữ liệu và chạy `foreign_key_check` trước commit. Khi lỗi phải rollback, luôn bật lại và kiểm tra `foreign_keys`. Không xóa hàng rồi chèn lại trên bảng gốc đang bật cascade.
4. Giữ buổi cũ chưa rõ giờ trong nhóm **Chưa có giờ** đúng ngày. Không gán giờ giả, không coi Unit mặc định là bằng chứng đã dạy. Với ca chưa khóa, cho cô bổ sung giờ hoặc hủy riêng trước khi xếp thêm ca cùng lớp ngày đó. Ca đã khóa giữ nguyên trong lịch sử. Nêu rõ lịch thiếu giờ chưa thể đối chiếu xung đột. Hướng dẫn rà soát ở giai đoạn 4.
5. Dữ liệu mẫu mới cần có các ca hôm nay với giờ khác nhau, giữ nguyên ID dùng trong test. Đừng áp dụng giờ mẫu cho dữ liệu người dùng. Mở hai lần phải cho cùng số hàng.

## Nghiệm thu và rủi ro

- [x] DB mới, DB cũ và DB đã nâng cấp mở được. Thử lỗi giữa chừng không làm mất hàng con. Không còn ràng buộc cũ chặn hai ca khác giờ.
- [x] Bảo toàn liên kết điểm danh, Unit, bài tập, sao, quỹ bù, gói buổi và phiếu phí. Kiểm tra bản sao khôi phục trên dữ liệu thử.
- [x] Nâng cấp đi cùng việc bỏ vòng tự tạo buổi cũ.
