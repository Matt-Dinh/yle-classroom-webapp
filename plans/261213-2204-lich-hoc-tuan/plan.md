---
title: Sắp xếp lịch học theo tuần
description: >-
  Lịch tuần cho một giáo viên, ca lẻ và lặp, kiểm tra xung đột và đồng bộ điểm
  danh.
status: in-progress
priority: P2
branch: main
tags:
  - feature
  - frontend
  - api
  - database
blockedBy: []
blocks: []
created: '2026-12-13T15:05:30.298Z'
createdBy: 'ck:plan'
source: skill
---

# Sắp xếp lịch học theo tuần

**Bàn giao ngày 13/12/2026 · Chưa triển khai.** Đọc cả 5 giai đoạn trước khi sửa mã. Mọi đường dẫn mã nguồn tính từ gốc dự án.

## Cô giáo sẽ làm được gì?

Mở **Lịch học** để xem toàn bộ các lớp từ Thứ 2 đến Chủ nhật. Bấm ô trống để thêm ca, bấm ca để xem, sửa hoặc xóa. Khi đổi lịch một buổi, cô thấy ngay ngày giờ mới và những tuần còn lại giữ nguyên.

### Yêu cầu đã chốt với người dùng

- Xem mọi ca trong tuần và thêm, sửa, xóa trực tiếp trên lịch.
- Hỗ trợ cả ca lẻ lẫn ca lặp hằng tuần, có thể đổi riêng một buổi.
- Chỉ có một cô dạy. **Chặn trùng giờ trên toàn bộ các lớp**, kể cả trùng một phần hoặc một ngày ở cuối chuỗi. Không có nút bỏ qua.

### Mặc định đề xuất cho bản đầu

| Chủ đề | Quyết định đề xuất |
| --- | --- |
| Lịch | `/schedule`, giờ Việt Nam, tuần bắt đầu Thứ 2. Máy tính dùng lưới giờ × 7 ngày, điện thoại dùng danh sách đủ 7 ngày. |
| Quyền | Giáo viên quản lý lịch, trợ giảng chỉ xem lịch và giữ quyền điểm danh hiện có. |
| Tạo ca | Chọn lớp đang hoạt động, ngày, giờ đầu và cuối trong ngày. Ca thường hoặc học bù. Hai ca liền giờ được phép. |
| Lặp | Chọn một hoặc nhiều thứ cùng giờ, có ngày cuối, gợi ý 12 tuần và giới hạn 52 tuần. Mỗi thứ là một chuỗi riêng để thay giờ Thứ 2 mà không đổi Thứ 5. |
| Sửa hoặc xóa | Mặc định chỉ một ca. Có thể đổi giờ hoặc dừng từ ca đang chọn trở đi trên cùng thứ. Giữ các ngoại lệ đã đổi riêng. Xóa là hủy mềm. |
| Lịch sử | Khóa ca đã điểm danh, đã giao bài hoặc thuộc ngày trước hôm nay. Không phát sinh tiền khi xếp lịch. |
| Dữ liệu cũ | Giữ nguyên lịch sử, cô xác nhận lịch mới từ mô tả cũ. Không tự đoán giờ. |

Để sau bản đầu các việc kéo thả, tự tối ưu thời khóa biểu, quản lý phòng hoặc nhiều giáo viên, ngày nghỉ hàng loạt, đồng bộ Google Calendar, nhắc lịch và thông báo phụ huynh.

## Tình huống nghiệm thu chính

Cô xếp Starters 01 vào 17:30–19:00 Thứ 2 từ 14/12/2026 đến hết 04/01/2027. Lịch hiện 4 ca. Cô dời riêng ngày 21/12 sang Thứ 3 ngày 22/12 lúc 18:00–19:30, rồi xóa riêng ngày 28/12.

| Ngày | Kết quả sau khi tải lại |
| --- | --- |
| 14/12 | Giữ ca 17:30–19:00. |
| 21 và 22/12 | Ngày 21 trống. Ngày 22 có đúng một ca mang nhãn “Đã đổi lịch”. |
| 28/12 | Trống, kể cả khi mở Hôm nay vào ngày này. |
| 04/01 | Giữ ca 17:30–19:00. |

Thêm Movers 02 lúc 19:00–20:00 ngày 22/12 phải báo trùng Starters 01. Đổi thành 19:30–20:30 thì lưu được. Khi thử tự động, cố định ngày hệ thống trước 14/12/2026.

## Thứ tự triển khai

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Dữ liệu và lịch cũ](./phase-01-du-lieu-va-lich-cu.md) | Completed |
| 2 | [Quy tắc và API](./phase-02-quy-tac-va-api.md) | Completed |
| 3 | [Lịch tuần và thao tác](./phase-03-lich-tuan-va-thao-tac.md) | In Progress |
| 4 | [Hôm nay và liên kết lớp](./phase-04-hom-nay-va-lien-ket-lop.md) | In Progress |
| 5 | [Kiểm thử và bàn giao](./phase-05-kiem-thu-va-ban-giao.md) | In Progress |

## Phạm vi trong dự án

- Đọc [AGENTS.md](../../AGENTS.md), [quy chuẩn UI](../../docs/design-guidelines.md), [F1.1–F1.3](../../docs/function-list.md) và [kiến trúc](../../docs/tech-stack.md). Dùng Next.js App Router, TypeScript, Zod, SQLite trên Node.js 24 và Vitest hiện có.
- [Quản lý lớp F1.1](../261212-f11-class-management/plan.md) đang dự kiến cho nhập lịch dạng chữ. Module này dùng lớp hiện có, không chờ F1.1. Khi ghép hai phần, giữ mô tả cũ để đối chiếu, mọi thao tác đổi ca đi qua lịch. Không làm thêm CRUD lớp hay lộ trình Unit.
- [Soạn giáo án](../261212-1351-soan-giao-an/plan.md) gắn lớp và ngày độc lập. Dời ca không tự dời giáo án. Kiểm tra thay đổi cùng chạm vào schema, repository và TeacherShell trước khi ghép.
- Các bước là mốc phát triển nội bộ. Phát hành đồng thời schema, lịch và thay đổi Hôm nay để tránh chạy lẫn logic cũ với dữ liệu mới. Chỉ đánh dấu phần F1.2/F1.3 thực sự đã kiểm chứng.

## Lời giao việc cho AI triển khai

> Đọc AGENTS.md, plan.md và 5 tệp phase trong cùng thư mục. Triển khai lần lượt trên nhánh làm việc hiện tại, giữ các thay đổi sẵn có của người dùng. Dùng các mặc định đề xuất nếu chưa có chỉ dẫn khác. Kiểm tra dữ liệu cũ trên SQLite thử nghiệm, không chạy migration trên tệp thật. Chỉ báo hoàn tất khi đạt tình huống nghiệm thu chính, đã kiểm tra giao diện và báo kết quả từng lệnh ở giai đoạn 5. Nêu rõ phần chưa kiểm chứng và mọi thay đổi so với kế hoạch.
