# 2026-12-12 — Cảnh báo hydration trên Edge

- Console của Edge chỉ ra lớp `mdl-js` được thêm vào `<html>` trước khi React khởi tạo. Lớp này do Material Design Lite trong tiện ích eJOY AI Dictionary thêm. Chrome với hồ sơ sạch không báo chênh lệch ở cùng các trang.
- `suppressHydrationWarning` chỉ đặt trên `<html>` trong layout gốc. React vẫn kiểm tra chênh lệch của các phần tử bên trong.
