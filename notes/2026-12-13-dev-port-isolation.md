# 13/12/2026 — Tách thư mục Next.js theo cổng dev

Khi chạy thử trên cổng 3011 song song với 3000, hai tiến trình cùng dùng `.next-dev`. Trang chủ trên 3000 trả HTML 200 nhưng `app/page.css`, `app/page.js` và `app/login/page.js` trả 404.

Giữ `.next-dev` cho cổng 3000 và dùng `.next-dev-<port>` cho cổng phụ. Đã thử chạy song song 3000 và 3011, sau đó dừng 3011. Tài nguyên trang chủ, đăng nhập và design system trên 3000 đều tải được. Kiểm tra trang chủ ở 360 và 1440 px không thấy tràn ngang. Lint và typecheck đạt.

Next.js có thể tự thêm đường dẫn kiểu của cổng phụ vào tsconfig.json và next-env.d.ts khi chạy thử. Kiểm tra diff trước khi commit.
