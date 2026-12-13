---
phase: 4
title: Hôm nay và liên kết lớp
status: in-progress
priority: P2
dependencies:
  - 3
---

# 4 · Hôm nay và liên kết lớp

[Tổng quan](./plan.md)

## Mục tiêu

Một ca xuất hiện đúng ngày giờ từ lịch tuần đến lúc điểm danh. Việc xếp lịch không thay đổi học phí, bài luyện hoặc lịch sử của học sinh.

## 1. Đổi luồng Hôm nay

- Trong `src/lib/db/repository.ts`, bỏ vòng `INSERT OR IGNORE` theo mọi lớp trong `listTodayOrRecentSessions()`. Đổi sang đọc các ca có hiệu lực đúng ngày Việt Nam của lớp đang hoạt động, loại ngày nghỉ, sắp giờ tăng dần, ca cũ chưa có giờ ở nhóm cuối. Dùng chung điều kiện với lịch tuần. Giữ mã che token phụ huynh của trợ giảng.
- Cập nhật cả `src/app/(teacher)/today/page.tsx` và GET `src/app/api/attendance/route.ts`. Cả hai đều chỉ đọc. Giữ tên hàm cũ hoặc cập nhật mọi chỗ gọi và test khi đổi tên. Đảm bảo lịch mới có Unit rỗng vẫn chọn được Unit theo đúng cấp.
- `src/components/teacher/today-attendance-client.tsx` đang chọn `initialSessions[0]`. Đọc `/today?sessionId=…` và chọn đúng ca cùng học sinh đầu tiên thuộc ca đó. Nếu ID đã dời, bị hủy hay không thuộc hôm nay, báo rõ rồi cho chọn ca khác, tránh nhập nhầm. Tab ghi giờ và lớp, phân biệt hai ca cùng lớp trong ngày. Giữ nguyên luồng chọn Unit, trình chiếu, giao bài và lưu điểm danh.
- Khi không có ca, hiện “Hôm nay chưa có ca học” và liên kết sang tuần hiện tại. Chỉ mời tạo lớp nếu thực sự chưa có lớp hoạt động. Từ cả hai trang có đường đi qua lại. Sau khi lưu lịch, làm mới dữ liệu lịch và Hôm nay, kiểm tra cả khi quay lại trang đã mở trước đó.
- Với ca cũ thiếu giờ của hôm nay, vẫn hiển thị dữ liệu đã ghi. Ca chưa khóa cần giáo viên bổ sung giờ từ lịch trước khi điểm danh lần đầu. Không cho trợ giảng tự gán giờ. Nếu đã khóa vì có điểm danh hoặc đã giao bài, cho tiếp tục ghi điểm danh hôm nay theo quyền hiện hành mà không bắt sửa giờ.

## 2. Ngăn ghi điểm danh sai ca

1. `saveSessionAttendance()` hiện đọc ca trước khi mở giao dịch. Chuyển kiểm tra ca và lớp vào giao dịch ghi. Gửi `sessionId` cùng phiên bản lịch khi POST điểm danh. Xử lý trường hợp ca bị dời, đã hủy, nghỉ, khác ngày hiện tại, lớp ngừng hoạt động hay phiên bản đã đổi. Trả 409 có hướng dẫn cập nhật, không ghi một phần. Kiểm tra cả API gọi thẳng.
2. Kiểm tra quan hệ học sinh và lớp như hiện có. Khi lưu điểm danh hoặc giao bài, cập nhật phiên bản ca và chuỗi trong cùng giao dịch, trả phiên bản mới để client tiếp tục lưu. Không dùng khóa sửa lịch để chặn cô cập nhật điểm danh hợp lệ của hôm nay.
3. Nếu điểm danh lưu trước, thao tác xóa hoặc dời phải bị từ chối. Nếu xóa hoặc dời trước, tab điểm danh cũ phải bị từ chối. Tránh xóa mất bản nháp người dùng khi báo xung đột. Không tự chuyển bản nháp sang ca khác.

## 3. Liên kết lớp và lịch hiện có

