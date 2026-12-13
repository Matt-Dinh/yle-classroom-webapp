---
phase: 3
title: Lịch tuần và thao tác
status: in-progress
priority: P2
dependencies:
  - 2
---

# 3 · Lịch tuần và thao tác

[Tổng quan](./plan.md)

## Mục tiêu

Cô nhận ra lịch bận và khoảng trống trong tuần ngay khi mở trang. Mọi thao tác thực hiện được từ lịch bằng chuột, cảm ứng hoặc bàn phím.

## Bố cục đề xuất

Minh họa một tuần riêng để hình dung bố cục. Lưới thật đặt thẻ theo phút bắt đầu và chiều dài ca.

```text
Lịch học         3 ca · 4 giờ 30 phút                          [+ Thêm ca]
[‹]  14 – 20/12/2026  [›]    [Tuần này]    [Chọn ngày]

Giờ    T2 14/12    T3 15/12    T4 16/12   T5 17/12    T6 18/12   T7 19/12   CN 20/12
17:30  Starters 01                         Starters 01
       17:30–19:00                         17:30–19:00
19:00              Movers 02
                   19:00–20:30
                   Học bù
```

- **Máy tính.** Thanh công cụ ở trên, tiêu đề 7 ngày ghim trong vùng lịch, cột giờ bên trái. Đánh dấu hôm nay bằng chữ và nền. Dùng mốc giờ và vạch nửa giờ. Mặc định 07:00–21:00, tự mở rộng để chứa ca sớm hoặc muộn nhất. Cho mở cả ngày và nhập giờ tùy ý trong form. Ghim tiêu đề không che hàng đầu.
- **Thẻ ca.** Ưu tiên tên lớp và khoảng giờ, thêm nhãn “Học bù”, “Đã đổi lịch” hoặc “Đã điểm danh” khi phù hợp. Đưa đủ thông tin vào tên truy cập được. Với ca ngắn, dùng nhãn gọn và danh sách chi tiết mở từ tiêu đề ngày, không tăng chiều cao thẻ đến mức che ca liền kề. Nhóm “Chưa có giờ” tách khỏi trục thời gian và thống kê số phút.
- **Khung hẹp.** Chuyển theo chiều rộng vùng nội dung khi 7 cột không còn đọc được. Dải thứ/ngày với số ca cho phép nhảy đến từng ngày. Bên dưới là danh sách đủ 7 nhóm, bao gồm ngày trống, nút thêm theo ngày và từng ca theo thứ tự giờ. Không yêu cầu vuốt ngang để tìm Chủ nhật. Form toàn màn hình có vùng cuộn, nút lưu không bị bàn phím hoặc thanh dưới che.
- URL `/schedule?week=2026-12-14` giữ ngày Thứ 2. Nút tuần trước/sau dịch 7 ngày, “Tuần này” về tuần hiện tại, chọn ngày nhảy đến tuần tương ứng. Tải lại, Back và Forward giữ đúng tuần. Chuyển nhanh phải bỏ qua phản hồi cũ.

## Luồng tương tác

