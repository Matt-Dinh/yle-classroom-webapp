---
phase: 5
title: Kiểm thử và bàn giao
status: in-progress
priority: P2
dependencies:
  - 4
---

# 5 · Kiểm thử và bàn giao

[Tổng quan](./plan.md)

## Mục tiêu

Kiểm chứng các yêu cầu người dùng, nâng cấp dữ liệu cũ và hành vi trên giao diện thật. Tất cả việc trong giai đoạn này dành cho AI triển khai sau khi có mã.

## Thiết lập

1. Dùng Node.js 24 theo [hướng dẫn chạy](../../docs/getting-started.md). Trỏ `SQLITE_DB_PATH` tới tệp thử riêng trước khi khởi động và build, không thử trên dữ liệu đang dùng. Dùng `:memory:` cho test đơn lẻ và tệp tạm cho migration, hai kết nối, sao lưu và khôi phục.
2. Thêm Vitest cho `src/lib/schedule.test.ts`, `src/lib/db/schedule-repository.test.ts`, phần nâng cấp và route. Rà `src/lib/db/repository.test.ts`, `lesson-plan-repository.test.ts`, `sqlite-backup.test.ts` và test quyền hiện có. Cố định giờ hoặc tiêm ngày tham chiếu. Tạo dữ liệu test tường minh thay vì trông chờ mở Hôm nay sinh buổi.
3. Thực hiện [tình huống chính](./plan.md#tình-huống-nghiệm-thu-chính) trên UI. Nếu đồng hồ thật đã qua ngày mẫu, dịch toàn bộ tình huống sang một Thứ 2 sắp tới. Không thay đổi giờ máy người dùng.

## Ma trận nghiệm thu

| Mã | Thực hiện | Kết quả bắt buộc |
| --- | --- | --- |
| A01 | Mở Chủ nhật, tuần giao tháng và năm, kiểm tra gần 00:00 giờ VN trên máy khác múi giờ | Đúng 7 ngày Thứ 2–Chủ nhật. URL và nút Tuần này nhất quán. |
| A02 | Thêm ca lẻ từ ô trống, sửa giờ, dời sang tuần khác, hủy hộp xác nhận rồi xóa thật | Giữ ID lúc dời, hủy thao tác không mất ca, tải lại không hồi sinh ca đã xóa. |
| A03 | Tạo 4 tuần vào Thứ 2 và 5 cùng giờ, đổi riêng một Thứ 2 rồi đổi giờ các Thứ 2 còn lại từ tuần đầu | Đúng 8 ca ban đầu. Buổi chỉnh riêng và toàn bộ Thứ 5 giữ nguyên. Số ca xem trước đúng. |
| A04 | Hủy riêng một buổi, dừng từ một tuần sau, kiểm tra cả buổi dời và ngày gốc | Chỉ tác động tập đã xác nhận. Không sinh lại ca hủy hoặc động vào quá khứ. |
| A05 | Thử trùng hoàn toàn, chồng một phút ở hai đầu, nằm trong, bao trùm, khác lớp, ca bù và ca đã dời | Mọi ca trùng đều bị chặn. Hai ca chạm biên được lưu. Cùng lớp cùng ngày khác giờ hợp lệ. |
| A06 | Đặt một ca trùng duy nhất ở tuần cuối rồi thử tạo chuỗi và đổi giờ hàng loạt | Nêu đúng ngày, lớp, giờ. Không có thay đổi nào trong cả hai lần thử. |
| A07 | Dữ liệu sai, 31/02, giờ bằng nhau, qua đêm, thiếu thứ, thiếu ngày cuối, quá 52 tuần, lớp đã lưu trữ | UI báo đúng trường. Gọi trực tiếp API vẫn bị từ chối. |
| A08 | Hai tab tạo trùng, sửa cùng ca, sửa một ca trong khi tab khác đang dừng chuỗi, bấm lưu hai lần | Không trùng, không ghi đè, không tạo chuỗi dở dang. Có đường tải lại và thử lại. |
| A09 | Khách, trợ giảng, giáo viên thử URL và từng API | Đúng quyền. Không lộ học phí, dữ liệu học sinh hay token qua lịch. |
| A10 | Hai ca cùng lớp trong ngày, vào ca thứ hai từ lịch, lưu điểm danh, mở lại, thử xóa và sửa từ tab cũ | Đúng học sinh và ca. Không sửa được lịch ca đã ghi nhận. Kiểm thử cả thứ tự dời trước, lưu điểm danh sau. |
| A11 | Mở tuần trống, mở Hôm nay và GET attendance liên tục. Tạo ca tương lai rồi mở cổng học sinh và phụ huynh | Không có bản ghi thừa, không thay bài tập, sao, quỹ buổi, học phí hoặc giáo án. |
| A12 | Nâng cấp DB cũ hai lần, thử ca thiếu giờ, lớp có mô tả tự do, lưu trữ lớp có lịch tương lai và thử lỗi giữa migration | Không mất ID, lịch sử, hàng con. Ca đã hủy không giữ chỗ. Không tự biến mô tả thành lịch. |
| A13 | Thử mất mạng lúc lưu, lỗi tải tuần, chuyển tuần nhanh, Back, tải lại, nhấn Escape và dùng bàn phím | Không hiển thị nhầm tuần, mất dữ liệu form khi xảy ra lỗi hoặc gửi lặp khi chưa rõ kết quả. |
| A14 | Kiểm tra 360, 768, 1024, 1440 px, tên lớp dài, ngày kín, ca rất ngắn và ngoài 07:00–21:00 | Đọc và mở được mọi ca, đủ menu theo quyền, không che nút hay tràn ngang. |
| A15 | Sao lưu sau khi tạo chuỗi, dời một ca và hủy một ca. Khôi phục vào tệp mới | So khớp số ca, ID, ngày gốc, ngoại lệ, phiên bản, điểm danh. Kiểm tra toàn vẹn SQLite đạt. |

## Trước khi bàn giao

- [ ] Chạy `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Ghi từng kết quả và lỗi còn tồn tại. Kiểm thử UI bằng `npm run dev` và kiểm tra trang `/design-system` nếu bổ sung primitive hoặc trạng thái.
- [ ] Kiểm tra sao lưu trên dữ liệu thử theo [tài liệu triển khai](../../docs/deployment.md). Trước triển khai thật cần có bản sao phục hồi được, dừng tiến trình cũ và ngăn ghi trong lúc nâng cấp. Nếu nâng cấp lỗi, khôi phục đồng bộ mã và snapshot trước nâng cấp vào tệp riêng rồi đối chiếu trước khi đổi đường dẫn. Không chạy mã cũ trên DB đã bỏ khóa duy nhất cũ.
- [ ] Khi hoàn thành tính năng, cập nhật `docs/function-list.md`, `docs/tech-stack.md`, hướng dẫn thao tác và ghi chú có ngày trong `notes/`. Không đánh dấu hoàn tất toàn bộ F1.2/F1.3 nếu còn phần chưa làm, ví dụ nghỉ lễ.
- [ ] Bàn giao danh sách tệp thay đổi, ảnh lịch desktop và mobile, kết quả A01–A15, kết quả lệnh, giới hạn còn lại và hướng dẫn cô xác nhận lịch từ dữ liệu cũ. Không dùng dữ liệu học sinh thật trong ảnh.
