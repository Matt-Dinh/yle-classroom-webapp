# 2026-12-12 — Tách đầu ra Next.js giữa dev và production

- `127.0.0.1:3000/login` trả lỗi 500 thiếu chunk `./5611.js` trong `_document.js`. Tiến trình dev vẫn chạy khi bản build production ghi vào `.next`. Thời điểm tạo `_document.js` và chunk thuộc lần build trước, còn webpack runtime đã được dev ghi lại sau đó.
- Next.js 15.5.29 dùng `.next-dev` khi chạy `next dev`. `next build` và `next start` vẫn dùng `.next`. Loại cả hai thư mục sinh tự động khỏi Git và ESLint, đồng thời cho TypeScript đọc kiểu sinh trong mỗi thư mục.
- Tiến trình dev trên cổng 3000 tự nạp lại cấu hình. `/login` và `/api/health` trả 200. Khách mở `/library/lessons` được chuyển về đăng nhập.
- Chạy `npm run build` trong khi dev vẫn phục vụ cổng 3000. Build thành công và các địa chỉ trên trả kết quả như trước khi build. Lint và kiểm tra kiểu đạt.