1. **Thêm.** Bấm ô trống để điền ngày và giờ theo nấc 30 phút, hoặc bấm “Thêm ca” để chọn bất kỳ giờ nào. Gợi ý 90 phút, không vượt ngày. Không tự lưu khi bấm ô. Khi thêm từ ngày trống ở điện thoại, điền sẵn ngày đó.
2. **Nhập.** Thứ tự trường gồm lớp đang hoạt động, ngày, giờ bắt đầu, giờ kết thúc, loại ca và “Một lần / Hằng tuần”. Mặc định ca thường một lần. Khi lặp, ngày trở thành “Từ ngày”, tự chọn thứ tương ứng, hiện lựa chọn nhiều thứ và “Đến hết ngày”. Gợi ý 12 tuần tính cả ngày đầu. Xem trước số ca và ngày đầu/cuối theo từng thứ. Cho biết mỗi thứ là một chuỗi riêng. Nút chính ghi “Thêm 8 ca” khi có 8 ca hợp lệ.
3. **Xem và sửa.** Bấm ca để mở chi tiết, hiện giờ, lớp, loại, trạng thái, chuỗi và các nút được phép. Ca hôm nay có “Điểm danh” mở đúng ID. Khi sửa ca lặp bình thường, mặc định “Chỉ ca này”, tùy chọn “Ca này và các Thứ 2 tiếp theo” đổi theo thứ thật. Chọn nhiều ca chỉ cho đổi giờ. Với ca đã đổi riêng chỉ cho thao tác một ca.
4. **Xóa.** Đặt “Xóa ca” tách khỏi “Lưu”. Hỏi lại với tên lớp, ngày, giờ, phạm vi và số ca sẽ xóa. Ví dụ “Xóa 5 ca Starters 01 lúc 17:30 các Thứ 2 từ 21/12? 1 ca đã dời riêng vẫn được giữ.” Nút an toàn “Giữ lại”, nút xác nhận “Xóa 5 ca”. Đóng hoặc nhấn Escape không ghi.
5. **Khi lỗi.** Giữ dữ liệu vừa điền. Chỉ rõ “Trùng Movers 02, Thứ 5 ngày 17/12, 17:30–19:00. Cô chọn giờ khác nhé.” Với chuỗi, liệt kê ngày trùng và cho mở toàn bộ nếu dài. Không cho lưu một phần. Nếu dữ liệu thay đổi ở tab khác, cho tải lại trước khi xác nhận lại. Khóa nút gửi trong lúc lưu.
6. **Sau thành công.** Làm mới dữ liệu từ máy chủ, cập nhật tổng số ca và thời lượng. Dời ca ra ngoài tuần thì báo ngày mới kèm “Xem tuần mới”. Xóa ca trả focus về nút thêm của ngày. Form có thay đổi chưa lưu cần xác nhận khi bỏ.
7. **Trạng thái khác.** Tuần trống vẫn có đủ ngày và “Thêm ca”. Chưa có lớp thì đưa giáo viên tới `/classes`. Có lớp chưa xếp lịch thì cho xem mô tả cũ. Lỗi tải tuần có “Thử lại”. Trợ giảng và ca khóa có lý do chỉ xem, ẩn thao tác ghi.

## Tệp và quy chuẩn

- Thêm `src/app/(teacher)/schedule/page.tsx` dựng tuần đầu ở server, kiểm tra phiên đăng nhập trước khi lấy dữ liệu. Tách client, lưới tuần, danh sách mobile và hộp thoại trong `src/components/teacher/`. Dùng CSS Grid và vị trí theo phút. Chưa cần thêm thư viện lịch.
- Trong `src/components/teacher-shell.tsx`, đặt “Lịch học” sau “Hôm nay”. Thay `visibleItems.slice(0, 4)` bằng danh sách mobile rõ ràng gồm Hôm nay, Lịch, Lớp học, Học liệu và Học phí nếu là giáo viên. Cân lại số cột. Giữ lối tắt Thi thử, Dashboard và Cài đặt theo quyền hiện tại.
- Theo [design system](../../docs/design-guidelines.md), dùng `Button`, `ButtonLink`, `Panel`, `TextField`, `ss-field`, `YleLevelBadge`, `tabular-nums` và token ở `src/app/design-tokens.css`. Giữ lề của TeacherShell. Bổ sung mẫu dùng chung còn thiếu trong `src/components/ui` và trình diễn primitive hoặc trạng thái mới bằng component thật trong `src/app/design-system/page.tsx`.

## Nghiệm thu và rủi ro

- [ ] Không tràn trang ở 360, 768, 1024 và 1440 px. Ca ngắn, liền nhau, rất sớm, rất muộn, tên dài đều xem và mở được.
- [ ] Phím Tab đến được nút thêm, thẻ ca và điều hướng mà không phải đi qua hàng trăm ô. Hộp thoại quản lý focus, lỗi đọc được, mục tiêu chạm chính từ 44 px và tương phản chữ thường tối thiểu 4,5:1.
- [ ] Đổi tuần hoặc đóng form không tự ghi. Nút chính, số lượng xem trước và kết quả trên lịch khớp nhau.
