# Thiết kế hệ thống Anh Ngữ Miss Trang

Ứng dụng dùng một máy chủ Next.js trên Node.js 24 và một tệp SQLite. Điểm danh là dữ liệu gốc cho chuyên cần và học phí. Unit của buổi dạy kết nối kho học liệu với bài luyện ở nhà. Giáo án và phiếu A4 có vòng đời riêng và có thể gắn với lớp, ngày dạy. Thiết kế dưới đây được đối chiếu với mã nguồn ngày 12/12/2026. [Danh mục tính năng](function-list.md) · [Hướng dẫn khởi chạy](getting-started.md)

## Kiến trúc tổng thể

```mermaid
flowchart TB
    Staff["Giáo viên và trợ giảng<br/>/login, /today, /library"]
    Student["Học sinh<br/>/play/[classSlug]"]
    Parent["Phụ huynh<br/>/p/[parentToken]"]
    subgraph App["Next.js trên Node.js"]
        Pages["Server Components<br/>Các trang và layout"]
        API["Route Handlers<br/>/api/*"]
        Access["Phiên, quyền và kiểm tra dữ liệu"]
        Repo["Repository<br/>Điểm danh, học phí, học liệu và giáo án"]
        AI["Gợi ý câu hỏi AI"]
    end
    DB[("SQLite")]
    Provider["OpenAI"]
    Backup["Lệnh sao lưu và khôi phục"]
    Archive[("Bản sao mã hóa ngoài máy")]
    Staff --> Pages
    Student --> Pages
    Parent --> Pages
    Staff & Student & Parent --> API
    Pages & API --> Access
    Access --> Repo
    Repo --> DB
    Access --> AI
    AI -->|Hạn mức| DB
    AI -->|Khi được bật| Provider
    DB -->|Snapshot| Backup
    Backup --> Archive
```

| Tầng | Công nghệ và vai trò |
| --- | --- |
| Giao diện | Next.js 15 App Router, React 19, TypeScript và Tailwind CSS 4. Dùng component và token chung theo [design system](design-guidelines.md). |
| Máy chủ | Server Components đọc repository trực tiếp. Các thao tác tương tác gọi Route Handlers cùng ứng dụng. Handler kiểm tra quyền theo tính năng và dùng Zod để xác thực dữ liệu đầu vào. |
| Dữ liệu | `DatabaseSync` từ `node:sqlite`. Repository đọc, ghi và tổng hợp dữ liệu cho các màn hình và API. |
| Luyện tập | Phát âm dùng giọng `en-GB` của trình duyệt khi cần tổng hợp giọng nói. Speaking dùng `MediaRecorder`, lưu bản ghi vào SQLite và có tác vụ dọn nội dung âm thanh quá 60 ngày. |
| PWA và file xuất | Manifest và service worker dùng cache mạng trước cho tài nguyên tĩnh được chọn. Cache bỏ qua `/api/` và `/p/`. Hiện chưa tải sẵn bài theo Unit. ExcelJS xuất `.xlsx`, `qrcode` tạo ảnh VietQR, còn trình duyệt in phiếu A4 và lưu PDF. |

Trang `/` hiển thị các lớp đang hoạt động và điểm vào cho nhân sự. `/today`, `/schedule`, `/classes`, `/library`, `/exams`, `/dashboard`, `/tuition` và `/settings` dùng chung layout khu vực nhân sự. `/play/[classSlug]` và `/p/[parentToken]` có cách xác thực riêng. [Cấu trúc App Router](../src/app)

### Hệ quả của các lựa chọn thiết kế

