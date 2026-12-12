# Nghiên cứu tham chiếu Web App / App tương tự — Quy hoạch Tính năng & Thiết kế UX/UI cho Miền Cambridge YLE

- **Thời điểm nghiên cứu:** 2026-12-05 01:46 (Asia/Saigon)
- **Mục tiêu:** Khảo sát các sản phẩm EdTech tiêu biểu trong nước và quốc tế (cập nhật 2025–2026) để tham chiếu quy hoạch tính năng (Information Architecture / Feature Planning) và cách thiết kế UX/UI cho hệ thống **Sunny Shield YLE** (giáo viên/lớp tiếng Anh tiểu học 6–11 tuổi tại Việt Nam).

## Kết luận chiến lược (Tóm tắt điều hành)

Thị trường hiện tại **chưa có một sản phẩm đơn lẻ nào giải quyết trọn vẹn và gọn nhẹ cả 4 trụ cột** cho giáo viên hoặc trung tâm nhỏ dạy Cambridge YLE tại Việt Nam. Trên thực tế, giáo viên đang phải chắp vá 4–5 công cụ rời rạc: **ClassDojo** để cộng sao và tương tác lớp học, **Wordwall/Blooket** hoặc **Cambridge One** để trình chiếu và chơi game, **FLYER.VN** để luyện thi Starters/Movers/Flyers, **Azota** để thu bài qua Zalo, và **Excel + Zalo** để điểm danh, tính học phí VietQR.

Khoảng trống thị trường còn mở rộng hơn khi **Duolingo for Schools đã thông báo đóng cửa vào ngày 31/07/2027**, trong khi các phần mềm trung tâm tại Việt Nam (EasyEdu, DotB, CenterOnline) lại đi theo hướng ERP cồng kềnh cho chuỗi lớn. Hướng đi hiệu quả nhất cho sản phẩm của bạn là kết hợp **độ gọn vận hành của TutorBird/Classcard**, **UX gửi link không cần cài app qua Zalo của Azota**, **mô hình 1 nguồn dữ liệu đa đầu ra của Wordwall**, **bộ đồ nghề lớp học 1 chạm của ClassDojo**, và **trải nghiệm thi thử/nhiệm vụ YLE của FLYER.VN + Duolingo**.

---

## Mục lục

