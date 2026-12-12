---
phase: 3
title: Kiểm chứng và sao lưu
status: in-progress
effort: ''
priority: P2
dependencies:
  - 1
  - 2
---

# Giai đoạn 3 — Kiểm chứng và sao lưu

## Mục tiêu

Kiểm chứng quy trình thực tế cho hai chương trình và chạy thử sao lưu, khôi phục trước khi lưu giáo án thật trên máy chủ.

## Thiết kế

- Chạy bản dùng thử với cơ sở dữ liệu SQLite riêng trên ổ bền vững. Chọn và xác nhận `SQLITE_DB_PATH` trước khi khởi chạy. Tạo bản sao trước khi nâng cấp từ DB cũ. Tái sử dụng `createLocalDbBackup()` và `VACUUM INTO` để lấy snapshot thống nhất của SQLite đang chạy.
- Gửi snapshot hoàn chỉnh sang nơi lưu ngoài máy chạy ứng dụng, giới hạn người đọc và bảo vệ dữ liệu của toàn bộ DB. Chọn lịch và thời hạn giữ theo nhu cầu sử dụng. Theo dõi lần chuyển bản sao thành công và lỗi. Workflow `pg_dump` hiện phục vụ PostgreSQL, vì vậy việc sao lưu SQLite dùng snapshot riêng.
- Diễn tập khôi phục vào một đường dẫn SQLite khác trên bản thử. Kiểm tra tính toàn vẹn và mở lại bài gốc, bản nhân bản, từng chế độ xem và các dữ liệu ứng dụng có sẵn. Xác nhận thời điểm snapshot mới nhất có thể phục hồi.

## Các bước triển khai

1. Chạy `npm run lint`, `npm run typecheck`, `npm test` và `npm run build`. Khởi động bản build với DB dùng thử. Xác nhận luồng Kho Học liệu, **Hôm nay**, điểm danh và đăng nhập của giáo viên/trợ giảng hoạt động theo quyền hiện có.
2. Chuẩn bị một buổi Cambridge và một buổi Global Success với tài liệu mẫu. Thử nhập/dán dàn ý, tạo câu, sửa, in thử trên trình duyệt và máy in cô dùng, đánh giá đáp án, tìm theo ngày dạy và nhân bản cho buổi kế tiếp. Ghi lại thời gian từ mở dàn ý tới có PDF so với cách chat rồi tạo tệp. Quan sát việc giữ câu và các lựa chọn sát nhau khi in nhiều trang.
3. Cấu hình sao lưu SQLite theo môi trường đã chọn. Ghi cách xác nhận đường dẫn thực tế, tạo snapshot, kiểm tra và chuyển sang nơi lưu ngoài máy. Chạy một lần trước khi mở bản dùng thật và thử đọc bản sao với ứng dụng khởi chạy trên đường dẫn DB riêng.
4. Chuẩn bị hướng dẫn vận hành. Ghi vị trí dữ liệu, cấu hình AI cần thiết, cách xem tình trạng backup, vị trí bản sao, cách xác minh khôi phục và cách quay về bản chạy trước khi cần. Xác nhận giáo viên in và tìm lại bài đã lưu trước khi dùng cho các lớp đang dạy.

## Điểm sửa dự kiến

- Dùng `src/lib/db/connection.ts` và `src/app/api/maintenance/route.ts` làm điểm nối với snapshot hiện tại. Dùng lệnh hoặc tác vụ trên máy chủ tương ứng với môi trường triển khai để chuyển bản sao.
- Cập nhật `docs/deployment.md` với cách chạy thử, sao lưu và diễn tập khôi phục SQLite. Kiểm tra riêng `public/sw.js` và `.github/workflows/daily-backup.yml` khi rà soát đường phục vụ dữ liệu và sao lưu.

## Tiêu chí nghiệm thu

- [x] Lint, kiểm tra kiểu, kiểm thử và build hoàn tất. Tìm theo lớp/ngày từ **Hôm nay**, in phiếu và mở đáp án thành công cho cả hai chương trình trên bản dùng thử.
- [ ] Giáo viên hoàn thành được hai buổi thử, đo thời gian soạn đến in, rồi tự tìm và nhân bản được một giáo án cho buổi tiếp theo.
- [ ] Snapshot SQLite lấy trong lúc app chạy có bản sao xác minh được ngoài máy. Mở được giáo án, phiếu, đáp án và dữ liệu lớp từ bản khôi phục riêng. Thử lỗi chuyển bản sao và xác nhận có dấu hiệu nhận biết để chạy lại.

## Rủi ro

- Snapshot chứa dữ liệu lớp, học sinh và học phí. Dùng nơi lưu có quyền truy cập giới hạn và thử khôi phục với bản riêng để bảo vệ dữ liệu thật.
- Trình duyệt và máy in có thể xử lý lề, tỷ lệ và ngắt trang khác nhau. Chốt kết quả trên thiết bị cô dùng trong buổi thử.

## Xác minh ngày 12/12/2026

- `backup:sqlite` và `restore:sqlite` đã qua kiểm thử với tệp mẫu có dữ liệu WAL. Đã thử đường dẫn đích lỗi, sai khóa, bản mã bị sửa và tệp khôi phục đã tồn tại.
- Đã sao lưu khi máy chủ thử đang chạy và khởi động bản build production với tệp khôi phục riêng. SQLite báo toàn vẹn. Giáo viên mở được ba lớp mẫu, bài Cambridge, bài Global Success và bản nhân, gồm trang giáo án, phiếu và đáp án. Bản in học sinh giữ nội dung riêng.
- Còn nghiệm thu trên máy in của giáo viên, đo hai buổi thật và xác minh đồng bộ đến nơi lưu riêng ngoài máy. Môi trường local chưa đặt `SQLITE_BACKUP_DIR`. [Hướng dẫn chạy thử, sao lưu và khôi phục](../../docs/deployment.md)