| Lựa chọn hiện tại | Hệ quả |
| --- | --- |
| Trang và API dùng cùng repository | Cổng phụ huynh, dashboard và Excel có thể đọc dữ liệu vận hành đã lưu. Quyền truy cập được thực thi tại các luồng máy chủ và khi tạo dữ liệu trả về cho từng vai trò. |
| Điểm danh và phiếu phí dùng chung SQLite | Hệ thống có thể hoàn tất cập nhật buổi, quỹ bù và phiếu phí nháp trong cùng giao dịch. Triển khai cần bảo đảm tệp SQLite nằm trên ổ ghi bền vững. |
| Phiếu và đáp án cùng lưu trong giáo án | Nhân bản giáo án sao chép cả bộ câu hỏi theo đúng thứ tự. Cổng học sinh vẫn dùng Unit và mini-game làm nguồn bài luyện. |
| Tách gợi ý AI khỏi thao tác lưu | Lỗi nhà cung cấp dừng ở bước gợi ý. Giáo viên có thể giữ dàn ý, soạn tay và lưu phiếu trong cùng màn hình. |

## Phiên và phân quyền

| Người dùng | Điểm vào | Kiểm tra quyền |
| --- | --- | --- |
| Giáo viên | `/login`, sau đó dùng khu vực nhân sự | Phiên email và mật khẩu. Giáo án, thay đổi lớp, lịch học và học sinh, ghi học liệu, học phí, cài đặt, xuất Excel và sao lưu dành cho giáo viên. |
| Trợ giảng | Cùng màn hình `/login` | Có thể xem lịch, điểm danh, nhận xét, xem lớp và học liệu, ghi kết quả thi thử và chấm Speaking. Màn hình và API hỗ trợ ẩn dữ liệu học phí, doanh thu và token phụ huynh. |
| Học sinh | `/play/[classSlug]` | Chọn ảnh đại diện và nhập PIN. Phiên học sinh gắn với học sinh và lớp. |
| Phụ huynh | `/p/[parentToken]` | Token cho phép mở báo cáo của một học sinh. Giáo viên có thể cấp link mới để vô hiệu hóa link cũ. |

Mật khẩu nhân sự và PIN dùng `scrypt` có salt. Cookie phiên ký HMAC bằng khóa dẫn xuất riêng cho từng loại phiên, đặt `HttpOnly` và `SameSite=Lax`. Phiên nhân sự hết hạn sau 7 ngày, phiên học sinh sau 12 giờ. Bộ đếm đăng nhập nằm trong bộ nhớ của tiến trình. Trong cửa sổ 10 phút, hệ thống chặn sau 6 lần sai theo email nhân sự hoặc 5 lần sai theo mã học sinh. Bộ đếm được xóa khi xác thực thành công. [Xác thực và phiên](../src/lib/auth.ts)

Layout nhân sự chuyển khách về `/login`. API nhân sự trả `401` khi thiếu phiên và `403` khi vai trò không đủ quyền. Với trợ giảng, quyền đọc hoặc ghi phụ thuộc từng API. Ví dụ `GET /api/classes` có dữ liệu đã ẩn học phí, còn `POST /api/classes` yêu cầu giáo viên. Các trang giáo án trả trang không tìm thấy khi người dùng đã đăng nhập bằng tài khoản trợ giảng. [Guard API](../src/lib/api-guard.ts) · [Kiểm tra quyền ở trang giáo án](<../src/app/(teacher)/library/lessons/_data.ts>)

## Mô hình dữ liệu

Tệp SQLite mặc định là `data/yle-classroom.db`. Biến `SQLITE_DB_PATH` chọn tệp khác. Kết nối bật khóa ngoại, dùng WAL với tệp lưu trên ổ đĩa và chờ tối đa 5 giây khi cơ sở dữ liệu bận. Schema được tạo khi mở cơ sở dữ liệu. Nếu bảng tài khoản nhân sự trống, ứng dụng nạp dữ liệu mẫu. [Kết nối và schema](../src/lib/db/connection.ts) · [Dữ liệu mẫu](../src/lib/db/seed.ts)

