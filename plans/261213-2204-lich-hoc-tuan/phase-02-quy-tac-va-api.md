---
phase: 2
title: Quy tắc và API
status: completed
priority: P2
dependencies:
  - 1
---

# 2 · Quy tắc và API

[Tổng quan](./plan.md)

## Mục tiêu và tệp dự kiến

Tạo `src/lib/schedule.ts` cho phép tính thuần về tuần, ngày, phút, phạm vi lặp và giao giờ. Thêm `src/lib/db/schedule-repository.ts` dùng `getDb()`, cùng các route dưới `src/app/api/schedule/`. Dùng chung kiểm tra Zod và repository cho trang, API và xem trước. Không gọi HTTP vòng về chính server để dựng trang.

## Hợp đồng dữ liệu

| Điểm vào | Đầu vào | Kết quả |
| --- | --- | --- |
| `GET /api/schedule?week=YYYY-MM-DD` | Một ngày trong tuần, mặc định hôm nay | Thứ 2 đầu tuần, ngày hiện tại, các ca của 7 ngày, danh sách lớp tối giản. |
| `POST /api/schedule/preview` | Thao tác tạo, sửa hoặc xóa với dữ liệu giống lần ghi | Số ca, ngày đầu/cuối, danh sách ảnh hưởng, số ngoại lệ bỏ qua, xung đột, phiên bản liên quan. Không ghi. |
| `POST /api/schedule` | `classId, date, startTime, endTime, sessionType` và `repeat` tùy chọn | 201 kèm ID, ngày của các ca được tạo. |
| `PATCH /api/schedule/[id]` | `scope, version`, ngày và giờ mới. Phạm vi nhiều ca gửi thêm `seriesVersion`, chỉ đổi giờ. | 200 kèm số ca và ngày mới. |
| `DELETE /api/schedule/[id]` | Query `scope, version` và `seriesVersion` nếu tác động chuỗi | 200 kèm số ca đã hủy mềm. |

- `requireStaffApi(["teacher", "ta"])` cho GET, chỉ `teacher` cho xem trước và ghi. 401 nếu chưa xác thực, 403 nếu thiếu quyền. Đổi thông báo 403 mặc định trong `src/lib/api-guard.ts` sang câu dùng chung hoặc hỗ trợ thông báo riêng. Không để lỗi lịch nói về học phí.
- Chỉ trả ID, tên lớp, cấp YLE, ngày, giờ, loại, thông tin lặp, phiên bản, lý do khóa và quyền thao tác cần cho UI. Không trả danh sách học sinh, token phụ huynh, ghi chú riêng hay tài chính. Đặt phản hồi lịch riêng tư, không cache dùng chung.
- Dùng `HH:mm` 24 giờ ở API. Khi ghi, từ chối ngày vô lý, chuỗi rỗng, giờ đảo ngược, qua đêm, lớp không hoạt động, ngày trước hôm nay và trường ghi ngoài danh sách. Vẫn cho đọc tuần trong quá khứ. Cho sửa ngày và giờ, giữ lớp và loại cố định sau khi tạo. Nếu chọn nhầm lớp, hủy ca chưa khóa rồi tạo lại.
- 400 cho đầu vào sai kèm trường lỗi, 404 cho ID không có, 409 cho `OVERLAP`, `LOCKED`, `STALE` hoặc `MISSING_TIME`. Phản hồi chứa mã, thông báo tiếng Việt và chi tiết an toàn. Không trả stack trace. Preview hợp lệ về cú pháp có thể trả 200 với `canSave=false` và đầy đủ lỗi nghiệp vụ.

## Quy tắc thao tác

