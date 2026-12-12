# Giai đoạn 01 – Dữ liệu, API và màn hình quản lý lớp

**Trạng thái** · Chờ duyệt

## Dữ liệu và API

- [ ] Bổ sung bảng lộ trình với khóa lớp, Unit và vị trí. SQLite tự bổ sung bảng khi mở cơ sở dữ liệu cũ. Bản schema Supabase tham chiếu có migration bổ sung và quyền đọc cho GV/TA, quyền ghi cho GV.
- [ ] Mở rộng `POST /api/classes` để nhận danh sách Unit tùy chọn và thêm `PATCH /api/classes?id=…` cho giáo viên. Kiểm tra Unit tồn tại, đúng cấp YLE và duy nhất. Ghi thông tin lớp và lộ trình trong cùng giao dịch. Giữ ID, slug, học sinh, điểm danh và phiếu học phí khi sửa hoặc lưu trữ.
- [ ] Dùng `DELETE /api/classes?id=…` để lưu trữ theo trạng thái. Giữ lớp trong danh sách lưu trữ và cho xem học sinh của lớp. Loại lớp đã lưu trữ khỏi lựa chọn nhận học sinh mới và nhập CSV. Dữ liệu buổi học đã có và các liên kết đã chia sẻ vẫn truy cập theo quy tắc hiện hành.

## Màn hình và quy tắc

- [ ] Thêm form chung tạo và sửa cho tên, cấp YLE, lịch tuần dạng văn bản, phí mỗi buổi, tổng số Unit dự kiến và danh sách Unit có thể thêm, bỏ hoặc đổi thứ tự. Khi đổi YLE, cập nhật lựa chọn lộ trình theo cấp mới với thông báo rõ ràng. Xác nhận trước khi lưu trữ, hiển thị lỗi tại form và chặn gửi lặp khi đang lưu.
- [ ] Giữ tổng Unit dự kiến và tiến độ lịch sử độc lập với danh sách Unit đã có trong Kho học liệu. Kho mẫu hiện có hai Unit mỗi cấp, trong khi lớp mẫu đã ghi nhận nhiều hơn hai Unit hoàn thành. Tổng dự kiến tối thiểu bằng số Unit đã chọn và số Unit đã hoàn thành.
- [ ] Chọn hình thức thu và kích thước gói khi tạo lớp. Khi sửa, hiển thị hai thông số này và cho sửa phí mỗi buổi. Tiếp tục áp dụng quy tắc hiện hành cho phiếu nháp khi lưu điểm danh, giữ số tiền phiếu đã gửi, chờ xác nhận và đã đóng.

## Kiểm chứng

- [ ] Kiểm tra lưu và đọc lại thứ tự Unit, xử lý Unit sai cấp/trùng/không tồn tại, giữ dữ liệu cũ, đổi cấp, đổi tên giữ slug, lưu trữ giữ liên kết và phân quyền GV/TA.
- [ ] Kiểm tra trên `/classes` luồng tạo, sửa, tải lại, lưu trữ, xem lớp lưu trữ và trạng thái lỗi bằng dữ liệu kiểm thử. Chạy test, lint, typecheck, build và cập nhật trạng thái F1.1 trong tài liệu.

Điểm sửa chính gồm `src/app/(teacher)/classes/page.tsx`, thành phần trang lớp, `src/app/api/classes/route.ts`, kiểu dữ liệu, repository và schema. Việc áp dụng lịch tuần để tự sinh buổi thuộc F1.2/F1.3. Lộ trình này phục vụ lập kế hoạch lớp, các luồng chọn bài dạy, giao bài và học phí tiếp tục dùng quy tắc hiện hành.