- Trong `src/components/teacher/classes-client.tsx`, thêm “Xếp lịch” mở `/schedule?classId=…` với lớp chọn sẵn khi thêm ca. Không dùng tham số này để ẩn lớp khác. Dưới thẻ lớp hiển thị tóm tắt buổi tới theo ca thật, truy vấn gộp, bổ sung dữ liệu qua trang lớp hoặc API liên quan.
- Với lớp chưa có ca, hiện mô tả cũ bên cạnh “Thiết lập lịch”. Mở form với tên lớp và mô tả để cô đối chiếu, chọn các thứ, thời gian và khoảng áp dụng rồi xem trước. Không tự phân tích chuỗi và tự ghi. Đối chiếu ca cũ cùng ngày, xử lý ca thiếu giờ chưa khóa trước khi lưu trùng lớp và ngày. Khi ca đó đã khóa và thiếu giờ, giữ nguyên, cảnh báo cô rà soát trực tiếp trước khi thêm ca khác.
- Tách ý nghĩa `schedule_text` vì `src/app/page.tsx` đang dùng nó trên trang công khai. Đề xuất giữ nguyên nội dung đã công khai và đổi nhãn trường tạo lớp thành “Mô tả lịch công khai” kèm chú thích nhập chữ không tạo ca. Cho để trống khi tạo lớp, đồng bộ `src/app/api/classes/route.ts` và giá trị chuỗi rỗng ở DB. Không đẩy ghi chú, ca bù hay lịch riêng lên trang công khai. Nêu rõ mô tả này có thể khác lịch nội bộ.
- Với `archiveClass()`, trước khi lưu trữ cho cô biết số ca sẽ hủy và yêu cầu xác nhận. Khi thực hiện, kiểm tra lại trong giao dịch và hủy mềm các ca từ hôm nay chưa khóa của lớp. Từ chối nếu số ca đã đổi hoặc có ca tương lai bị khóa. Giữ ca đã ghi nhận của hôm nay và quá khứ trong lịch sử, ca có giờ đã dạy hôm nay vẫn chiếm giờ. Không nhận lịch mới cho lớp `paused` hoặc `archived`. Nếu có luồng tạm dừng lớp, xử lý ca chưa dạy tương tự, không tự hồi sinh ca khi mở lại lớp.

## 4. Rà soát bên đọc dữ liệu

- `src/lib/db/repository.ts` có truy vấn chọn Unit học sinh theo bài đã giao và ngày giảm dần. Loại ca tương lai, đã hủy và nghỉ khỏi gợi ý. Giữ ưu tiên bài đã giao, thêm giờ và ID để phân định nhiều ca cùng ngày. Rà lại truy vấn buổi gần nhất của phụ huynh và cảnh báo vắng liên tiếp.
- `src/lib/excel-export.ts` cần phân biệt hai lần điểm danh cùng ngày bằng giờ hoặc ID. Không đưa ca chỉ mới dự kiến vào thống kê điểm danh. Kiểm tra học phí tiếp tục dựa trên điểm danh, giữ logic chênh lệch sao, quỹ bù, gói buổi và bảo vệ phiếu đã gửi, chờ xác nhận, đã đóng.
- Giữ giáo án độc lập theo lớp và ngày. Nếu dời ca, nhắc cô kiểm tra giáo án của ngày cũ. Không tự sao chép, xóa hay cập nhật giáo án vì một lớp có thể có nhiều bài cùng ngày.

## Nghiệm thu và rủi ro

- [ ] Mở Hôm nay và GET attendance nhiều lần không tăng số hàng. Ngày không có lịch không tự sinh buổi. Từ lịch mở đúng ca thứ hai cùng lớp.
- [ ] Không thể dùng tab cũ để điểm danh ca đã dời hoặc xóa. Không thể dùng lịch làm mất dữ liệu đã ghi. Tạo cả học kỳ không làm thay đổi Unit đang luyện hoặc phiếu phí.
- [ ] Dữ liệu cũ vẫn đọc được, mô tả công khai không vô tình lộ ca nội bộ. Tạo mới, lưu trữ và phân quyền lớp đã được kiểm thử.
