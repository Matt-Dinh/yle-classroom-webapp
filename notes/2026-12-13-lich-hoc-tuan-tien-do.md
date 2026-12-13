# 13/12/2026 — Tiến độ module lịch học

Đã bổ sung các hàm tính tuần, ngày lặp và kiểm tra giao giờ trong `src/lib/schedule.ts`, cùng kiểm thử đơn vị. Các hàm chưa được kết nối vào ứng dụng.

Kế hoạch tại `plans/261213-2204-lich-hoc-tuan/` vẫn chưa hoàn thành. Chưa thực hiện nâng cấp SQLite, API, giao diện hay thay đổi luồng điểm danh. Cần phát hành đồng thời các phần đó như kế hoạch để tránh tạo buổi trùng hoặc ảnh hưởng dữ liệu cũ.

## Tiếp tục

Đã viết hàm nâng cấp SQLite độc lập và hàm tạo lịch trong giao dịch, cùng kiểm thử dữ liệu cũ, rollback và trùng giờ ở cuối chuỗi. Hai hàm chưa kết nối vào ứng dụng. Câu “Chưa thực hiện nâng cấp SQLite” ở trên nói về việc chưa áp dụng nâng cấp khi chạy ứng dụng. Chưa có API, giao diện, sửa/xóa ca hoặc tích hợp điểm danh.

## Bổ sung

Đã viết thêm hàm sửa và hủy ca theo từng buổi hoặc các buổi tiếp theo, giữ các buổi đã dời riêng và kiểm tra phiên bản. Hàm này vẫn chưa được kết nối vào API hay ứng dụng. Cần tiếp tục kiểm thử các trường hợp khóa, lỗi đầu vào và ghi đồng thời trước khi tích hợp.

## Cập nhật sau triển khai

Các ghi chú về phần chưa kết nối ở trên đã lỗi thời. Module hiện đã nối với SQLite, API, `/schedule`, `/today` và màn hình lớp. Lịch cũ thiếu giờ được giữ nguyên, giáo viên cần rà soát trước khi bổ sung lịch. Đã chạy kiểm thử trên dữ liệu riêng, bao gồm nâng cấp, khóa ghi, điểm danh và sao lưu khôi phục. Giao diện đã được xem ở 360, 768, 1024 và 1440 px, và đã thử tạo lịch lặp, dời và xóa một ca trên dữ liệu thử.

Ma trận nghiệm thu A01–A15 còn các tổ hợp cần kiểm tra thủ công đầy đủ, nhất là mất mạng đúng lúc ghi và các ca rất ngắn hoặc tên dài. Xem kế hoạch để tiếp tục nghiệm thu, không xem tất cả các hộp kiểm là đã đạt.