```mermaid
erDiagram
    direction LR
    classes |o..o{ students : "xếp lớp"
    classes ||..o{ sessions : "có buổi học"
    schedule_series |o..o{ sessions : "nhóm ca lặp"
    yle_units |o..o{ sessions : "dạy theo"
    yle_units ||..o{ vocab_items : "chứa từ vựng"
    classes |o..o{ lesson_plans : "lên giáo án"
    yle_units |o..o{ lesson_plans : "gắn Unit YLE"
    sessions ||..o{ attendance_records : "có điểm danh"
    students ||..o{ attendance_records : "được điểm danh"
    classes ||..o{ tuition_invoices : "áp chính sách phí"
    students ||..o{ tuition_invoices : "có phiếu thu"
    students ||..o{ practice_logs : "làm bài"
    yle_units ||..o{ practice_logs : "được luyện"
    students ||..o{ speaking_submissions : "nộp bản ghi"
    yle_units ||..o{ speaking_submissions : "ra đề nói"
    students ||..o{ mock_exam_results : "có kết quả thi"
    students ||..o{ parent_views : "có lượt mở phiếu"
```

| Nguồn dữ liệu | Khóa và quy tắc |
| --- | --- |
| Lớp và học sinh | `classes.slug` là mã link lớp duy nhất. `students.class_id` có thể rỗng. `students.parent_token` là duy nhất và có thể đổi. |
| Buổi học và lịch lặp | `sessions` giữ ID ổn định, ngày thực, giờ theo phút và phiên bản. `schedule_series` nhóm các ca cùng một thứ và ngày gốc phân biệt từng ca. Ca hủy được đánh dấu, không xóa hàng. Unit là khóa ngoại tùy chọn. Các ca cũ có thể chưa có giờ. |
| Điểm danh | Mỗi `(session_id, student_id)` có tối đa một bản ghi, chứa trạng thái, tag, ghi chú và sao. |
| Học phí | Mỗi `(student_id, billing_period)` có tối đa một phiếu. Phiếu lưu riêng số buổi tính phí, đơn giá, tiền gốc, điều chỉnh và số tiền cuối. |
| Học liệu | `yle_units` duy nhất theo `(yle_level, unit_number)`. Từ vựng thuộc một Unit và có thể có URL âm thanh. |
| Giáo án | `class_id` và `planned_date` là tùy chọn. `worksheet_json` lưu câu hỏi có thứ tự và đáp án. `revision` dùng để kiểm tra xung đột ghi. |
| Cài đặt, nhân sự và hạn mức AI | `app_settings` lưu một bản ghi JSON. `staff_profiles` có email duy nhất và vai trò. `lesson_ai_usage` dùng khóa ghép `(teacher_id, usage_date)`, không khai báo khóa ngoại. |

Ngày nghiệp vụ và ngày đếm lượt AI theo UTC+7, lưu dạng `YYYY-MM-DD`. Kỳ học phí lấy tháng của ngày học theo `YYYY-MM`. Các dấu thời gian như lúc lưu điểm danh, nộp bài luyện và mở phiếu phụ huynh dùng ISO UTC. [Schema SQLite](../src/lib/db/connection.ts) · [Quy ước ngày](../src/lib/utils.ts)

## Luồng nghiệp vụ

### Điểm danh, giao bài và tính học phí

Giáo viên xếp ca lẻ hoặc chuỗi hằng tuần trên `/schedule`. Thao tác tạo chuỗi ghi các ca trong một giao dịch và chặn giao giờ với các ca đã có. `/today` đọc các ca còn hiệu lực của lớp hoạt động trong ngày, không tạo thêm buổi khi mở trang. Học sinh chưa có bản ghi được mặc định **Có mặt** trên màn hình. Bản ghi được tạo khi nhân sự bấm lưu. [Repository lịch](../src/lib/db/schedule-repository.ts) · [Repository điểm danh](../src/lib/db/repository.ts)

