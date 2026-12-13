# 1. Function List Chi tiết — Web App Trợ lý số Lớp Tiếng Anh Cambridge YLE

Tài liệu tổng hợp trạng thái triển khai và mục tiêu nghiệp vụ của Anh Ngữ Miss Trang. Kế hoạch 4 Bảng đặt ra ba nguyên tắc thiết kế hệ thống. [Bảng kế hoạch gốc](../KeHoach_WebApp_TiengAnh_YLE_4Bang_TuDuyHeThong.xlsx)

- **Single Source of Truth (Không nhập liệu 2 lần):** Một thao tác điểm danh/nhận xét tự động liên thông Học phí ↔ Bài tập về nhà ↔ Phiếu Phụ huynh ↔ Dashboard.
- **Tốc độ tối đa cho Giáo viên:** Thao tác trên Mobile/iPad ≤ 30 giây điểm danh, ≤ 2 phút chốt nhận xét & giao bài cả lớp (tối đa 3 chạm/bé).
- **Zero-Friction cho Trẻ em & Phụ huynh:** Trẻ 6–11 tuổi đăng nhập bằng Avatar + PIN 4 số; Phụ huynh xem báo cáo qua 1 link trên Zalo (≤ 3 giây, không cài app, không cần đăng ký).

---

## Bảng tổng hợp trạng thái triển khai

**41 tính năng:** 8 đã làm, 32 làm một phần, 1 chưa làm.

Đối chiếu mã nguồn ngày 12/12/2026. **Đã làm** là luồng sử dụng chính đã được triển khai. **Làm một phần** là đã có luồng sử dụng hoặc thành phần liên quan, kèm phần còn thiếu ở từng dòng. **Chưa làm** là chưa tìm thấy luồng thực hiện tính năng. Các mục tiêu về thời gian thao tác, tốc độ tải, thiết bị và kết quả pilot cần được đo riêng.

