---
phase: 1
title: Kho giáo án
status: completed
effort: ''
priority: P2
dependencies: []
---

# Giai đoạn 1 — Kho giáo án

## Mục tiêu

Giáo viên tạo, xem, sửa, tìm và nhân bản giáo án cho cả hai chương trình. Kho là điểm lưu nội dung đã dán hoặc tự nhập trước khi có trình soạn phiếu.

## Thiết kế

- Thêm bảng `lesson_plans` bằng schema khởi tạo hiện có. Lưu tên, chương trình, cấp YLE hoặc khối, chủ đề, mục tiêu, dàn ý, hoạt động, ghi chú, thời lượng tùy chọn, thông tin Unit tương ứng, lớp và ngày dự kiến, thời điểm tạo và cập nhật. Để `worksheet_json` mặc định là phiếu rỗng để giai đoạn 2 có thể mở lại giáo án đã tạo ở giai đoạn này.
- `cambridge_yle` yêu cầu cấp độ YLE và cho phép liên kết `yle_units.id` cùng cấp. `global_success` yêu cầu khối nguyên 1–5 và nhãn Unit hoặc bài tự nhập. Dùng Zod để kiểm tra cặp trường theo chương trình và ngày hợp lệ trên lịch. Trường `class_id` tham chiếu `classes.id`, `planned_date` dùng `YYYY-MM-DD`. Bài mẫu có thể bỏ trống lớp và ngày. Nhiều bài có thể cùng lớp và ngày.
- Dùng truy vấn có tham số để tìm theo tên hoặc chủ đề và lọc kết hợp theo chương trình, cấp YLE hoặc khối, lớp và ngày. Sắp xếp theo lần chỉnh sửa gần nhất. Dùng truy vấn đọc riêng cho chi tiết bài. Cập nhật nguyên tử theo số phiên bản của bài đang mở. Nếu bài đã đổi, giữ nội dung đang nhập và thông báo xung đột. Nhân bản sao chép nội dung đã lưu sang ID mới. Mặc định lớp và ngày trên bản sao để trống để giáo viên gắn buổi mới.
- Tái sử dụng phiên đăng nhập và quyền `teacher` ở cả trang động và API. Trả dữ liệu danh sách vừa đủ để hiển thị, áp dụng quyền ở máy chủ trước khi đọc giáo án. Cho trạng thái rỗng khi chưa có bài hoặc bộ lọc không khớp.

## Các bước triển khai

1. Bổ sung bảng, chỉ mục lớp và ngày, kiểu chung và repository. Tách phép đọc/ghi giáo án khỏi luồng phiên học. Duy trì tương thích với tệp SQLite đang có dữ liệu.
2. Mở đường dẫn `/library/lessons` và trang chi tiết `/library/lessons/[id]`. Dùng `GET` và `POST` ở `/api/lesson-plans`, `PATCH` ở `/api/lesson-plans/[id]` và `POST` ở `/api/lesson-plans/[id]/duplicate`. Kiểm tra các tham số trước khi truy vấn. Trả lỗi xác thực, thiếu bài hoặc dữ liệu không hợp lệ theo mẫu API đang dùng. Giữ nội dung form khi lưu lỗi và chặn bấm lặp trong lúc gửi.
3. Thêm lối vào **Giáo án** từ `LibraryClient`. Tạo màn soạn dùng được khi dán văn bản từ Word/PDF. Hiển thị các trường phù hợp khi chọn chương trình. Bộ lọc đồng bộ với URL để dùng chung cho liên kết từ **Hôm nay**.
4. Đặt liên kết **Giáo án** ở `TodayAttendanceClient`, truyền lớp và ngày từ phiên đang xem. Khi soạn bài ngày tương lai, chỉ ghi ngày lên giáo án. Mở **Hôm nay** để truy cập các bài đã gắn với lớp và ngày của phiên.

## Điểm sửa dự kiến

- Sửa `src/lib/db/connection.ts`, `src/components/teacher/library-client.tsx` và `src/components/teacher/today-attendance-client.tsx`.
- Thêm `src/lib/lesson-plans.ts` cho schema và kiểu dùng chung, `src/lib/db/lesson-plan-repository.ts` cho thao tác SQLite và `src/lib/db/lesson-plan-repository.test.ts` cho kiểm thử nghiệp vụ.
- Thêm trang dưới `src/app/(teacher)/library/lessons/`, Route Handlers dưới `src/app/api/lesson-plans/` và các component soạn trong `src/components/teacher/`.

## Tiêu chí nghiệm thu

- [x] Tạo được bài mẫu Cambridge YLE và bài Global Success lớp 4 với tên Unit tự nhập. Dán văn bản có dấu tiếng Việt, lưu, tải lại và sửa được nội dung.
- [x] Tìm bài theo tên hoặc chủ đề và lọc kết hợp. Link từ **Hôm nay** trả về đúng lớp và ngày, kể cả khi có nhiều bài. Lưu bài cho ngày tương lai vẫn thành công khi lịch chưa có phiên.
- [x] Nhân bản được bài, gắn lớp và ngày cho lần dạy mới. Sửa bản sao giữ nguyên nội dung và thông tin lớp/ngày của bài gốc.
- [x] API từ chối khối ngoài 1–5, Unit sai cấp YLE, lớp không tồn tại hoặc ngày sai. Truy cập URL trực tiếp với phiên trợ giảng hoặc khách nhận kết quả từ chối phù hợp với quyền.
- [x] Khi hai tab cùng mở một bài, tab lưu sau phát hiện xung đột và giữ nội dung đang nhập. Bản lưu trước đó vẫn mở được.
- [x] Chạy kiểm thử repository bằng Vitest với SQLite `:memory:`. Mở một bản sao DB cũ và kiểm tra dữ liệu lớp, Unit, học phí và điểm danh hiện có sau khi khởi tạo schema mới.

## Rủi ro

- `/today` có logic tự tạo phiên trong ngày. Giới hạn phần tích hợp ở liên kết có bộ lọc để giữ thao tác soạn độc lập với tạo phiên, điểm danh và học phí.
- Hai lớp có thể trùng tên hoặc đổi tên. Dùng `classId` để lọc và hiển thị tên hiện tại từ bảng lớp.
