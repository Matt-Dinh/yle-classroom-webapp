# 2026-12-13 — Hoạt cảnh và bài học trên trang chủ

- Phần đầu trang dùng linh vật và hiệu ứng CSS có thể tạm dừng. Nút Xem khóa học dẫn đến ba cấp Cambridge YLE. Cổng giáo viên chuyển xuống chân trang, nút Đăng nhập vẫn ở đầu trang.
- Hai băng chuyền dùng chung bài đang chọn. Sáu bài giới thiệu được biên soạn theo chủ đề của dữ liệu mẫu trong `src/lib/db/seed.ts` và lưu tại `src/app/course-showcase.tsx`. Khi đổi giáo trình cần cập nhật các ví dụ công khai ở đây.
- Ba ảnh WebP minh họa được tạo riêng cho trang chủ. `course-friends.webp` gồm ba hình cùng hàng và `lesson-words.webp` gồm hai hàng, mỗi hàng ba hình. Vị trí từng hình do CSS chọn.
- Nhạc “Hello, Miss Trang!” được tổng hợp riêng cho trang chủ, lưu tại `public/hello-miss-trang.mp3`. Nhạc chỉ phát khi người dùng bật, giảm âm lượng khi nghe phát âm và tạm dừng khi ẩn tab.
- Hai khung ảnh thật ở đầu trang và ba khung ảnh trong album là một phần của bố cục. Hiệu ứng 3D và cuộn dùng CSS, hỗ trợ tùy chọn giảm chuyển động của thiết bị.