| Mã | Tính năng | Trạng thái | Hiện có và phần còn thiếu |
| :--- | :--- | :--- | :--- |
| F0.1 | Đăng nhập Giáo viên bảo mật | Đã làm | `/login` hỗ trợ email và mật khẩu cho GV/TA, cookie phiên và giới hạn lần thử. Magic Link chưa có. |
| F0.2 | Phân quyền 4 vai trò (RBAC) | Làm một phần | Có quyền GV/TA, phiên PIN cho HS và link token cho PH. TA bị chặn học phí, cài đặt và xuất Excel, đồng thời vẫn được vào Kho học liệu và chấm thi, rộng hơn phạm vi TA trong đặc tả. |
| F0.3 | Cấu hình quy chuẩn lớp học | Làm một phần | `/settings` chỉnh được tag nhận xét và thông tin ngân hàng. API có trường mặc định học phí và số buổi nhưng màn hình tạo lớp chưa lấy các giá trị đó. Chưa có cấu hình quy tắc bảo lưu/học bù. |
| F1.1 | Quản lý lớp học (CRUD) | Làm một phần | `/classes` có xem, tạo, lưu trữ lớp, hiển thị sĩ số và tiến độ Unit. Chưa có sửa lớp hay thiết lập lộ trình Unit riêng cho từng lớp trên giao diện. |
| F1.2 | Lịch dạy hôm nay | Làm một phần | `/today` đọc các ca đã xếp cho hôm nay, cho điểm danh, chọn Unit, mở trình chiếu và gợi ý từ hay sai theo lớp. Chưa nêu tên 2–3 bé cần lưu ý từ buổi trước. |
| F1.3 | Quản lý buổi học | Làm một phần | `/schedule` xem lịch tuần, tạo ca lẻ hoặc lặp theo khoảng ngày, thêm ca bù, đổi giờ và hủy ca chưa ghi nhận. Chặn ca trùng giờ giữa các lớp. Chưa có thao tác đánh dấu nghỉ lễ hàng loạt. |
| F1.4 | Hồ sơ học sinh (CRUD) | Làm một phần | Có tạo, xem và lưu trữ hồ sơ. Chưa có chỉnh sửa thông tin chung, chuyển lớp, đổi PIN hoặc chuyển trạng thái bảo lưu từ hồ sơ. |
| F1.5 | Nhập nhanh và import danh sách | Làm một phần | `/classes` có form thêm học sinh và dán CSV hàng loạt. Chưa nhập trực tiếp từ tệp Excel hoặc CSV. |
| F1.6 | Quy trình nhận học sinh mới | Làm một phần | Form tạo học sinh có ghi chú test đầu vào và chọn cấp độ thủ công. Hệ thống cấp PIN và tạo link PH để sao chép. Chưa có bài test đầu vào hoặc luồng ghi điểm và xếp trình độ theo kết quả. |
| F1.7 | Hồ sơ năng lực số hóa | Làm một phần | Hồ sơ có điểm danh, nhận xét, từ hay sai, số lượt luyện và kết quả khiên gần nhất. Chưa hiện điểm từng bài luyện và biểu đồ tiến độ qua nhiều đợt. |
| F1.8 | Điểm danh 1 chạm | Đã làm | `/today` mặc định có mặt cho học sinh chưa điểm danh, có nút đánh dấu cả lớp và nút chạm để chuyển qua 5 trạng thái. |
| F1.9 | Quỹ buổi nghỉ và xếp học bù | Làm một phần | Tự cộng/trừ quỹ theo điểm danh, cho phép điều chỉnh tay và cảnh báo tồn trên 3 buổi. Chưa xếp ca riêng hoặc ghi nhận học bù ở lớp khác. |
| F1.10 | Nhận xét nhanh bằng tag | Đã làm | GV/TA chọn tag mẫu, nhập ghi chú tự do cho từng bé và lưu cùng điểm danh. |
| F1.11 | Giao bài Unit 1 chạm cho cả lớp | Làm một phần | Nút giao bài ở `/today` lưu Unit cho buổi học và cổng HS ưu tiên bài được giao. Phiếu PH chỉ mở cổng lớp qua link chung, chưa chỉ rõ nhiệm vụ đã giao theo Unit. |
| F1.12 | Tự động tính học phí theo 2 mô hình | Làm một phần | Điểm danh cập nhật phiếu nháp theo tháng hoặc gói và trừ số buổi còn lại. Chưa có cảnh báo khi còn tối đa 2 buổi. |
| F1.13 | Điều chỉnh học phí có lý do | Đã làm | `/tuition` cho nhập số tiền cộng/trừ, bắt buộc có lý do khi số tiền điều chỉnh khác 0 và khóa phiếu đã đóng. |
| F1.14 | Sinh phiếu thu và VietQR | Đã làm | Phiếu học phí sinh ảnh VietQR với tài khoản, số tiền và nội dung chuyển khoản. PH có thể tải ảnh PNG. |
| F1.15 | Theo dõi trạng thái thu và đối soát | Làm một phần | Có trạng thái phiếu, cảnh báo quá hạn trên 10 ngày, xác nhận đã đóng và tổng thu. API hỗ trợ trạng thái Đã gửi nhưng nút sao chép tin nhắc chưa cập nhật trạng thái và giao diện chưa có thao tác đánh dấu riêng. |
| F2.1 | Cây giáo trình 3 cấp độ YLE | Làm một phần | `/library` phân cấp Starters, Movers, Flyers, có Unit, từ vựng, ngữ pháp và mục tiêu. Dữ liệu mẫu mới có 6 Unit, gồm 2 Unit/cấp độ so với mục tiêu 15 Unit. |
| F2.2 | Quản lý flashcard hình ảnh và audio | Làm một phần | Có thêm thẻ với hình minh họa có sẵn, IPA, nghĩa và câu mẫu. Phát âm dùng giọng `en-GB` của trình duyệt. Chưa có tải lên MP3 hoặc tạo và lưu audio riêng cho thẻ. |
| F2.3 | Import học liệu hàng loạt từ Excel/CSV | Làm một phần | `/library` nhập hàng loạt từ vựng và câu mẫu bằng cách dán CSV vào Unit. Chưa nhập trực tiếp từ tệp Excel hoặc CSV. |
| F2.4 | Chế độ trình chiếu lớp học | Làm một phần | Có màn hình thẻ lớn, lật thẻ, chế độ nghe chậm và lọc từ hay sai. Danh sách từ sai lấy toàn hệ thống, chưa lấy riêng buổi trước của lớp đang dạy. Chưa có nút toàn màn hình. |
| F2.5 | Bộ công cụ tương tác lớp học | Làm một phần | Có bảng sao, vòng quay và hẹn giờ 1/3/5 phút. Sao trên màn hình trình chiếu chỉ lưu tạm và vòng quay lấy học sinh cùng cấp độ, chưa lọc theo danh sách có mặt. |
| F2.6 | PDF offline và cache audio theo Unit | Làm một phần | Kho học liệu có in hoặc lưu PDF qua hộp thoại trình duyệt. PWA cache tài nguyên tĩnh, chưa tải sẵn ảnh và MP3 theo Unit để dạy offline. |
| F2.7 | Ngân hàng bài tập ngắn theo Unit | Chưa làm | Mini-game dùng từ vựng Unit để sinh bài. Phiếu in lưu cùng giáo án. Giáo viên chưa có kho câu hỏi riêng để quản lý và dùng lại theo Unit. |
| F2.8 | Thi thử Cambridge YLE (15 Khiên) | Làm một phần | `/exams` cho GV nhập điểm Listening và Reading & Writing, chấm Speaking, quy đổi khiên và in phiếu. Chưa có luồng HS làm đề, tự chấm câu đóng hoặc GV rà câu mở. |
| F3.1 | Đăng nhập bằng Avatar và PIN 4 số | Đã làm | Học sinh có thể chọn lớp đang mở trên trang chủ. `/play/[classSlug]` có danh sách Avatar và tên, bàn phím số và giới hạn lần thử PIN. |
| F3.2 | Bản đồ nhiệm vụ 5–10 phút | Làm một phần | Cổng HS hiển thị Unit đang luyện và các thẻ trò chơi lớn. Có giọng hướng dẫn nhập PIN và đọc từ mẫu, chưa có giọng đọc hướng dẫn nhiệm vụ tự động. |
| F3.3 | Bộ mini-game YLE tự chấm | Làm một phần | Có đủ bốn chế độ: Flashcard, Nghe–Chọn, Xếp chữ và Đọc–Chọn Đúng/Sai. Phần Đọc chưa có câu điền từ. |
| F3.4 | Tích sao và huy hiệu | Làm một phần | Có phản hồi khi chơi, thưởng sao và dùng chung tổng sao từ lớp và bài luyện. Chưa có bộ sưu tập huy hiệu hoặc mở khóa Avatar. |
| F3.5 | Lưu vết từ hay sai | Làm một phần | Ghi từ sai từ bài luyện và tổng hợp lên hồ sơ, `/today` và Dashboard. Chưa có vòng ôn lại các từ sai dành riêng cho HS ở cuối bài. |
| F3.6 | Luyện nói Speaking bằng ghi âm ngắn | Làm một phần | HS có câu mẫu, ghi âm tối đa 30 giây, nghe lại và nộp. GV nghe, chấm sao và nhận xét ở `/exams`. API hiện nhận bản ghi từ 1 giây, chưa áp dụng mức tối thiểu 15 giây. |
| F3.7 | Cổng Phụ huynh 1-Link | Làm một phần | Có link riêng, buổi gần nhất, nghe từ vựng, số lượt luyện, quỹ bù, kết quả khiên gần nhất và phiếu VietQR. Chưa hiện điểm từng bài, lịch học kế tiếp hoặc tiến độ khiên qua các đợt. |
| F3.8 | Copy tóm tắt gửi Zalo | Đã làm | `/today` sao chép tóm tắt từng bé gồm Unit, nhận xét và link mở bài ôn/phiếu PH. Màn hình học phí có nút sao chép tin nhắc riêng. |
| F3.9 | Theo dõi lượt mở báo cáo PH | Làm một phần | Ghi thời điểm xem và tính tỷ lệ PH đã mở trên Dashboard. Tỷ lệ hiện tính trên toàn bộ lịch sử, chưa lọc tuần/tháng. |
| F4.1 | Dashboard quản trị 8 chỉ số | Làm một phần | Có 8 KPI cho GV. Một số cách tính còn lệch đặc tả, gồm chuyên cần và bài luyện tính trên toàn bộ lịch sử, tiến độ dùng ngưỡng % Unit và backup xét trong 7 ngày. |
| F4.2 | Danh sách việc cần chú ý hôm nay | Làm một phần | Có cảnh báo nghỉ 2 buổi, copy tin hỏi thăm, nợ học phí, tồn bù và danh sách từ sai tổng hợp. Chưa có cảnh báo bé chưa làm bài trong 2 tuần hoặc lọc từ sai theo từng lớp. |
| F4.3 | Xuất dữ liệu Excel 1 chạm | Đã làm | `/settings` tải tệp `.xlsx` có 4 sheet: học sinh, điểm danh, học phí/công nợ và kết quả YLE. |
| F4.4 | Backup hằng ngày và email Chủ nhật | Làm một phần | Có nút sao lưu SQLite cục bộ và lệnh sao lưu mã hóa để lập lịch ngoài ứng dụng. Workflow GitHub sao lưu PostgreSQL khi được cấu hình. Chưa xác minh lịch sao lưu trên môi trường triển khai và chưa có gửi Excel định kỳ qua email hoặc Google Drive. [Quy trình SQLite](deployment.md#sao-lưu-sqlite-ngoài-máy-chạy-ứng-dụng) |
| F4.5 | Dọn audio Speaking quá 60 ngày | Làm một phần | API xóa dữ liệu audio quá 60 ngày, giữ điểm và nhận xét. Có nút chạy tay và bước gọi tự động trong workflow khi cấu hình. Chưa xác minh lịch tự động trên môi trường triển khai. |
| F4.6 | Hướng dẫn 1 trang trong app | Làm một phần | Có hướng dẫn dạng văn bản ở `/settings`. Chưa có ảnh minh họa và 3 video, còn TA chưa truy cập được trang này. |

### Kho giáo án dành cho giáo viên

Trong giáo án, mục **Phiếu bài tập** hỗ trợ câu chọn đáp án, điền từ và trả lời ngắn. Giáo viên có thể soạn tay hoặc duyệt từng câu AI gợi ý dựa trên dàn ý. Sau khi lưu, **In phiếu A4** mở bản dành cho học sinh, còn **Xem đáp án** mở đáp án theo cùng thứ tự câu. [Cách bật AI và sao lưu SQLite](deployment.md)

Trong **Kho Học liệu → Giáo án**, giáo viên có thể tạo bài, dán nội dung cũ để chỉnh sửa, tìm theo tên hoặc chủ đề, lọc theo chương trình, cấp hoặc khối, lớp và ngày dạy, rồi nhân bản bài cho lần dạy sau. Với Cambridge YLE, giáo viên có thể chọn một Unit sẵn có cùng cấp. Với Global Success, giáo viên chọn khối 1–5 và tự nhập Unit hoặc tên bài. Liên kết **Giáo án** ở màn hình **Hôm nay** mở danh sách theo lớp và ngày đang xem. [Giai đoạn 1 — Kho giáo án](../plans/261212-1351-soan-giao-an/phase-01-kho-gi-o-n.md)

---

## Tổng quan Luồng Vận hành Khép kín (B1 → B6 ↺)

```mermaid
flowchart LR
    B1["B1. Trước buổi (5p)\nMở lịch hôm nay · Chọn Unit\nCảnh báo từ buổi trước hay sai"] --> B2["B2. Trong buổi (60–90p)\nĐiểm danh 1 chạm · Chiếu Flashcard\nCộng sao · Vòng quay · Timer"]
    B2 --> B3["B3. Cuối buổi (2–3p)\nTick 2–3 tag nhận xét\nBấm 1 nút Giao bài Unit"]
    B3 --> B4["B4. Sau buổi (Tự động)\nCập nhật quỹ buổi & học phí\nSinh Link PH + VietQR + Copy Zalo"]
    B4 --> B5["B5. Ở nhà (5–10p/ngày)\nBé vào Avatar + PIN 4 số\nChơi mini-game YLE · Tích sao"]
    B5 --> B6["B6. Khép vòng (Dashboard)\n8 chỉ số Xanh–Đỏ · Top từ hay sai\nCảnh báo bé nghỉ/chưa làm bài"]
    B6 --> B1
```

---

## Phân hệ 0: Tài khoản, Phân quyền & Cấu hình Nền tảng (`TC4`)

| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F0.1** | Đăng nhập Giáo viên bảo mật | Đăng nhập bằng Email + Mật khẩu / Magic Link; duy trì phiên đăng nhập tiện lợi trên điện thoại & iPad cá nhân. | GV, TA | **P0** | GĐ1 (NV-04) |
| **F0.2** | Phân quyền 4 vai trò (RBAC) | • **Giáo viên (Admin):** Toàn quyền.<br>• **Trợ giảng (TA):** Chỉ điểm danh, cộng sao, chọn tag nhận xét; **ẩn hoàn toàn học phí & doanh thu**.<br>• **Học sinh:** Truy cập bằng Mã lớp + Avatar + PIN 4 số.<br>• **Phụ huynh:** Xem báo cáo qua Link token bảo mật riêng theo từng bé (Zero-Login). | Hệ thống | **P0** *(TA: P1)* | GĐ1 (NV-02, KB1) |
| **F0.3** | Cấu hình Quy chuẩn lớp học | Thiết lập bộ 6–8 **Tag nhận xét nhanh** mẫu, chính sách học phí mặc định (theo tháng / gói 8–10 buổi), quy tắc bảo lưu/học bù và thông tin ngân hàng để sinh mã **VietQR**. | GV | **P0** | GĐ0–GĐ1 (NV-01) |

---

## Phân hệ 1 (TC1): Quản trị Lớp học, Học sinh & Học phí — *Core Operations*

### 1.1 Quản lý Lớp học & Lịch dạy
| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F1.1** | Quản lý Lớp học (CRUD) | Tạo/sửa/lưu trữ lớp học: Tên lớp, cấp độ YLE (`Pre A1 Starters`, `A1 Movers`, `A2 Flyers`), lịch học cố định hàng tuần, học phí chuẩn, sĩ số & lộ trình Unit dự kiến. | GV | **P0** | GĐ1 (NV-05) |
| **F1.2** | Lịch dạy hôm nay (*Today View*) | Màn hình mở đầu cho GV: hiển thị các ca học hôm nay, nút vào nhanh Điểm danh / Trình chiếu, chọn Unit sẽ dạy và **hộp cảnh báo 2–3 bé buổi trước chưa thuộc từ hoặc mới nghỉ**. | GV, TA | **P0** | GĐ1 (NV-05, B1) |
| **F1.3** | Quản lý Buổi học (Sessions) | Tự động sinh buổi học theo lịch tuần; hỗ trợ tạo buổi học bù, đổi giờ học, đánh dấu ngày nghỉ lễ (không tính học phí). | GV | **P0** | GĐ1 (NV-05) |

### 1.2 Hồ sơ Học sinh & Nhập học nhanh
| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F1.4** | Hồ sơ Học sinh (CRUD) | Lưu trữ: Họ tên, tên tiếng Anh, tuổi/lớp (1–5), cấp độ YLE, lớp đang học, Avatar, mã PIN 4 số, thông tin Phụ huynh (tên, SĐT/Zalo), ghi chú tính cách & trạng thái (`Đang học` / `Bảo lưu` / `Đã nghỉ`). | GV | **P0** | GĐ1 (NV-05) |
| **F1.5** | Nhập nhanh & Import danh sách | Hỗ trợ Form thêm nhanh 5 trường cơ bản và tính năng **Import Excel/CSV** để chuyển 100% danh sách học sinh hiện tại lên hệ thống trong < 30 phút. | GV | **P0** | GĐ1 (HD-06, HD-07) |
| **F1.6** | Quy trình Nhận học sinh mới (5 phút) | Luồng gọn 1 màn hình: Ghi nhận kết quả test đầu vào mini → Xếp trình độ Starters/Movers/Flyers → Tự động cấp PIN 4 số & sinh ngay Link Phụ huynh gửi Zalo. | GV | **P1** | GĐ2 (KB1) |
| **F1.7** | Hồ sơ Năng lực Số hóa (*Student Profile*) | Trang tổng hợp tự động xuyên suốt của từng bé: lịch sử điểm danh, chuỗi tag nhận xét từng buổi, kết quả bài về nhà, danh sách từ hay sai & biểu đồ điểm khiên 4 kỹ năng. | GV | **P0** | GĐ1–GĐ3 (TC1–3) |

### 1.3 Điểm danh 1 chạm & Nhận xét cuối buổi
| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F1.8** | Điểm danh 1 chạm (≤ 30 giây/lớp) | Giao diện tối ưu cho ngón cái trên điện thoại/iPad: mặc định "Có mặt hàng loạt", chạm 1 lần để đổi trạng thái (`Có mặt` / `Nghỉ có phép` / `Nghỉ không phép` / `Học bù` / `Bảo lưu`). | GV, TA | **P0** | GĐ1 (NV-06) |
| **F1.9** | Quản lý Quỹ buổi nghỉ & Xếp học bù | Tự động cộng dồn buổi nghỉ có phép vào quỹ chờ bù của từng bé; cho phép ghi nhận bé đi học bù ở lớp khác/ca riêng; cảnh báo khi tồn > 3 buổi bù. | GV | **P0** | GĐ1 (NV-06, NV-07) |
| **F1.10** | Nhận xét nhanh bằng Tag (≤ 2 phút/lớp) | Chọn nhanh 2–3 tag mẫu cho từng bé (VD: *"Phát âm tốt"*, *"Cần ôn từ vựng Unit 4"*) + ghi chú tự do tùy chọn; giới hạn ≤ 3 chạm/bé để không bao giờ gây ngại nhập liệu. | GV, TA | **P0** | GĐ1 (NV-06, B3) |
| **F1.11** | Giao bài Unit 1 chạm cho cả lớp | Nút **"Giao bài Unit hôm nay"** đặt ngay cuối màn hình điểm danh: 1 chạm tự động gán bộ mini-game của Unit vừa dạy cho cả lớp & đính kèm vào Phiếu Buổi Học của Phụ huynh. | GV | **P0** | GĐ2 (HD-12, B3) |

### 1.4 Tự động tính Học phí & VietQR
| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F1.12** | Tự động tính học phí theo 2 mô hình | Liên thông trực tiếp dữ liệu điểm danh (0% sai lệch):<br>• **Theo tháng:** Tự tính buổi học thực tế trừ buổi nghỉ bảo lưu/lễ.<br>• **Theo gói số buổi (8–10 buổi):** Tự trừ lùi quỹ buổi và cảnh báo khi còn ≤ 2 buổi. | GV | **P0** | GĐ1 (NV-07, HD-02) |
| **F1.13** | Ô "Điều chỉnh tay có lý do" | Áp dụng nguyên tắc Occam's Razor cho các trường hợp ngoại lệ (giảm giá anh chị em, thu tiền sách, cộng/trừ bù tay), bắt buộc ghi lý do để đối soát rõ ràng. | GV | **P0** | GĐ1 (HD-02, HD-09) |
| **F1.14** | Sinh Phiếu thu & Mã VietQR tự động | Tự động tạo ảnh/mã QR chuyển khoản chuẩn **VietQR** điền sẵn STK, số tiền chính xác và nội dung chuyển khoản chuẩn (VD: `HP T05 MinhAnh Starters1`). | GV, PH | **P0** | GĐ1 (NV-07) |
| **F1.15** | Theo dõi Trạng thái thu & Đối soát | Quản lý trạng thái (`Chưa gửi` / `Đã gửi` / `Chờ xác nhận` / `Đã đóng` / `Quá hạn > 10 ngày`), xác nhận đóng phí 1 chạm, thống kê tổng thu tháng/kỳ. | GV | **P0** | GĐ1 (NV-07) |

---

## Phân hệ 2 (TC2): Kho Học liệu & Công cụ Giảng dạy Cambridge YLE — *Teaching Hub*

| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F2.1** | Cây Giáo trình chuẩn 3 cấp độ YLE | Cấu trúc phân cấp rõ ràng: `Pre A1 Starters` / `A1 Movers` / `A2 Flyers` → `Unit` (khởi đầu 15 Unit trọng tâm, 5 Unit/cấp độ) → `Từ vựng`, `Cấu trúc câu`, `Mục tiêu 4 kỹ năng`. | GV | **P0** | GĐ2 (NV-09, NV-10) |
| **F2.2** | Quản lý Flashcard Hình ảnh + Audio chuẩn | Mỗi mục từ/câu có: Hình minh họa sắc nét, phiên âm IPA, nghĩa tiếng Việt gợi ý, **Audio phát âm chuẩn Cambridge (Anh-Anh)** hỗ trợ upload MP3 hoặc tạo tự động bằng TTS. | GV | **P0** | GĐ2 (NV-09) |
| **F2.3** | Import hàng loạt Học liệu từ Excel/CSV | Cho phép GV soạn từ vựng & câu mẫu trên file Excel chuẩn rồi import hàng loạt vào Unit (chống nghẽn song song: *"Vợ không chờ Chồng"*). | GV | **P0** | GĐ2 (HD-03, KB2) |
| **F2.4** | Chế độ Trình chiếu lớp học (*Classroom Mode*) | Màn hình trình chiếu toàn màn hình cho TV/Máy chiếu/iPad: Flashcard kích thước lớn, phát âm chuẩn & tốc độ chậm (`0.75x`), lật thẻ mượt, nút lọc nhanh *"Ôn từ buổi trước cả lớp hay sai"*. | GV, HS | **P0** | GĐ2 (HD-11, B2) |
| **F2.5** | Bộ Công cụ tương tác lớp học | Gồm 3 widget bật nhanh ngay trên màn hình dạy:<br>• **Bảng tích sao thi đua** (cộng/trừ sao 1 chạm + âm thanh khích lệ).<br>• **Vòng quay gọi tên ngẫu nhiên** (lấy sẵn danh sách bé Có mặt).<br>• **Đồng hồ đếm giờ** (1p / 3p / 5p). | GV, TA | **P0** | GĐ2 (NV-09, HD-12) |
| **F2.6** | Xuất PDF Offline & Cache Audio theo Unit | Nút xuất 1 chạm **PDF Flashcard / Phiếu ôn tập in giấy** để dự phòng mất mạng + cơ chế cache sẵn ảnh/MP3 của Unit trên trình duyệt (PWA Offline-ready). | GV | **P0** | GĐ2 (B1, KB3) |
| **F2.7** | Ngân hàng Bài tập ngắn theo Unit | Tạo/quản lý các bộ câu hỏi luyện tập 5–10 phút gắn trực tiếp với từng Unit (hỗ trợ tái sử dụng từ vựng/ảnh/audio đã nhập ở F2.2, không phải nhập lại). | GV | **P0** | GĐ2 (NV-09, NV-10) |
| **F2.8** | Module Thi thử Cambridge YLE (15 Khiên) | Tổ chức bài kiểm tra định kỳ / thi thử 3 phần thi chuẩn Cambridge:<br>• **Listening** (5 khiên — tự chấm)<br>• **Reading & Writing** (5 khiên — tự chấm câu đóng, GV rà câu mở)<br>• **Speaking** (5 khiên — GV chấm nhanh trên rubric)<br>Tự động quy đổi điểm sang đồ họa **1–5 Khiên/phần (tối đa 15 Khiên)** và xuất **Phiếu Năng lực YLE**. | GV, HS | **P1** | GĐ3 (NV-14, HD-18) |

---

## Phân hệ 3 (TC3): Cổng Luyện tập Trẻ em & Kết nối Phụ huynh — *Engagement Loop*

### 3.1 Cổng Học sinh Tiểu học (6–11 tuổi)
| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F3.1** | Đăng nhập siêu dễ (Avatar + PIN 4 số) | Không cần email hay bàn phím chữ: Mở link lớp → Chạm **Avatar + Tên mình** → Bấm **4 số PIN** trên bàn phím số to (có rate-limit chống bấm thử). | HS | **P0** | GĐ2 (NV-11, HD-14) |
| **F3.2** | Bản đồ Nhiệm vụ 5–10 phút (*Today's Mission*) | Hiển thị rõ bài ôn cô vừa giao với **biểu tượng lớn + giọng đọc hướng dẫn tự động** để học sinh lớp 1–2 chưa đọc thạo vẫn tự làm độc lập được. | HS | **P0** | GĐ2 (HD-14, HD-15) |
| **F3.3** | Bộ Mini-Game Luyện tập YLE Tự chấm | 4 dạng tương tác ngắn gọn, vui nhộn, sát định dạng Cambridge:<br>1. **Flashcard Audio:** Nghe & lật hình ôn từ.<br>2. **Nghe – Chọn hình (*Listen & Tap*):** Chuẩn YLE Listening.<br>3. **Ghép từ / Xếp chữ (*Word Builder*):** Chuẩn Starters/Movers Spelling.<br>4. **Đọc hiểu ngắn – Chọn Đúng/Sai & Điền từ:** Chuẩn Reading & Writing. | HS | **P0** | GĐ2 (NV-11, HD-14) |
| **F3.4** | Gamification Tích sao & Huy hiệu | Phản hồi hình ảnh/âm thanh khích lệ tức thì; cộng sao tự động sau khi hoàn thành bài; sưu tầm **Huy hiệu & mở khóa Avatar**; đồng bộ sao trên lớp + ở nhà. | HS | **P0** | GĐ2 (NV-11) |
| **F3.5** | Lưu vết Từ hay sai (*Smart Review*) | Tự động ghi nhận các từ/câu bé trả lời sai để nhắc ôn lại ở vòng cuối bài và tổng hợp lên Dashboard của GV cho buổi học sau. | Hệ thống | **P0** | GĐ2 (B5, B6) |
| **F3.6** | Luyện nói Speaking YLE (Ghi âm ngắn) | Bé xem tranh/nghe câu hỏi mẫu YLE → Bấm nút Micro thu âm 15–30 giây → Nghe lại & nộp; GV nghe và chấm sao/nhận xét 1 chạm (kiến trúc mở sẵn sàng tích hợp AI chấm phát âm về sau). | HS, GV | **P2** | GĐ3 (NV-16, HD-21) |

### 3.2 Cổng Phụ huynh & Kết nối Zalo
| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F3.7** | Cổng Phụ huynh 1-Link (*Zero-Login*) | Link riêng theo từng bé mở trực tiếp trong trình duyệt Zalo (tải ≤ 3 giây, tối ưu 100% cho mobile), hiển thị:<br>• **Nhật ký buổi học:** Unit vừa học, từ vựng có nút phát âm nghe cùng con, tag nhận xét & sao.<br>• **Bài tập ở nhà:** Trạng thái hoàn thành, điểm số & nút bấm mở nhanh cho con làm.<br>• **Chuyên cần & Lịch học:** Quỹ buổi, ngày nghỉ/học bù, lịch buổi kế tiếp.<br>• **Biểu đồ 15 Khiên YLE:** Tiến độ 3 phần thi theo thời gian.<br>• **Phiếu học phí VietQR:** Chi tiết số buổi, số tiền, ảnh QR tải/quét ngay & nút xác nhận đã chuyển khoản. | PH | **P0** | GĐ2 (NV-12, HD-16) |
| **F3.8** | Nút "Copy tóm tắt gửi Zalo" 1 chạm | Sinh sẵn đoạn tin nhắn tiếng Việt tự nhiên, gọn 3–4 dòng (Unit hôm nay + Nhận xét con + Bài tập/Học phí + Link xem chi tiết) để GV dán thẳng vào Zalo cho nhóm phụ huynh ngại bấm link. | GV | **P0** | GĐ2 (HD-16, KB2) |
| **F3.9** | Theo dõi Lượt mở báo cáo Phụ huynh | Tự động ghi nhận thời điểm phụ huynh mở link phiếu học tập (ẩn danh kỹ thuật) để đo tỷ lệ phụ huynh tương tác hàng tuần/tháng trên Dashboard. | Hệ thống | **P1** | GĐ2–GĐ3 (KPI #6) |

---

## Phân hệ 4 (TC4): Dashboard 8 Chỉ số, An toàn Dữ liệu & Bền vững — *Platform & Governance*

| Mã | Tính năng | Mô tả chi tiết | Vai trò | Ưu tiên | GĐ / NV |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **F4.1** | Dashboard Quản trị 8 Chỉ số (Xanh–Đỏ) | 1 màn hình tổng quan tải ≤ 2 giây, hiển thị tự động 8 chỉ số chuẩn theo ngưỡng Xanh / Đỏ:<br>1. Tỷ lệ chuyên cần tuần (Xanh ≥ 90% · Đỏ < 80% / nghỉ ≥ 2 buổi liền)<br>2. Tình trạng học phí & tồn buổi bù (Đỏ: quá hạn > 10 ngày / tồn > 3 buổi bù)<br>3. Tiến độ giáo trình YLE (Xanh ± 1 tuần · Đỏ chậm > 2 tuần)<br>4. Tỷ lệ nắm vững từ/cấu trúc Unit (Xanh ≥ 80% · Đỏ < 65%)<br>5. Tỷ lệ hoàn thành bài về nhà (Xanh ≥ 85% · Đỏ < 60%)<br>6. Tỷ lệ PH mở xem phiếu học tập (Xanh ≥ 90% · Đỏ < 70%)<br>7. Điểm khiên thi thử YLE (Xanh ≥ 12/15 · Đỏ < 10/15 hoặc kỹ năng ≤ 2)<br>8. Trạng thái hệ thống & Backup hàng ngày | GV | **P1** | GĐ3 (NV-15, HD-20) |
| **F4.2** | Danh sách "Việc cần chú ý hôm nay" | Tự động lọc và ưu tiên hành động cho các cảnh báo Đỏ: bé nghỉ ≥ 2 buổi liên tiếp (kèm nút copy tin hỏi thăm PH), bé 2 tuần chưa làm bài, học phí quá hạn, top từ vựng cả lớp sai nhiều nhất. | GV | **P1** | GĐ3 (HD-20, B6) |
| **F4.3** | Xuất toàn bộ dữ liệu ra Excel 1 chạm | Xuất 1 file `.xlsx` nhiều sheet (Danh sách HS, Điểm danh, Học phí & Công nợ, Kết quả YLE) bất cứ lúc nào để đối soát độc lập hoặc dự phòng ngoại tuyến. | GV | **P0** | GĐ3 *(Học phí: GĐ1)* (NV-17) |
| **F4.4** | Backup tự động hàng ngày & Email chủ nhật | Tự động sao lưu CSDL mỗi ngày + Cron job tự động gửi file sao kê Excel (danh sách HS & học phí) về Email/Google Drive của giáo viên mỗi tối Chủ nhật. | Hệ thống | **P0** | GĐ3 (NV-17, HD-22) |
| **F4.5** | Chính sách dọn rác tự động (60 ngày) | Tự động xóa file ghi âm Speaking quá 60 ngày (giữ lại điểm số & nhận xét) nhằm đảm bảo dung lượng lưu trữ luôn nằm trong ngân sách vận hành tối ưu. | Hệ thống | **P2** | GĐ3 (HD-21) |
| **F4.6** | Trang Hướng dẫn 1 trang tích hợp | Mục Trợ giúp trực quan ngay trong app (ảnh minh họa 3 luồng chính + link 3 video hướng dẫn < 2 phút) đảm bảo GV tự vận hành 100% không cần hỗ trợ kỹ thuật. | GV, TA | **P0** | GĐ3 (HD-23) |

---

## Lộ trình

- Kế hoạch F1.1 đang chờ duyệt. Phạm vi dự kiến gồm sửa lớp và sắp xếp lộ trình từ các Unit có sẵn theo cấp YLE của lớp. [Kế hoạch quản lý lớp](../plans/261212-f11-class-management/plan.md)
- Kho giáo án đã có luồng tạo, tìm, nhân bản và in phiếu. Đợt thử tiếp theo cần dùng dàn ý của cả hai chương trình, in trên máy giáo viên đang dùng và kiểm tra khôi phục từ nơi sao lưu ngoài máy. [Kế hoạch và tiêu chí nghiệm thu](../plans/261212-1351-soan-giao-an/plan.md)

### Phân bổ phạm vi trong kế hoạch 16 tuần

| Giai đoạn | Thời gian | Trọng tâm tính năng | Cột mốc Nghiệm thu |
| :--- | :---: | :--- | :--- |
| **GĐ0: Chuẩn hóa** | Tuần 1–2 | `F0.3`, chuẩn hóa quy tắc học phí, ERD, khung 15 Unit Excel | Chốt tài liệu 1 trang + ERD + File 15 Unit |
| **GĐ1: MVP Vận hành** | Tuần 3–6 | `F0.1–F0.2`, `F1.1–F1.5`, `F1.8–F1.10`, `F1.12–F1.15`, Export Excel học phí | Pilot 1–2 lớp thật: điểm danh ≤ 2p, khớp 100% học phí sổ cũ |
| **GĐ2: Dạy học & 3 Bên** | Tuần 7–12 | `F1.11`, `F2.1–F2.7`, `F3.1–F3.5`, `F3.7–F3.8` | Pilot toàn bộ lớp: ≥ 80% HS làm bài, ≥ 90% PH mở phiếu |
| **GĐ3: Nâng cao & Bền vững** | Tuần 13–16 | `F1.6–F1.7`, `F2.8`, `F3.6 (P2)`, `F3.9`, `F4.1–F4.6` | Xuất phiếu 15 Khiên, Dashboard 8 KPI, Backup 100% & bàn giao |