Lịch cũ dạng văn bản là mô tả, không tự chuyển thành chuỗi ca. Nâng cấp schema giữ ID buổi và các liên kết điểm danh, để giờ trống nếu dữ liệu cũ không có giờ. Giáo viên rà soát các buổi chưa có giờ và thiết lập lịch mới từ giao diện. Buổi có điểm danh hoặc bài đã giao được khóa sửa lịch. Phiên bản ca và chuỗi giúp phát hiện thay đổi khi nhiều màn hình cùng thao tác. [Nâng cấp schema](../src/lib/db/schedule-migration.ts)

```mermaid
sequenceDiagram
    actor Staff as Giáo viên hoặc trợ giảng
    participant API as API điểm danh
    participant Repo as Repository
    participant DB as SQLite
    Staff->>API: Lưu Unit, cờ giao bài và điểm danh
    API->>API: Kiểm tra phiên, vai trò và dữ liệu
    API->>Repo: saveSessionAttendance
    Repo->>DB: Bắt đầu giao dịch và cập nhật buổi
    loop Theo từng học sinh
        Repo->>DB: Kiểm tra thuộc lớp và đọc điểm danh trước đó
        Repo->>DB: Ghi điểm danh và chênh lệch sao, quỹ bù, số buổi gói
        Repo->>DB: Tạo hoặc tính lại phiếu học phí nháp
    end
    alt Tất cả bản ghi hợp lệ
        Repo->>DB: Commit
        API-->>Staff: savedCount và invoicesUpdated
    else Có lỗi khi ghi
        Repo->>DB: Rollback toàn bộ
        API-->>Staff: Thông báo lỗi, yêu cầu tải lại nếu lịch đã đổi
    end
```

- Với tiền theo tháng, **Có mặt**, **Nghỉ không phép** và **Học bù** được tính phí. **Nghỉ có phép**, **Bảo lưu** và bản ghi thuộc buổi nghỉ lễ được loại khỏi số buổi tính tiền. Tiền gốc bằng số buổi tính phí nhân đơn giá.
- Với gói buổi, tiền gốc bằng số buổi của gói nhân đơn giá. Ba trạng thái tính phí tiêu hao một buổi gói khi điểm danh. Lần chuyển phiếu sang `paid` cộng lại số buổi ghi trên phiếu vào quỹ gói.
- Hệ thống cộng quỹ bù khi chuyển sang **Nghỉ có phép** và trừ khi chuyển sang **Học bù**. Khi sửa điểm danh, repository tính chênh lệch từ bản ghi cũ cho cả quỹ bù, số buổi gói và sao. Lưu lại cùng trạng thái và cùng số sao giữ nguyên các bộ đếm.
- Chỉ phiếu `draft` được tự tính lại từ điểm danh. Điều chỉnh khác 0 cần có lý do. Số tiền cuối thấp nhất là 0. Phiếu `paid` khóa điều chỉnh và khóa chuyển về trạng thái chưa đóng. [Hàm tính học phí](../src/lib/billing.ts) · [API học phí](../src/app/api/tuition/route.ts)

### Luyện tập và báo cáo phụ huynh

1. Khi học sinh mở cổng hoặc đăng nhập, máy chủ ưu tiên Unit của buổi đã giao bài trong lớp. Trong cùng nhóm ưu tiên, ngày buổi mới hơn đứng trước. Nếu lớp chưa có buổi gắn Unit, hệ thống lấy Unit đầu tiên theo cấp.
2. Mini-game chấm trên trình duyệt. Khi lưu, máy chủ lấy mã học sinh từ phiên, kiểm tra dữ liệu gửi lên rồi ghi `practice_logs` và cộng sao trong cùng giao dịch. Từ sai được tổng hợp theo lớp cho `/today` và toàn hệ thống cho dashboard.
3. Speaking dùng `MediaRecorder`. API nhận thời lượng 1–30 giây và có thể lưu audio dưới dạng data URL trong SQLite. Khi giáo viên hoặc trợ giảng chấm lại, hệ thống cập nhật chênh lệch sao. Tác vụ dọn bản ghi quá 60 ngày đặt trường audio về `NULL` và giữ bài nộp, điểm, nhận xét. [API bài luyện](../src/app/api/practice/route.ts) · [API Speaking](../src/app/api/speaking/route.ts)
4. Link phụ huynh cung cấp buổi gần đây, từ vựng của Unit gần nhất, kết quả Khiên mới nhất và phiếu học phí. Repository chỉ ghi lượt mở mới nếu học sinh chưa có lượt ghi nhận trong 6 giờ trước. Khi phụ huynh báo chuyển khoản, API xác minh phiếu thuộc học sinh của token rồi đổi phiếu chưa đóng sang `pending_verify`. Giáo viên xác nhận thủ công để chuyển sang `paid`. VietQR hỗ trợ nhập thông tin chuyển khoản trong ứng dụng ngân hàng. [API báo chuyển khoản](../src/app/api/parent/report-payment/route.ts)

