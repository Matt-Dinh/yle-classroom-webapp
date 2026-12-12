import type { DatabaseSync } from "node:sqlite";
import { hashSecret } from "../auth";
import { getTodayIso, getCurrentBillingPeriod } from "../utils";
import type { AppSettings } from "./types";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEFAULT_SETTINGS: AppSettings = {
  schoolName: "Lớp Tiếng Anh YLE Cô Lan",
  teacherDisplayName: "Cô Nguyễn Thị Lan",
  quickTags: [
    "Phát âm tốt",
    "Tích cực giơ tay",
    "Cần ôn từ vựng Unit này",
    "Viết cẩn thận",
    "Nghe rất tập trung",
    "Tự tin giao tiếp",
    "Hoàn thành tốt bài về nhà",
    "Cần tập trung hơn",
  ],
  bankBin: "970436",
  bankName: demoMode ? "Ngân hàng minh họa" : "Vietcombank",
  accountNo: demoMode ? "0000000000" : "1029384756",
  accountName: demoMode ? "TAI KHOAN DEMO" : "NGUYEN THI LAN",
  defaultBillingMode: "monthly",
  defaultPackSize: 8,
  lastBackupAt: new Date().toISOString(),
};

function offsetDate(iso: string, deltaDays: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function seedInitialData(db: DatabaseSync): void {
  const nowIso = new Date().toISOString();
  const today = getTodayIso();
  const period = getCurrentBillingPeriod();

  db.exec("BEGIN");
  try {
    // 1. Settings
    db.prepare(
      "INSERT OR REPLACE INTO app_settings (id, settings_json, updated_at) VALUES (1, ?, ?)"
    ).run(JSON.stringify(DEFAULT_SETTINGS), nowIso);

    // 2. Staff accounts (Teacher + Teaching Assistant)
    const insertStaff = db.prepare(
      "INSERT INTO staff_profiles (id, email, full_name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    );
    insertStaff.run(
      "staff-teacher-1",
      "lan.teacher@yle.vn",
      "Cô Nguyễn Thị Lan",
      "teacher",
      hashSecret("Teacher@123"),
      nowIso
    );
    insertStaff.run(
      "staff-ta-1",
      "minh.ta@yle.vn",
      "Trợ giảng Trần Minh",
      "ta",
      hashSecret("Assistant@123"),
      nowIso
    );

    // 3. Classes (3 Cambridge YLE levels)
    const insertClass = db.prepare(
      `INSERT INTO classes (id, name, slug, yle_level, billing_mode, pack_size, fee_per_session, schedule_text, planned_units, completed_units, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`
    );
    insertClass.run(
      "cls-starters-01",
      "Starters 01",
      "starters-01",
      "starters",
      "monthly",
      8,
      150000,
      "Thứ 2 & Thứ 5 · 17:30–19:00",
      15,
      5,
      nowIso
    );
    insertClass.run(
      "cls-movers-02",
      "Movers 02",
      "movers-02",
      "movers",
      "session_pack",
      8,
      170000,
      "Thứ 3 & Thứ 6 · 17:30–19:00",
      15,
      4,
      nowIso
    );
    insertClass.run(
      "cls-flyers-01",
      "Flyers 01",
      "flyers-01",
      "flyers",
      "monthly",
      8,
      190000,
      "Thứ 4 & Thứ 7 · 18:00–19:30",
      15,
      6,
      nowIso
    );

    // 4. Curriculum Units (6 rich Cambridge YLE units across all 3 levels)
    const insertUnit = db.prepare(
      `INSERT INTO yle_units (id, yle_level, unit_number, title, topic, grammar_focus, objectives, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const units = [
      [
        "unit-st-04",
        "starters",
        4,
        "Unit 4: Wild Animals",
        "Animals & Nature",
        "There is / There are · Can / Can't",
        "Nhận diện 6 con vật hoang dã, nghe chọn hình chuẩn Part 1 Starters, đặt câu mô tả đơn giản.",
      ],
      [
        "unit-st-05",
        "starters",
        5,
        "Unit 5: At School",
        "Classroom & Objects",
        "This is / These are · Prepositions (in, on, under)",
        "Gọi tên đồ dùng học tập, trả lời câu hỏi Where is the...?, đánh vần từ 4–6 chữ cái.",
      ],
      [
        "unit-mv-03",
        "movers",
        3,
        "Unit 3: Weather & Seasons",
        "Weather & Daily Life",
        "Past Simple (was/were) · Comparative adjectives",
        "Mô tả thời tiết hôm qua/hôm nay, so sánh nóng hơn/lạnh hơn chuẩn A1 Movers.",
      ],
      [
        "unit-mv-04",
        "movers",
        4,
        "Unit 4: Around Town",
        "Places & Directions",
        "Must / Mustn't · Relative clauses (where)",
        "Kể tên địa điểm trong thành phố, đọc hiểu định nghĩa ngắn chuẩn Movers Reading Part 1.",
      ],
      [
        "unit-fl-02",
        "flyers",
        2,
        "Unit 2: Space Explorer",
        "Space & Science",
        "Will / Going to · If-clause Type 0/1",
        "Đọc hiểu chủ đề vũ trụ, thuyết trình ngắn 30 giây về hành tinh yêu thích chuẩn A2 Flyers.",
      ],
      [
        "unit-fl-03",
        "flyers",
        3,
        "Unit 3: Future Jobs",
        "Professions & Dreams",
        "Present Perfect · Might / May",
        "Mô tả nghề nghiệp tương lai, trả lời câu hỏi mở Speaking Part 4 Flyers.",
      ],
    ] as const;

    for (const u of units) {
      insertUnit.run(u[0], u[1], u[2], u[3], u[4], u[5], u[6], nowIso);
    }

    // 5. Vocabulary items (6 words per unit = 36 authentic Cambridge YLE words)
    const insertVocab = db.prepare(
      `INSERT INTO vocab_items (id, unit_id, word, ipa, meaning_vi, example_sentence, illustration_key, audio_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`
    );
    const vocabList: [string, string, string, string, string, string, string][] = [
      // Starters Unit 4
      ["v-st4-1", "unit-st-04", "elephant", "/ˈel.ɪ.fənt/", "Con voi", "The elephant has a very long trunk.", "elephant"],
      ["v-st4-2", "unit-st-04", "giraffe", "/dʒɪˈrɑːf/", "Hươu cao cổ", "A giraffe can eat leaves from tall trees.", "giraffe"],
      ["v-st4-3", "unit-st-04", "monkey", "/ˈmʌŋ.ki/", "Con khỉ", "The monkey is climbing up the tree.", "monkey"],
      ["v-st4-4", "unit-st-04", "lion", "/ˈlaɪ.ən/", "Con sư tử", "The lion is sleeping under the sun.", "lion"],
      ["v-st4-5", "unit-st-04", "hippo", "/ˈhɪp.əʊ/", "Con hà mã", "The hippo loves swimming in the river.", "hippo"],
      ["v-st4-6", "unit-st-04", "crocodile", "/ˈkrɒk.ə.daɪl/", "Con cá sấu", "Look at the big green crocodile in the water.", "crocodile"],
      // Starters Unit 5
      ["v-st5-1", "unit-st-05", "pencil", "/ˈpen.səl/", "Bút chì", "Put your pencil on the desk, please.", "pencil"],
      ["v-st5-2", "unit-st-05", "rubber", "/ˈrʌb.ər/", "Cục tẩy (Anh-Anh)", "Can I borrow your rubber?", "rubber"],
      ["v-st5-3", "unit-st-05", "ruler", "/ˈruː.lər/", "Thước kẻ", "My ruler is in my school bag.", "ruler"],
      ["v-st5-4", "unit-st-05", "bookcase", "/ˈbʊk.keɪs/", "Tủ sách", "There are twenty books in the bookcase.", "bookcase"],
      ["v-st5-5", "unit-st-05", "crayon", "/ˈkreɪ.ɒn/", "Bút sáp màu", "She draws a rainbow with her crayons.", "crayon"],
      ["v-st5-6", "unit-st-05", "board", "/bɔːd/", "Bảng lớp", "The teacher writes new words on the board.", "board"],
      // Movers Unit 3
      ["v-mv3-1", "unit-mv-03", "rainbow", "/ˈreɪn.bəʊ/", "Cầu vồng", "We saw a bright rainbow after the rain.", "rainbow"],
      ["v-mv3-2", "unit-mv-03", "cloudy", "/ˈklaʊ.di/", "Nhiều mây", "Yesterday was cloudy and cool.", "cloudy"],
      ["v-mv3-3", "unit-mv-03", "windy", "/ˈwɪn.di/", "Có gió mạnh", "It is too windy to fly a kite today.", "windy"],
      ["v-mv3-4", "unit-mv-03", "snowing", "/ˈsnəʊ.ɪŋ/", "Tuyết rơi", "It was snowing in the mountains last winter.", "snowing"],
      ["v-mv3-5", "unit-mv-03", "sunny", "/ˈsʌn.i/", "Có nắng", "Sunday was sunnier than Saturday.", "sunny"],
      ["v-mv3-6", "unit-mv-03", "umbrella", "/ʌmˈbrel.ə/", "Cái ô / dù", "Take an umbrella because it might rain.", "umbrella"],
      // Movers Unit 4
      ["v-mv4-1", "unit-mv-04", "library", "/ˈlaɪ.brər.i/", "Thư viện", "A library is a quiet place where you read books.", "library"],
      ["v-mv4-2", "unit-mv-04", "hospital", "/ˈhɒs.pɪ.təl/", "Bệnh viện", "Doctors and nurses work in a hospital.", "hospital"],
      ["v-mv4-3", "unit-mv-04", "cinema", "/ˈsɪn.ə.mə/", "Rạp chiếu phim", "We went to the cinema last Friday evening.", "cinema"],
      ["v-mv4-4", "unit-mv-04", "market", "/ˈmɑː.kɪt/", "Khu chợ", "Mum buys fresh fruit at the market.", "market"],
      ["v-mv4-5", "unit-mv-04", "station", "/ˈsteɪ.ʃən/", "Nhà ga", "The train leaves the station at eight o'clock.", "station"],
      ["v-mv4-6", "unit-mv-04", "museum", "/mjuːˈziː.əm/", "Bảo tàng", "You must be quiet inside the museum.", "museum"],
      // Flyers Unit 2
      ["v-fl2-1", "unit-fl-02", "astronaut", "/ˈæs.trə.nɔːt/", "Phi hành gia", "The astronaut floated outside the spaceship.", "astronaut"],
      ["v-fl2-2", "unit-fl-02", "planet", "/ˈplæn.ɪt/", "Hành tinh", "Earth is the third planet from the Sun.", "planet"],
      ["v-fl2-3", "unit-fl-02", "rocket", "/ˈrɒk.ɪt/", "Tên lửa", "The rocket will launch into space tomorrow.", "rocket"],
      ["v-fl2-4", "unit-fl-02", "telescope", "/ˈtel.ɪ.skəʊp/", "Kính thiên văn", "We looked at the moon through a telescope.", "telescope"],
      ["v-fl2-5", "unit-fl-02", "comet", "/ˈkɒm.ɪt/", "Sao chổi", "A bright comet flew across the night sky.", "comet"],
      ["v-fl2-6", "unit-fl-02", "spaceship", "/ˈspeɪs.ʃɪp/", "Tàu vũ trụ", "The spaceship landed safely on Mars.", "spaceship"],
      // Flyers Unit 3
      ["v-fl3-1", "unit-fl-03", "engineer", "/ˌen.dʒɪˈnɪər/", "Kỹ sư", "An engineer designs bridges and robots.", "engineer"],
      ["v-fl3-2", "unit-fl-03", "journalist", "/ˈdʒɜː.nə.lɪst/", "Nhà báo", "A journalist writes news stories for readers.", "journalist"],
      ["v-fl3-3", "unit-fl-03", "pilot", "/ˈpaɪ.lət/", "Phi công", "My uncle has been a pilot for ten years.", "pilot"],
      ["v-fl3-4", "unit-fl-03", "dentist", "/ˈden.tɪst/", "Nha sĩ", "The dentist checks our teeth twice a year.", "dentist"],
      ["v-fl3-5", "unit-fl-03", "artist", "/ˈɑː.tɪst/", "Họa sĩ", "She wants to become a famous artist.", "artist"],
      ["v-fl3-6", "unit-fl-03", "scientist", "/ˈsaɪən.tɪst/", "Nhà khoa học", "A scientist does experiments in a laboratory.", "scientist"],
    ];
    for (const v of vocabList) {
      insertVocab.run(v[0], v[1], v[2], v[3], v[4], v[5], v[6], nowIso);
    }

    // 6. Students (9 realistic primary school students, default PIN 1234 for smooth demo)
    const defaultPinHash = hashSecret("1234");
    const insertStudent = db.prepare(
      `INSERT INTO students (
        id, class_id, full_name, english_name, grade, yle_level, avatar_id,
        pin_hash, parent_token, parent_name, parent_phone, personality_note,
        total_stars, makeup_credits, pack_remaining, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`
    );

    const studentsSeed: [string, string, string, string, number, string, string, string, string, string, string, number, number, number][] = [
      ["stu-01", "cls-starters-01", "Nguyễn Minh Anh", "Mia", 2, "starters", "fox", "ph-minhanh-st01-demo", "Chị Hương", "0912345601", "Hoạt bát, thích hát và chơi mini-game nghe chọn hình.", 48, 0, 8],
      ["stu-02", "cls-starters-01", "Lê Khánh Linh", "Lily", 2, "starters", "rabbit", "ph-khanhlinh-st01-demo", "Anh Tuấn", "0912345602", "Cẩn thận, chữ viết đẹp, hơi rụt rè khi nói trước lớp.", 52, 0, 8],
      ["stu-03", "cls-starters-01", "Phạm Đức Khang", "Leo", 1, "starters", "dino", "ph-duckhang-st01-demo", "Chị Mai", "0912345603", "Bé lớp 1, cần hướng dẫn bằng hình ảnh và âm thanh đọc mẫu.", 29, 4, 8],
      ["stu-04", "cls-starters-01", "Hoàng Tuệ Nhi", "Ruby", 2, "starters", "owl", "ph-tuenhi-st01-demo", "Chị Trang", "0912345604", "Phản xạ nghe nhanh, nhớ từ vựng rất tốt.", 44, 0, 8],
      ["stu-05", "cls-movers-02", "Trần Gia Bảo", "Ben", 4, "movers", "lion", "ph-giabao-mv02-demo", "Anh Dũng", "0912345605", "Thông minh nhưng hay quên làm bài về nhà nếu không nhắc.", 36, 2, 2],
      ["stu-06", "cls-movers-02", "Vũ Thảo My", "Maya", 3, "movers", "panda", "ph-thaomy-mv02-demo", "Chị Hoa", "0912345606", "Chăm chỉ, làm đầy đủ bài ôn mỗi tuần.", 61, 0, 5],
      ["stu-07", "cls-movers-02", "Đặng Quốc Anh", "Alex", 4, "movers", "fox", "ph-quocanh-mv02-demo", "Anh Hùng", "0912345607", "Mạnh phần Reading, cần luyện thêm phát âm âm cuối.", 41, 1, 4],
      ["stu-08", "cls-flyers-01", "Bùi Nhật Minh", "Max", 5, "flyers", "owl", "ph-nhatminh-fl01-demo", "Chị Thảo", "0912345608", "Mục tiêu 14–15 khiên Flyers cuối kỳ, đọc hiểu rất vững.", 74, 0, 8],
      ["stu-09", "cls-flyers-01", "Đỗ Bảo Ngọc", "Chloe", 5, "flyers", "rabbit", "ph-baongoc-fl01-demo", "Anh Nam", "0912345609", "Nói tự tin, cần rèn thêm ngữ pháp thì hiện tại hoàn thành.", 66, 0, 8],
    ];

    for (const s of studentsSeed) {
      const parentPhone = demoMode ? "0000000000" : s[9];
      insertStudent.run(
        s[0], s[1], s[2], s[3], s[4], s[5], s[6],
        defaultPinHash, s[7], s[8], parentPhone, s[10], s[11], s[12], s[13], nowIso
      );
    }

    // 7. Sessions (Today + recent past week for real attendance & consecutive-absence analytics)
    const insertSession = db.prepare(
      `INSERT INTO sessions (id, class_id, unit_id, session_date, session_type, homework_assigned, notes, created_at)
       VALUES (?, ?, ?, ?, 'regular', ?, ?, ?)`
    );
    insertSession.run("ses-st-prev", "cls-starters-01", "unit-st-04", offsetDate(today, -3), 1, "Ôn 6 con vật hoang dã & bài nghe Part 1", nowIso);
    insertSession.run("ses-st-today", "cls-starters-01", "unit-st-04", today, 1, "Luyện nói There is/There are + Giao mini-game Unit 4", nowIso);
    insertSession.run("ses-mv-prev2", "cls-movers-02", "unit-mv-03", offsetDate(today, -6), 1, "Từ vựng thời tiết & quá khứ was/were", nowIso);
    insertSession.run("ses-mv-prev1", "cls-movers-02", "unit-mv-03", offsetDate(today, -2), 1, "So sánh tính từ + Nghe Movers Part 2", nowIso);
    insertSession.run("ses-mv-today", "cls-movers-02", "unit-mv-04", today, 0, "Giới thiệu Unit 4: Around Town", nowIso);
    insertSession.run("ses-fl-today", "cls-flyers-01", "unit-fl-02", today, 1, "Đọc hiểu Space Explorer + Ghi âm Speaking 30s", nowIso);

    // 8. Attendance records (including 2 consecutive absences for Gia Bảo to trigger Red Alert!)
    const insertAtt = db.prepare(
      `INSERT INTO attendance_records (id, session_id, student_id, status, quick_tags_json, custom_note, session_stars, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const attSeed: [string, string, string, string, string[], string, number][] = [
      ["att-1", "ses-st-prev", "stu-01", "present", ["Phát âm tốt"], "Đọc rõ từ elephant và lion.", 3],
      ["att-2", "ses-st-prev", "stu-02", "present", ["Viết cẩn thận"], "Chép bài sạch đẹp.", 3],
      ["att-3", "ses-st-prev", "stu-03", "excused", [], "Bé sốt nhẹ, mẹ xin nghỉ phép.", 0],
      ["att-4", "ses-st-prev", "stu-04", "present", ["Nghe rất tập trung"], "Làm đúng 100% bài nghe.", 4],

      ["att-5", "ses-st-today", "stu-01", "present", ["Phát âm tốt", "Tích cực giơ tay"], "Con đọc nối âm tự nhiên, ôn thêm từ giraffe nhé!", 3],
      ["att-6", "ses-st-today", "stu-02", "present", ["Nghe rất tập trung", "Viết cẩn thận"], "Tiến bộ rõ phần phát âm.", 4],
      ["att-7", "ses-st-today", "stu-03", "excused", [], "Gia đình có việc bận, chờ xếp buổi bù.", 0],
      ["att-8", "ses-st-today", "stu-04", "present", ["Tự tin giao tiếp"], "Xung phong đọc mẫu trước lớp.", 3],

      ["att-9", "ses-mv-prev2", "stu-05", "unexcused", [], "Vắng không báo trước.", 0],
      ["att-10", "ses-mv-prev2", "stu-06", "present", ["Hoàn thành tốt bài về nhà"], "Rất tập trung.", 4],
      ["att-11", "ses-mv-prev2", "stu-07", "present", ["Phát âm tốt"], "Tích cực trả lời câu hỏi.", 3],

      ["att-12", "ses-mv-prev1", "stu-05", "excused", [], "Nghỉ buổi thứ 2 liên tiếp.", 0],
      ["att-13", "ses-mv-prev1", "stu-06", "present", ["Tự tin giao tiếp"], "Đặt câu so sánh rất hay.", 3],
      ["att-14", "ses-mv-prev1", "stu-07", "present", ["Cần ôn từ vựng Unit này"], "Nhầm từ windy và cloudy.", 2],

      ["att-15", "ses-fl-today", "stu-08", "present", ["Tự tin giao tiếp", "Hoàn thành tốt bài về nhà"], "Thuyết trình Space rất mạch lạc.", 4],
      ["att-16", "ses-fl-today", "stu-09", "present", ["Phát âm tốt"], "Trả lời câu hỏi nhanh.", 3],
    ];
    for (const a of attSeed) {
      insertAtt.run(a[0], a[1], a[2], a[3], JSON.stringify(a[4]), a[5], a[6], nowIso);
    }

    // 9. Tuition invoices (mix of paid, sent, pending_verify, and 1 overdue > 10 days)
    const insertInv = db.prepare(
      `INSERT INTO tuition_invoices (
        id, student_id, class_id, billing_period, billing_mode, billable_sessions,
        excused_sessions, fee_per_session, base_amount, adjustment_amount,
        adjustment_reason, final_amount, status, due_date, paid_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const invSeed: [string, string, string, string, number, number, number, number, number, string, number, string, string, string | null][] = [
      ["inv-01", "stu-01", "cls-starters-01", "monthly", 8, 1, 150000, 1200000, -150000, "Trừ 1 buổi nghỉ có phép tháng trước", 1050000, "sent", offsetDate(today, 5), null],
      ["inv-02", "stu-02", "cls-starters-01", "monthly", 8, 0, 150000, 1200000, 0, "", 1200000, "paid", offsetDate(today, 5), nowIso],
      ["inv-03", "stu-03", "cls-starters-01", "monthly", 6, 2, 150000, 900000, 0, "", 900000, "pending_verify", offsetDate(today, 3), null],
      ["inv-04", "stu-04", "cls-starters-01", "monthly", 8, 0, 150000, 1200000, -100000, "Ưu đãi đăng ký cùng anh chị em", 1100000, "paid", offsetDate(today, 5), nowIso],
      ["inv-05", "stu-05", "cls-movers-02", "session_pack", 8, 1, 170000, 1360000, 0, "", 1360000, "sent", offsetDate(today, -14), null],
      ["inv-06", "stu-06", "cls-movers-02", "session_pack", 8, 0, 170000, 1360000, 0, "", 1360000, "paid", offsetDate(today, 4), nowIso],
      ["inv-07", "stu-07", "cls-movers-02", "session_pack", 8, 0, 170000, 1360000, 50000, "Phụ thu bộ sách Fun for Movers", 1410000, "paid", offsetDate(today, 4), nowIso],
      ["inv-08", "stu-08", "cls-flyers-01", "monthly", 8, 0, 190000, 1520000, 0, "", 1520000, "paid", offsetDate(today, 5), nowIso],
      ["inv-09", "stu-09", "cls-flyers-01", "monthly", 8, 0, 190000, 1520000, 0, "", 1520000, "sent", offsetDate(today, 5), null],
    ];
    for (const inv of invSeed) {
      insertInv.run(
        inv[0], inv[1], inv[2], period, inv[3], inv[4], inv[5], inv[6],
        inv[7], inv[8], inv[9], inv[10], inv[11], inv[12], inv[13], nowIso
      );
    }

    // 10. Practice Logs (feeds missed words back into Teacher B1 & Dashboard KPIs)
    const insertPractice = db.prepare(
      `INSERT INTO practice_logs (id, student_id, unit_id, game_type, score_percent, missed_words_json, stars_earned, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const practiceSeed: [string, string, string, string, number, string[], number][] = [
      ["pr-01", "stu-01", "unit-st-04", "listen_tap", 88, ["giraffe"], 3],
      ["pr-02", "stu-02", "unit-st-04", "word_builder", 83, ["giraffe", "hippo"], 3],
      ["pr-03", "stu-03", "unit-st-04", "listen_tap", 67, ["giraffe", "crocodile"], 2],
      ["pr-04", "stu-04", "unit-st-04", "read_match", 100, [], 4],
      ["pr-05", "stu-06", "unit-mv-03", "listen_tap", 92, [], 4],
      ["pr-06", "stu-07", "unit-mv-03", "word_builder", 75, ["umbrella", "cloudy"], 2],
      ["pr-07", "stu-08", "unit-fl-02", "read_match", 95, [], 4],
      ["pr-08", "stu-09", "unit-fl-02", "word_builder", 83, ["astronaut"], 3],
    ];
    for (const p of practiceSeed) {
      insertPractice.run(p[0], p[1], p[2], p[3], p[4], JSON.stringify(p[5]), p[6], nowIso);
    }

    // 11. Mock Exam 15-Shield Results
    const insertExam = db.prepare(
      `INSERT INTO mock_exam_results (
        id, student_id, yle_level, exam_title, exam_date, listening_score, rw_score,
        listening_shields, rw_shields, speaking_shields, teacher_summary, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const examsSeed: [string, string, string, string, string, number, number, number, number, number, string][] = [
      ["ex-01", "stu-01", "starters", "Thi thử Starters Giữa kỳ", offsetDate(today, -10), 92, 80, 5, 4, 4, "Nghe xuất sắc, rèn thêm chính tả các từ dài 7+ chữ cái."],
      ["ex-02", "stu-02", "starters", "Thi thử Starters Giữa kỳ", offsetDate(today, -10), 84, 90, 4, 5, 4, "Đọc viết rất chắc, tự tin hơn khi trả lời Speaking."],
      ["ex-03", "stu-03", "starters", "Thi thử Starters Giữa kỳ", offsetDate(today, -10), 65, 50, 3, 2, 3, "Bé lớp 1 cần kèm thêm kỹ năng đọc chữ và ghép vần Reading."],
      ["ex-04", "stu-04", "starters", "Thi thử Starters Giữa kỳ", offsetDate(today, -10), 95, 85, 5, 4, 5, "Đạt 14/15 khiên, hoàn toàn sẵn sàng thi thật."],
      ["ex-05", "stu-06", "movers", "Thi thử Movers Đợt 1", offsetDate(today, -8), 88, 84, 4, 4, 4, "Cân bằng cả 3 kỹ năng, tiếp tục giữ phong độ."],
      ["ex-06", "stu-08", "flyers", "Thi thử Flyers Đợt 1", offsetDate(today, -5), 94, 92, 5, 5, 4, "Phong độ rất ổn định, mục tiêu 15/15 khiên."],
    ];
    for (const ex of examsSeed) {
      insertExam.run(ex[0], ex[1], ex[2], ex[3], ex[4], ex[5], ex[6], ex[7], ex[8], ex[9], ex[10], nowIso);
    }

    // 12. Sample Speaking Submission
    db.prepare(
      `INSERT INTO speaking_submissions (id, student_id, unit_id, prompt_text, audio_data_url, duration_seconds, teacher_stars, teacher_feedback, created_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)`
    ).run(
      "spk-01",
      "stu-01",
      "unit-st-04",
      "Look at the picture and describe your favourite wild animal in 2 sentences.",
      18,
      5,
      "Phát âm âm cuối /t/ của từ elephant rất rõ ràng!",
      nowIso
    );

    // 13. Parent Views (for Dashboard KPI #6)
    const insertView = db.prepare("INSERT INTO parent_views (id, student_id, viewed_at) VALUES (?, ?, ?)");
    for (const sid of ["stu-01", "stu-02", "stu-03", "stu-04", "stu-06", "stu-07", "stu-08", "stu-09"]) {
      insertView.run(`pv-${sid}`, sid, nowIso);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