1. **Đọc tuần.** Dùng khoảng từ Thứ 2 đến trước Thứ 2 kế tiếp, theo `session_date` thực. Sắp theo ngày, giờ, tên lớp, ID. Gom ca thiếu giờ riêng. Hủy mềm và ngày nghỉ cũ không nằm trong tổng số ca dạy. Lịch sử lớp lưu trữ theo giai đoạn 4.
2. **Tạo.** Không có `repeat` là ca lẻ. Nếu có, nhận `weekdays` là tập thứ ISO duy nhất và `until` là ngày cuối tính cả ngày đó. Từ `date` đến `until` tối đa 364 ngày tính cả hai đầu, mỗi thứ đã chọn phải sinh được ít nhất một ca. Tạo một chuỗi cho mỗi thứ. Cho tạo `regular` hoặc `makeup`. Mọi ca trong lần lưu cùng thành công hoặc cùng thất bại.
3. **Một ca.** `scope=single` là mặc định. Dời cùng ID, giữ ngày gốc, đánh dấu ngoại lệ nếu thuộc chuỗi. Xóa ghi `cancelled_at`. Không sinh bản thay thế vào ngày cũ. Tăng phiên bản hàng và chuỗi liên quan.
4. **Nhiều ca.** Chỉ cho `scope=following` khi chọn một ca lặp chưa chỉnh riêng. Chọn các ca cùng `series_id` có ngày gốc từ ca được chọn trở đi, bỏ qua ca hủy và ngoại lệ. Không tạo lại các ngày đã xóa. Cho đổi giờ hoặc hủy nhóm này, giữ ngày và thứ. Nêu rõ số ca bị tác động và các ca đã chỉnh riêng vẫn còn lịch. Nếu một ca trong tập đích bị khóa thì từ chối toàn bộ. Thay đổi giờ không kéo dài ngày cuối.
5. **Khóa.** Không sửa hoặc hủy ngày đã qua, ca nghỉ, đã hủy, ca đã có bất kỳ hàng điểm danh nào hoặc `homework_assigned=1`. Xác định từ DB tại thời điểm ghi. Không coi các dòng “có mặt” tạm dựng trong UI là đã điểm danh.

## Chặn trùng giờ và ghi đồng thời

- Với hai ca cùng ngày, trùng khi `newStart < existingEnd && existingStart < newEnd`. So sánh với mọi ca đang chiếm giờ của cô, kể cả ca học bù, đã điểm danh, ngoại lệ, khác lớp và ngoài tuần đang xem. Không lọc theo lớp đang chọn. Hai ca 17:30–19:00 và 19:00–20:00 hợp lệ.
- Tạo tập đích sau thao tác. Loại đúng các ID đang thay thế khỏi dữ liệu đối chiếu, giữ tất cả ngoại lệ ngoài tập đích. Kiểm tra giữa các ca đề xuất và với DB, gom xung đột theo ngày, tên lớp và giờ. Hủy không cần kiểm tra trùng giờ. Ca cũ thiếu giờ xử lý theo giai đoạn 1.
- Dùng truy vấn theo khoảng ngày và nhóm theo ngày trong bộ nhớ. Chỉ lấy các cột cần thiết, tránh truy vấn riêng cho từng buổi. Kiểm tra xung đột ở UI để phản hồi sớm, máy chủ luôn quyết định.
- Khi lưu, dùng `BEGIN IMMEDIATE` trước khi đọc trạng thái, phiên bản, tập ca và lịch xung quanh. Tính lại toàn bộ kết quả kể cả sau preview, cập nhật bản ghi và phiên bản trong cùng giao dịch. Rollback mọi lỗi. Hai tab sửa cùng ca hoặc cùng chuỗi không được ghi đè âm thầm. Nếu client mất phản hồi sau khi lưu, tải lại lịch trước khi cho thử lại.

## Nghiệm thu và rủi ro

- [x] Có test độc lập cho quy tắc giao giờ, chuỗi nhiều thứ, dời và hủy riêng, bỏ qua ngoại lệ.
- [x] Trùng một ngày cuối chuỗi không tạo ca nào và không để lại chuỗi rỗng. Khi sửa, loại ca đang sửa khỏi tập kiểm tra xung đột.
- [x] Hai kết nối kiểm tra khóa ghi và xung đột. Gọi API bằng tài khoản trợ giảng không sửa được DB.
