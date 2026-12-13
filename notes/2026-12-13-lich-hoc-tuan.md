# 13/12/2026 — Lịch học theo tuần

Mới ở bước [lập kế hoạch](../plans/261213-2204-lich-hoc-tuan/plan.md), chưa triển khai.

## Yêu cầu đã chốt

- Cô giáo xem tất cả ca học trong tuần và thêm, sửa, xóa ca ngay trên lịch.
- Hỗ trợ ca lẻ và ca lặp hằng tuần. Cô có thể đổi riêng một buổi mà vẫn giữ lịch các buổi còn lại.
- Vì chỉ có một cô dạy, hệ thống phải chặn lưu ca trùng giờ, kể cả giữa hai lớp khác nhau.

## Lưu ý khi triển khai

Khi mở `/today`, hàm [`listTodayOrRecentSessions`](../src/lib/db/repository.ts) hiện tự tạo buổi thường cho mọi lớp đang hoạt động. Nếu giữ nguyên hành vi này, ca đã xóa hoặc dời sang ngày khác có thể xuất hiện lại.