Dashboard đọc tổng hợp trực tiếp từ SQLite. Chuyên cần, tỷ lệ từng luyện và lượt phụ huynh mở được tính từ lịch sử hiện có của học sinh đang hoạt động. Chỉ số thi thử lấy kết quả gần nhất theo từng học sinh. Chỉ số sao lưu đọc `lastBackupAt` trong cài đặt và kiểm tra mốc 7 ngày. Lịch sao lưu ngoài máy được theo dõi qua log của lệnh `backup:sqlite` và xác minh ở thư mục nhận bản sao. [Repository dashboard](../src/lib/db/repository.ts) · [Runbook sao lưu](deployment.md#sao-lưu-sqlite-ngoài-máy-chạy-ứng-dụng)

### Soạn giáo án, tạo câu hỏi và in A4

| Chương trình | Trường bắt buộc riêng | Liên kết học liệu |
| --- | --- | --- |
| Cambridge YLE | Cấp Starters, Movers hoặc Flyers | Có thể chọn Unit sẵn có cùng cấp |
| Global Success | Khối 1–5 và tên Unit hoặc tên bài | Tên bài nhập tay |

Từ `/today`, liên kết **Giáo án** lọc theo lớp và ngày. Kho giáo án lọc theo chương trình, cấp hoặc khối, lớp và ngày. Tìm theo tên hoặc chủ đề dùng so khớp chữ thường tiếng Việt sau khi lọc metadata. Tạo và nhân bản giáo án dùng bản ghi riêng với khóa mới. Bản sao có nội dung phiếu để chỉnh độc lập. [Schema giáo án](../src/lib/lesson-plans.ts) · [Repository giáo án](../src/lib/db/lesson-plan-repository.ts)

```mermaid
sequenceDiagram
    actor Teacher as Giáo viên
    participant Editor as Màn hình giáo án
    participant API as API giáo án
    participant DB as SQLite
    opt Chọn gợi ý AI
        Editor->>API: Dàn ý, dạng câu và số lượng
        API->>DB: Kiểm tra và ghi lượt theo giáo viên và ngày
        Note over API: Gọi OpenAI khi AI được bật<br/>rồi kiểm tra câu trả về
        API-->>Editor: Câu gợi ý để duyệt
    end
    Teacher->>Editor: Chỉnh nội dung và lưu
    Editor->>API: POST tạo hoặc PATCH kèm revision
    API->>DB: Ghi giáo án và worksheet_json
    alt Phiên bản hợp lệ
        API-->>Editor: Giáo án đã lưu với revision hiện tại
    else Bản ghi đã được sửa
        API-->>Editor: 409, xung đột phiên bản
        Note over Editor: Giữ nội dung đang soạn
    end
    Teacher->>Editor: Mở phiếu A4 hoặc đáp án riêng
```

- Một phiếu lưu tối đa 40 câu thuộc ba dạng chọn đáp án, điền từ và trả lời ngắn. Trang phiếu đọc bản đã lưu và chỉ render đề cùng lựa chọn. Trang đáp án đọc cùng danh sách theo thứ tự đã lưu. Cả hai trang giới hạn giáo viên. [Schema phiếu](../src/lib/worksheet.ts)
- Khi sửa, `PATCH` cập nhật với điều kiện `id` và `revision` trùng bản đang lưu, rồi tăng `revision`. Yêu cầu sửa cũ thiếu `worksheet` giữ phiếu hiện có. Giáo án lưu với `worksheet_json` rỗng dạng `{}` được đọc thành phiếu chưa có câu.
- AI chạy trên máy chủ và để giáo viên duyệt trước khi lưu. Hạn mức mặc định là 20 lượt mỗi giáo viên mỗi ngày, ghi trước khi gọi nhà cung cấp. Mã `429` báo hết lượt, `503` báo tính năng chưa bật, `502` báo lỗi dịch vụ hoặc dữ liệu trả về và `504` báo hết thời gian. Có thể tiếp tục soạn tay. [Mã sinh câu hỏi](../src/lib/lesson-ai.ts) · [Cấu hình AI](deployment.md#bật-gợi-ý-câu-hỏi-ai)

## Giao diện API theo vai trò

| Nhóm | Endpoint và thao tác chính | Quyền |
| --- | --- | --- |
| Phiên nhân sự | `POST /api/auth/login`, `GET /api/auth/logout` đọc phiên hiện tại, `POST /api/auth/logout` xóa phiên | Xác thực bằng email và mật khẩu |
| Phiên học sinh | `POST /api/student-auth` xác thực PIN và trả Unit luyện, `DELETE /api/student-auth` xóa phiên | PIN của hồ sơ đang hoạt động |
| Lớp, học sinh, học liệu | `GET /api/classes`, `GET /api/students`, `GET /api/library`. Ghi qua `POST`, `PATCH` hoặc `DELETE` tùy endpoint | Giáo viên và trợ giảng đọc, giáo viên ghi |
| Điểm danh | `GET /api/attendance`, `POST /api/attendance` | Giáo viên và trợ giảng |
| Luyện và thi | `POST /api/practice`, `POST /api/speaking`, `GET/PATCH /api/speaking`, `GET/POST /api/exams` | Học sinh nộp bài. Giáo viên và trợ giảng đọc, chấm Speaking và nhập thi thử. |
| Giáo án | `GET/POST /api/lesson-plans`, `PATCH /api/lesson-plans/[id]`, `POST /api/lesson-plans/[id]/duplicate`, `POST /api/lesson-plans/generate` | Giáo viên |
| Học phí và báo chuyển khoản | `GET/PATCH /api/tuition`, `POST /api/parent/report-payment` | Giáo viên quản lý phiếu. Phụ huynh báo chuyển khoản bằng token. |
| Vận hành | `GET/PATCH /api/settings`, `GET /api/export/excel`, `POST /api/maintenance`, `POST /api/maintenance/cleanup`, `GET /api/health` | Giáo viên quản trị. Cleanup nhận thêm Bearer token cấu hình cho tác vụ. Health công khai. |

Các handler nghiệp vụ thường trả `400` với đầu vào sai và một trường JSON `error`. Nhóm giáo án trả `404` khi không tìm thấy bài và `409` khi xung đột phiên bản. Trang chi tiết giáo án đọc repository trực tiếp. [Mã Route Handlers](../src/app/api)

## Vị trí mã nguồn

| Đường dẫn | Nội dung |
| --- | --- |
| [`src/app`](../src/app) | Trang chủ, đăng nhập, các cổng, khu vực nhân sự `(teacher)`, metadata và trang `/design-system` |
| [`src/app/api`](../src/app/api) | Route Handlers cho xác thực, nghiệp vụ, giáo án, xuất Excel và bảo trì |
| [`src/components`](../src/components) | Giao diện giáo viên, học sinh, phụ huynh và component dùng chung trong `ui/` |
| [`src/lib/db`](../src/lib/db) | Kết nối, schema, seed, repository lớp học và giáo án, snapshot SQLite |
| [`src/lib`](../src/lib) | Xác thực, tính học phí, VietQR, quy đổi Khiên, Excel, kiểm tra dữ liệu giáo án và phiếu |
| [`public`](../public) | Tài nguyên tĩnh, manifest và service worker |
| [`scripts/sqlite-backup.mjs`](../scripts/sqlite-backup.mjs) | Tạo bản sao SQLite mã hóa và khôi phục sang tệp riêng |

## Vận hành và giới hạn thiết kế

- **Lưu trữ.** Ứng dụng cần ổ ghi bền vững cho tệp SQLite và các tệp WAL đi kèm. Tiến trình khởi tạo schema khi mở cơ sở dữ liệu. Bộ đếm đăng nhập nằm trong bộ nhớ, vì vậy restart xóa bộ đếm và các tiến trình không chia sẻ lượt sai.
- **Snapshot cục bộ.** Nút sao lưu tạo tệp SQLite trong `data/backups` bằng `VACUUM INTO` và cập nhật mốc sao lưu trong cài đặt. Bản này vẫn nằm trên máy ứng dụng.
- **Bản sao ngoài máy.** Lệnh `backup:sqlite` chạy snapshot, kiểm tra cấu trúc và `PRAGMA quick_check`, mã hóa AES-256-GCM rồi đổi tên tệp tạm thành `.db.enc`. Lệnh `restore:sqlite` xác thực bản mã, kiểm tra lại SQLite và công bố qua hard link để tránh ghi đè tệp đích. Nhật ký `OK` hoặc `ERROR` của lệnh dùng để theo dõi tác vụ này. [Runbook triển khai](deployment.md) · [Mã backup và restore](../scripts/sqlite-backup.mjs)
- **Phạm vi ngoại tuyến.** Service worker giữ trang chủ và một số tài nguyên tĩnh. Giao diện vẫn cần máy chủ để ghi điểm danh và nộp bài. Cổng phụ huynh và API được bỏ qua trong xử lý cache. [Service worker](../public/sw.js)
- **Tích hợp PostgreSQL.** Thiết kế ban đầu đề xuất Supabase cho PostgreSQL, Auth và Storage. Schema SQL và chính sách RLS còn trong repo để tham chiếu. Workflow `pg_dump` phục vụ PostgreSQL khi được cấu hình và có bước riêng gọi API dọn audio. [Schema tham chiếu](../supabase/migrations/0001_initial_schema.sql) · [Workflow sao lưu PostgreSQL](../.github/workflows/daily-backup.yml)

## Kiểm chứng thiết kế

| Hành vi cần giữ | Bằng chứng trong repo |
| --- | --- |
| Điểm danh chỉ nhận học sinh thuộc lớp và giữ phiếu đã gửi hoặc chờ xác nhận | [Kiểm thử repository lớp học](../src/lib/db/repository.test.ts) |
| Kho giáo án mở được SQLite cũ, nhân bản độc lập và giữ bản lưu mới hơn khi có xung đột | [Kiểm thử repository giáo án](../src/lib/db/lesson-plan-repository.test.ts) |
| API giáo án giới hạn giáo viên. API AI kiểm tra hạn mức, nội dung trả về và lỗi nhà cung cấp | [Kiểm thử API giáo án](../src/app/api/lesson-plans/route.test.ts) · [Kiểm thử API AI](../src/app/api/lesson-plans/generate/route.test.ts) |
| Snapshot lấy được dữ liệu đang có trong WAL. Restore yêu cầu bản sao xác thực và đường dẫn mới | [Kiểm thử backup và restore](../src/lib/db/sqlite-backup.test.ts) |

Các mốc thử với dàn ý của giáo viên, máy in đang dùng và đích sao lưu ngoài máy nằm trong kế hoạch nghiệm thu. Việc sửa lớp và sắp xếp lộ trình Unit có kế hoạch riêng. [Kế hoạch giáo án](../plans/261212-1351-soan-giao-an/plan.md) · [Kế hoạch quản lý lớp](../plans/261212-f11-class-management/plan.md)
