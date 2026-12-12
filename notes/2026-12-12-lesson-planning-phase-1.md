# 2026-12-12 — Lưu và tìm giáo án

- Bảng SQLite `lesson_plans` lưu giáo án riêng. Giáo viên có thể gắn lớp và ngày dự kiến ngay khi soạn. **Hôm nay** mở kho theo lớp và ngày đang xem, còn khởi tạo buổi và điểm danh vẫn đi qua luồng hiện có.
- Nhân bản giữ nội dung giáo án trong một bản ghi mới. Lớp và ngày được để trống trên bản sao để giáo viên chọn lịch mới. Trang và API kiểm tra vai trò giáo viên ở máy chủ trước khi đọc hoặc sửa giáo án.
- Tìm theo tên và chủ đề dùng Unicode chuẩn hóa cùng so sánh chữ hoa/thường theo tiếng Việt. Bộ lọc chương trình, cấp hoặc khối, lớp và ngày được áp dụng trong SQLite.
- Lưu thay đổi dựa vào số phiên bản đang mở. Khi bài đã được lưu từ nơi khác, máy chủ trả `409` và biểu mẫu giữ nội dung đang nhập.
- Đã xác minh trên Chrome với SQLite riêng, qua đủ các luồng tạo bài cho hai chương trình, lọc từ **Hôm nay**, nhân bản, xung đột khi lưu và phân quyền. Lint, kiểm tra kiểu, 29 kiểm thử và bản build production đều đạt. Kiểm thử nâng cấp dùng tệp SQLite mẫu để đối chiếu dữ liệu lớp, Unit, điểm danh và học phí.

[Giai đoạn 1 — Kho giáo án](../plans/261212-1351-soan-giao-an/phase-01-kho-gi-o-n.md)