1. [Bản đồ định vị 4 nhóm sản phẩm tham chiếu](#1-bản-đồ-định-vị-4-nhóm-sản-phẩm-tham-chiếu)
2. [Phân tích chi tiết 12 sản phẩm theo 4 nhóm](#2-phân-tích-chi-tiết-12-sản-phẩm-theo-4-nhóm)
3. [Ma trận đối chiếu theo 4 Trụ cột của Sunny Shield YLE](#3-ma-trận-đối-chiếu-theo-4-trụ-cột-của-sunny-shield-yle)
4. [6 mẫu thiết kế UX & Quy hoạch tính năng đáng học nhất](#4-6-mẫu-thiết-kế-ux--quy-hoạch-tính-năng-đáng-học-nhất)
5. [Những sai lầm thiết kế cần tránh (Anti-Patterns)](#5-những-sai-lầm-thiết-kế-cần-tránh-anti-patterns)
6. [Đề xuất áp dụng cụ thể vào lộ trình tiếp theo của Sunny Shield YLE](#6-đề-xuất-áp-dụng-cụ-thể-vào-lộ-trình-tiếp-theo-của-sunny-shield-yle)
7. [Nguồn tham khảo & Câu hỏi mở](#7-nguồn-tham-khảo--câu-hỏi-mở)

---

## 1. Bản đồ định vị 4 nhóm sản phẩm tham chiếu

```mermaid
flowchart TB
    Center["Sunny Shield YLE\n(Lớp Cambridge YLE 6-11 tuổi tại VN)"]

    G1["Nhóm A: Luyện thi YLE & Học tiếng Anh trẻ em\nFLYER.VN · Cambridge One · Novakid · Babilala/Edupia"]
    G2["Nhóm B: Trình chiếu & Game lớp học\nWordwall · Blooket · Duolingo for Schools"]
    G3["Nhóm C: Điều phối lớp K-5 & Kết nối Zalo/Gia đình\nClassDojo · Seesaw · Azota / SHub"]
    G4["Nhóm D: Điểm danh → Học phí & Vận hành lớp\nTutorBird / MyMusicStaff · Classcard · EasyEdu / DotB / CenterOnline"]

    G1 -->|"Đề chuẩn 15 Khiên, AI Speaking,\nnhiệm vụ 10-15 phút"| Center
    G2 -->|"1 lần nhập → nhiều game + PDF,\nkinh tế phần thưởng"| Center
    G3 -->|"Bảng sao 1 chạm, Dojocast,\nghi âm K-5, mở thẳng từ Zalo"| Center
    G4 -->|"Điểm danh tự ra hóa đơn,\ngói buổi, QR thanh toán gọn nhẹ"| Center
```

---

## 2. Phân tích chi tiết 12 sản phẩm theo 4 nhóm

### Nhóm A — Chuyên sâu Cambridge YLE & Tiếng Anh thiếu nhi (6–11 tuổi)

#### 1. FLYER.VN — Phòng thi ảo Cambridge (Việt Nam)
- **Website:** https://flyer.vn
- **Quy hoạch tính năng nổi bật:** Sở hữu hơn 6.000 đề và bài tập mô phỏng khoảng 90% giao diện và áp lực thời gian của kỳ thi thật Starters, Movers, Flyers; giáo viên giao bài 1 click cho cả lớp và nhận thống kê tỷ lệ đúng/sai, lỗi sai phổ biến; tích hợp AI chấm phát âm đến cấp độ âm vị và chấm Writing; có ứng dụng Phụ huynh riêng cho phép ba mẹ theo dõi tiến độ và tự giao thêm nhiệm vụ ôn 5–10 phút.
- **Cách thiết kế UX/UI:** Chia rõ hai ngôn ngữ hình ảnh — không gian Học sinh đậm chất trò chơi (sảnh thách đấu, đua bảng xếp hạng, đổi quà), còn bảng quản lý LMS của giáo viên tập trung vào tỷ lệ hoàn thành và phân tích lỗi sai.
- **Điểm cần lưu ý:** Mạnh về luyện đề và gamification nhưng không giải quyết bài toán vận hành lớp trực tiếp như điểm danh, tính học phí hay thu tiền VietQR.

#### 2. Cambridge One & Presentation Plus (Chuẩn gốc Cambridge)
- **Website:** https://www.cambridgeone.org
- **Quy hoạch tính năng nổi bật:** Tách rõ **Presentation Plus** (trình chiếu trên bảng tương tác/máy chiếu có sẵn trang sách, audio nhúng tại chỗ, nút hiện đáp án `Answer Reveal`, ghi chú giáo viên kèm ứng dụng desktop dùng offline) và **Practice Extra** (bài luyện ngắn chia theo từng Unit kèm huy hiệu thành tích cho trẻ học ở nhà).
- **Cách thiết kế UX/UI:** Bố cục màn hình trình chiếu luôn giữ khung nhìn sạch, phóng to từng bài tập để học sinh ngồi cuối lớp vẫn đọc rõ, không bắt giáo viên phải chuyển qua lại giữa file PDF và trình phát nhạc rời.
- **Điểm cần lưu ý:** Quy trình kích hoạt mã sách (access code) và đăng nhập tài khoản học sinh còn nhiều bước, gây rào cản cho phụ huynh tiểu học tại Việt Nam.

#### 3. Novakid & Babilala / Edupia (Trải nghiệm trẻ em & Báo cáo Zalo)
- **Website:** https://www.novakidenglish.com · https://babilala.vn · https://edupia.vn
- **Quy hoạch tính năng nổi bật:** Novakid đóng gói bài học vào cốt truyện kỳ ảo (*Magic Academy*) với nhân vật dẫn chuyện xuyên suốt; Babilala và Edupia kết hợp bài học ngắn, bài hát, chấm phát âm AI (*iSpeak*) và đặc biệt đẩy báo cáo học tập định kỳ qua **Zalo OA / Ban Giáo Vụ** để phụ huynh đọc ngay trong cuộc trò chuyện quen thuộc.
- **Cách thiết kế UX/UI:** Điều hướng của bé dựa trên biểu tượng hình ảnh lớn, độ tương phản cao, ít chữ để bé lớp 1–2 tự bấm được mà không cần đọc hướng dẫn dài; khu vực báo cáo phụ huynh tách rõ *Điểm bé làm tốt* và *Gợi ý ôn tập ở nhà* thay vì chỉ đổ ra một bảng điểm khô khan.

---

### Nhóm B — Trình chiếu lớp học & Gamification tương tác

#### 4. Wordwall
- **Website:** https://wordwall.net
- **Quy hoạch tính năng nổi bật:** Sở hữu cơ chế **"One Input, Multiple Outputs"** — giáo viên chỉ nhập một danh sách từ vựng/câu hỏi duy nhất rồi bấm đổi tức thì sang hàng chục mẫu trò chơi (Match Up, Quiz, Maze Chase, Balloon Pop, Crossword) và xuất thẳng thành **phiếu bài tập PDF in giấy** cho lớp học trực tiếp.
- **Cách thiết kế UX/UI:** Cực kỳ thực dụng và tiết kiệm thời gian soạn bài; cùng một hoạt động có thể mở chế độ trình chiếu trước lớp hoặc gửi đường link làm bài tập về nhà lấy báo cáo kết quả.

#### 5. Blooket
- **Website:** https://www.blooket.com
- **Quy hoạch tính năng nổi bật:** Tách biệt câu hỏi học thuật với cơ chế trò chơi chiến thuật (*Gold Quest, Tower Defense, Factory, Fishing Frenzy*). Trả lời đúng câu hỏi tiếng Anh giúp bé kiếm lượt/tài nguyên chơi mini-game, kết hợp bộ sưu tập nhân vật (*Blooks*) giúp học sinh tự giác làm bài về nhà để mở khóa nhân vật mới.
- **Cách thiết kế UX/UI:** Thiết kế kinh tế học game rất khéo cho nhóm tuổi 6–11: học sinh trả lời chậm hơn vẫn có cơ hội chiến thắng nhờ yếu tố chiến thuật hoặc may mắn, tránh tình trạng chỉ 1–2 bạn giỏi nhất luôn đứng đầu bảng như kiểu quiz tốc độ thuần túy.

#### 6. Duolingo & Duolingo for Schools
- **Website:** https://schools.duolingo.com
- **Quy hoạch tính năng nổi bật:** Giao bài theo mục tiêu XP hoặc kỹ năng cụ thể, theo dõi độ chính xác, chuỗi ngày học (`streak`), thời lượng và vòng lặp tự động ôn lại nội dung hay sai. Lưu ý quan trọng: **Duolingo đã thông báo đóng cửa Duolingo for Schools vào ngày 31/07/2027**, thu hẹp dần tính năng tạo lớp trực tiếp từ giáo viên.
- **Cách thiết kế UX/UI:** Vẫn là chuẩn vàng toàn cầu về vi tương tác (nút bấm nổi 3D có phản hồi xúc giác, thanh tiến độ đơn giản, phản hồi lỗi nhẹ nhàng không gây nản chí và dashboard giáo viên tối giản giàu tín hiệu thị giác).

---

### Nhóm C — Điều phối lớp tiểu học & Kết nối Phụ huynh

#### 7. ClassDojo
- **Website:** https://www.classdojo.com
- **Quy hoạch tính năng nổi bật:** Hệ thống cộng điểm kỹ năng/thói quen tích cực 1 chạm; bộ **Teacher Toolkit** gồm đồng hồ đếm ngược, máy đo tiếng ồn (`Noise Meter`), gọi tên ngẫu nhiên, chia nhóm và điểm danh; đặc biệt có **Dojocast** biến điện thoại giáo viên thành điều khiển từ xa chiếu lên tivi/máy chiếu, cùng trợ lý AI **Sidekick** soạn tin nhắn phụ huynh từ dữ liệu lớp học và bản tin có tích hợp mẫu Canva.
- **Cách thiết kế UX/UI:** Màn hình lớp học là lưới thẻ học sinh (Avatar nhân vật dễ thương + điểm số) giúp giáo viên vừa đi quanh lớp vừa chấm điểm chỉ bằng một ngón cái; phụ huynh xem nhật ký hình ảnh lớp (*Class Story*) và nhận thông báo dịch tự động.

#### 8. Seesaw
- **Website:** https://seesaw.me
- **Quy hoạch tính năng nổi bật:** Hồ sơ học tập đa phương tiện (*Multimodal Journal*) thiết kế riêng cho lứa tuổi K–5 theo triết lý Universal Design for Learning: học sinh nộp bài bằng **ghi âm giọng nói**, chụp ảnh bài viết trên giấy, vẽ chú thích trực tiếp lên tranh hoặc quay video; giáo viên duyệt bài và phụ huynh có thể để lại **bình luận bằng giọng nói** động viên con.
- **Cách thiết kế UX/UI:** Giải quyết xuất sắc bài toán trẻ 6–8 tuổi chưa gõ phím thành thạo; thanh điều hướng bên trái sạch sẽ, chia rõ Nhật ký lớp, Tin nhắn và Thư viện hoạt động.

#### 9. Azota & SHub Classroom (Việt Nam)
- **Website:** https://azota.vn · https://shub.edu.vn
- **Quy hoạch tính năng nổi bật:** Giáo viên tải bài tập lên, hệ thống sinh **1 đường link ngắn** để dán thẳng vào nhóm Zalo lớp; danh sách học sinh tự động phân loại đã nộp, chưa nộp, nộp muộn; giao diện chấm bài cảm ứng 1 chạm Đúng ($\checkmark$) / 2 chạm Sai ($\times$) kèm nhận xét chữ hoặc giọng nói.
- **Cách thiết kế UX/UI:** Bài học UX bản địa giá trị nhất tại Việt Nam — bám sát hành vi dùng Zalo sẵn có, giảm ma sát onboarding gần như về 0 khi phụ huynh/học sinh chỉ cần bấm link trong Zalo là mở ra làm ngay trên trình duyệt di động.

---

### Nhóm D — Vận hành lớp nhỏ, Điểm danh & Học phí

#### 10. TutorBird & My Music Staff
- **Website:** https://www.tutorbird.com · https://www.mymusicstaff.com
- **Quy hoạch tính năng nổi bật:** Cặp nền tảng chuẩn mực cho giáo viên độc lập và lớp dạy kèm quy mô nhỏ: lịch học gắn trực tiếp với điểm danh và **tự động sinh hóa đơn** (*calendar-to-billing*), quản lý tín chỉ buổi học bù (*make-up credits*), cổng phụ huynh hợp nhất (lịch học, tài liệu, hóa đơn, nhật ký luyện tập) và thao tác hàng loạt (*Bulk Actions*) khi có thêm trợ giảng/giáo viên phụ.
- **Cách thiết kế UX/UI:** Cấu trúc điều hướng gọn theo đúng dòng công việc của người đứng lớp, không bị ngợp bởi các phân hệ CRM tuyển sinh phức tạp.

#### 11. Classcard
- **Website:** https://www.classcardapp.com
- **Quy hoạch tính năng nổi bật:** Quản lý lớp nhóm và học viện nhỏ theo dạng lịch trực quan, tự động trừ số buổi trong gói học (*session pack*) sau khi điểm danh; ứng dụng di động cho phép nhân sự **chia sẻ link/mã QR thanh toán hóa đơn ngay tại chỗ**.
- **Cách thiết kế UX/UI:** Giao diện hiện đại, sáng sủa, trực quan hơn các phần mềm giáo vụ truyền thống, đặc biệt tối ưu thao tác nhanh trên điện thoại cho chủ lớp.

#### 12. CenterOnline / EasyEdu / DotB (Việt Nam)
- **Website:** https://center.edu.vn · https://easyedu.vn · https://dotb.vn
- **Quy hoạch tính năng nổi bật:** Tích hợp mạnh với hạ tầng bản địa Việt Nam gồm **VietQR động tự động đối soát gạch nợ thời gian thực** và gửi thông báo điểm danh/nhắc phí qua **Zalo ZNS/OA**; tích hợp sâu CRM phễu tuyển sinh, HRM chấm công tính lương và đa chi nhánh.
- **Điểm cần cảnh giác:** Thiết kế theo tư duy **ERP cho trung tâm vừa và lớn** (nhiều tab cấu hình, nhập liệu nhiều bước, chi phí bản quyền cao). Không nên sao chép cấu trúc menu nặng nề của nhóm này vào một ứng dụng tinh gọn ưu tiên tốc độ thao tác dưới 2 phút/buổi.

---

## 3. Ma trận đối chiếu theo 4 Trụ cột của Sunny Shield YLE

| Sản phẩm tham chiếu | TC1: Điểm danh & Học phí | TC2: Trình chiếu & Kho YLE | TC3: Bé luyện & Phụ huynh | TC4: Báo cáo & Phù hợp lớp nhỏ VN | Điểm sáng UX nhất để học |
| --- | :---: | :---: | :---: | :---: | --- |
| **FLYER.VN** | Thấp | Rất mạnh (YLE) | Rất mạnh (Game + App PH) | Trung bình (thiếu tài chính) | Phòng thi 15 Khiên + AI Speaking + thống kê lỗi sai lớp |
| **Cambridge One** | Không | Rất mạnh (Chính hãng) | Mạnh (Practice Extra) | Thấp (onboarding nặng) | Presentation Plus: sách + audio + Answer Reveal tại chỗ |
| **Wordwall** | Không | Rất mạnh (Đa mẫu) | Mạnh (Link bài tập) | Cao (nhẹ, dễ dùng) | **1 lần nhập từ → nhiều game + in PDF** |
| **Blooket** | Không | Mạnh (Live game) | Rất mạnh (Kinh tế game) | Trung bình | Tách tốc độ trả lời khỏi chiến thắng (học sinh yếu vẫn hứng thú) |
| **Duolingo for Schools** | Không | Trung bình | Rất mạnh (Streak/UI) | Ngừng hỗ trợ 07/2027 | Giao diện 3D tối giản, ôn từ hay sai nhẹ nhàng |
| **ClassDojo** | Chỉ điểm danh | Mạnh (Toolkit) | Rất mạnh (Story/Chat) | Cao (nhưng thiếu học phí) | Lưới cộng sao 1 chạm + **Dojocast** + Sidekick AI |
| **Seesaw** | Không | Trung bình | Rất mạnh (Voice/Photo) | Trung bình | Nộp bài đa phương tiện cho trẻ 6–8 tuổi + PH bình luận giọng nói |
| **Azota / SHub** | Chỉ thu bài | Không | Mạnh (Link Zalo) | Rất cao tại VN | Mở thẳng từ nhóm Zalo không cần cài app, chấm 1 chạm |
| **TutorBird / Classcard** | Rất mạnh | Không | Trung bình (Portal) | Cao (thiếu VietQR/Zalo) | Điểm danh tự ra hóa đơn + sổ tín chỉ học bù (`make-up credit`) |
| **CenterOnline / EasyEdu / DotB** | Rất mạnh (VietQR/ZNS) | Thấp | Trung bình (Zalo ZNS) | Nặng (quá khổ cho lớp nhỏ) | VietQR động đối soát tự động & kịch bản nhắc phí Zalo |

---

## 4. 6 mẫu thiết kế UX & Quy hoạch tính năng đáng học nhất

1. **"One Input → Multi-Output" (học từ Wordwall & Cambridge One):**
   Giáo viên chỉ cần nhập danh sách từ vựng/mẫu câu của một Unit đúng 1 lần. Từ dữ liệu gốc đó, hệ thống tự động sinh ra: bộ Flashcard trình chiếu lớp học, 4 mini-game cho bé tự luyện, phiếu bài tập PDF in phát tại lớp, và đề kiểm tra nhanh cuối Unit.
2. **Điều khiển lớp bằng điện thoại trong khi chiếu màn hình lớn (học từ ClassDojo Dojocast):**
   Khi dạy trực tiếp trên TV/máy chiếu, giáo viên không phải quay lưng lại bàn máy tính để bấm cộng sao hay lật thẻ. Một chế độ "Remote điều khiển" trên điện thoại đồng bộ thời gian thực với màn hình `/present` sẽ nâng trải nghiệm dạy học lên khác biệt hẳn.
3. **Zero-Friction Zalo Distribution (học từ Azota & Babilala/Edupia):**
   Mọi điểm chạm dành cho phụ huynh và trẻ nhỏ ở Việt Nam nên mở được tức thì từ một đường link trong nhóm Zalo mà không bắt tải app hay nhớ mật khẩu phức tạp. Tin nhắn tổng kết buổi học kèm nút sao chép nhanh hoặc thẻ ảnh tóm tắt đẹp mắt (chia sẻ thẳng lên Zalo) tăng tỷ lệ phụ huynh xem báo cáo vượt trội so với email.
4. **Voice-First & Visual Navigation cho trẻ 6–9 tuổi (học từ Seesaw, Babilala, Novakid):**
   Học sinh lớp 1–3 đọc hướng dẫn tiếng Việt dài rất chậm và gõ bàn phím kém. Hãy dùng biểu tượng minh họa rõ ràng, nút chạm lớn (`>= 48px`), âm thanh đọc mẫu tự động và ưu tiên thao tác nghe-chạm, ghép khối, thu âm giọng nói thay vì nhập văn bản.
5. **Sổ cái Điểm danh → Học phí & Tín chỉ học bù minh bạch (học từ TutorBird & Classcard):**
   Mọi con số tiền học và số buổi còn lại phải suy ra tự động từ bảng điểm danh, hiển thị rõ lịch sử từng buổi (có mặt, nghỉ phép, học bù) cho cả giáo viên lẫn phụ huynh để triệt tiêu tranh cãi cuối tháng. Nếu nâng cấp tiếp, có thể tích hợp webhook ngân hàng (SePay/Casso) để gạch nợ VietQR tự động giống CenterOnline.
6. **Báo cáo Phụ huynh kiểu "Khen trước — Gợi ý 1 việc nhỏ sau" (học từ Novakid & ClassDojo):**
   Phụ huynh không hiểu thuật ngữ sư phạm hay bảng điểm thô. Báo cáo ngắn gọn theo cấu trúc 3 phần: *Hôm nay con nổi bật ở đâu (sao/từ nắm vững)*, *2–3 từ con cần nghe lại ở nhà (có nút bấm nghe ngay)*, và *Tiến độ 15 Khiên Cambridge* sẽ tạo cảm giác chuyên nghiệp và giữ chân học viên rất tốt.

---

## 5. Những sai lầm thiết kế cần tránh (Anti-Patterns)

- **Biến ứng dụng thành ERP thu nhỏ (lỗi thường gặp khi tham khảo EasyEdu/DotB):** Đưa phễu CRM, bảng chấm công phức tạp, 20 mục menu cài đặt sẽ khiến giáo viên độc lập nản ngay sau tuần đầu vì thao tác điểm danh vượt quá 2 phút/lớp.
- **Ép phụ huynh và trẻ 6–8 tuổi tạo tài khoản/mật khẩu phức tạp (rào cản của Cambridge One):** Phụ huynh quên mật khẩu sau 2 tuần và bỏ không vào xem báo cáo nữa. Mô hình link bảo mật `/p/[token]` + PIN 4 số với Avatar của Sunny Shield YLE là hướng đi đúng hơn hẳn.
- **Bảng xếp hạng công khai gây áp lực cho học sinh yếu (điểm yếu của quiz tốc độ thuần túy):** Ở lứa tuổi tiểu học, xếp hạng thắng-thua quá gay gắt dễ làm trẻ nhút nhát sợ môn tiếng Anh. Nên ưu tiên mục tiêu cá nhân (chuỗi ngày học, mở khóa huy hiệu/avatar, đạt đủ 3/3 nhiệm vụ) hơn là bảng xếp hạng so sánh trực diện.
- **Nhồi nhét âm thanh/hiệu ứng chói mắt lên màn hình quản trị của Giáo viên:** Cần giữ nguyên kỷ luật tách biệt hai giao diện đã chọn — màn hình Giáo viên/Phụ huynh sạch, trung tính, mật độ thông tin rõ ràng (Untitled UI), chỉ dùng gamification và màu tươi ở Kid Playground và Flashcard trình chiếu (Duolingo).

---

## 6. Đề xuất áp dụng cụ thể vào lộ trình tiếp theo của Sunny Shield YLE

Đối chiếu với phiên bản **Sunny Shield YLE** đã xây dựng hoàn chỉnh tại local, hệ thống của bạn **đã phủ được bộ khung lõi hiếm thấy trên thị trường** (đủ cả 4 trụ cột + VietQR PNG + Zero-Login Parent Portal + 4 mini-game YLE + Presenter + 15 Khiên). Để tiệm cận mức "đỉnh" của các sản phẩm tham chiếu trên mà vẫn giữ sự tinh gọn, bạn có thể cân nhắc 2 chặng nâng cấp:

### Chặng 1 — Nâng cấp giá trị cao, ít phức tạp (Quick Wins)
1. **Bổ sung "Nhận xét bằng giọng nói" hoặc mẫu khen cá nhân hóa (học Seesaw & ClassDojo):** Cho phép giáo viên bấm thu âm nhanh 10 giây lời khen gửi vào trang phụ huynh `/p/[token]` ngay khi chấm bài Speaking của bé.
2. **Xuất ảnh báo cáo cuối buổi / Thẻ 15 Khiên chuẩn khung chia sẻ Zalo (học ClassDojo + Canva):** Ngoài sao chép chữ thuần, thêm 1 nút xuất ảnh thẻ tiến độ đẹp mắt để giáo viên gửi vào nhóm/chat riêng Zalo cho phụ huynh.
3. **Sổ tín chỉ học bù (`Make-up Credit`) & lịch sử điểm danh trực quan trên cổng Phụ huynh (học TutorBird/Classcard):** Hiển thị danh sách từng ngày con đi học/nghỉ phép/học bù ngay phía trên khối VietQR để phụ huynh tự đối chiếu minh bạch 100%.
4. **Cửa hàng đổi sao mở khóa Avatar/Khung hình cho bé (học Blooket & Novakid):** Cho bé dùng số sao tích lũy đổi thêm mũ, huy hiệu hoặc nhân vật mới mà không cần bảng xếp hạng hơn thua.

### Chặng 2 — Tự động hóa sâu khi mở rộng lớp
5. **Tự động gạch nợ VietQR qua Webhook (SePay / Casso — học CenterOnline):** Khi phụ huynh quét mã VietQR hiện tại, hệ thống tự động đổi trạng thái hóa đơn sang `paid` và gửi xác nhận mà giáo viên không cần mở app ngân hàng dò tay.
6. **Chế độ Remote trên điện thoại cho màn hình trình chiếu `/present` (học ClassDojo Dojocast):** Đồng bộ realtime qua Supabase Realtime để giáo viên điều khiển lật thẻ, quay vòng gọi tên và cộng sao từ điện thoại trong khi laptop kết nối máy chiếu.
7. **Mô phỏng bài thi thử Cambridge YLE tương tác (Listening/Reading trực tiếp trên web — học FLYER.VN):** Nâng cấp từ màn hình nhập điểm 15 Khiên thủ công sang cho bé làm trực tiếp đề mẫu theo đúng từng Part của Starters/Movers/Flyers rồi tự chấm điểm quy đổi ra Khiên.

---

## 7. Nguồn tham khảo & Câu hỏi mở

### Nguồn tham khảo chính
- **FLYER.VN (Phòng thi ảo Cambridge):** https://flyer.vn
- **Cambridge One & Presentation Plus (Cambridge University Press):** https://www.cambridgeone.org
- **ClassDojo (Teacher Toolkit, Dojocast, Sidekick):** https://www.classdojo.com
- **Seesaw (K–5 Multimodal Learning Platform):** https://seesaw.me
- **Wordwall (Interactive & Printable Templates):** https://wordwall.net
- **Blooket (Gamified Classroom Review):** https://www.blooket.com
- **Duolingo for Schools (Teacher Dashboard & Sunset Notice 2027):** https://schools.duolingo.com
- **TutorBird & My Music Staff (Studio Attendance & Billing):** https://www.tutorbird.com · https://www.mymusicstaff.com
- **Classcard (Class Scheduling & QR Invoicing):** https://www.classcardapp.com
- **Azota & SHub Classroom (Zalo Link Homework UX):** https://azota.vn · https://shub.edu.vn
- **CenterOnline, EasyEdu, DotB (VN Education Management & VietQR/Zalo ZNS):** https://center.edu.vn · https://easyedu.vn · https://dotb.vn
- **Novakid, Babilala, Edupia (Kids English Gamification & Zalo Parent Reports):** https://www.novakidenglish.com · https://babilala.vn · https://edupia.vn

### Câu hỏi mở cần bạn định hướng
1. Bạn muốn ưu tiên đào sâu vào nhóm nào trước cho bản nâng cấp kế tiếp của **Sunny Shield YLE**: **trải nghiệm dạy trên lớp & làm bài của bé** (giống FLYER/Wordwall/Blooket) hay **tự động hóa vận hành, học phí VietQR & trải nghiệm phụ huynh qua Zalo** (giống TutorBird/Azota/CenterOnline)?
2. Đối tượng sử dụng chính của bạn trong 6 tháng tới là **1 giáo viên tự dạy (1–6 lớp nhỏ)** hay **trung tâm nhỏ có nhiều giáo viên và trợ giảng cùng vận hành**?
