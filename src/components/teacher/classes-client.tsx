"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  Search,
  Copy,
  ExternalLink,
  UserPlus,
  Star,
  Calendar,
  Gamepad2,
  X,
} from "lucide-react";
import type { ClassRecord, StudentRecord } from "@/lib/db/types";
import type { YleLevel } from "@/lib/shields";
import type { BillingMode } from "@/lib/billing";
import { YleLevelBadge } from "@/components/ui/badges";
import { AVATAR_OPTIONS } from "@/components/illustrations";
import { formatVnd, getInitials } from "@/lib/utils";

export function ClassesClient({
  initialClasses,
  initialStudents,
  isTeacher,
  appOrigin,
}: {
  initialClasses: ClassRecord[];
  initialStudents: StudentRecord[];
  isTeacher: boolean;
  appOrigin: string;
}) {
  const router = useRouter();
  const [classes, setClasses] = useState(initialClasses);
  const [students, setStudents] = useState(initialStudents);
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"none" | "class" | "student" | "csv">("none");
  const [toast, setToast] = useState<string | null>(null);
  const [newStudentResult, setNewStudentResult] = useState<{
    fullName: string;
    plainPin: string;
    parentLink: string;
  } | null>(null);

  // Create class form
  const [clsName, setClsName] = useState("");
  const [clsLevel, setClsLevel] = useState<YleLevel>("starters");
  const [clsBilling, setClsBilling] = useState<BillingMode>("monthly");
  const [clsPack, setClsPack] = useState(8);
  const [clsFee, setClsFee] = useState(150000);
  const [clsSchedule, setClsSchedule] = useState("Thứ 3 & Thứ 6 · 17:30–19:00");

  // 5-min Quick Student Onboarding form
  const [stClassId, setStClassId] = useState(initialClasses[0]?.id ?? "");
  const [stFullName, setStFullName] = useState("");
  const [stEnglishName, setStEnglishName] = useState("");
  const [stGrade, setStGrade] = useState(2);
  const [stLevel, setStLevel] = useState<YleLevel>("starters");
  const [stAvatar, setStAvatar] = useState("fox");
  const [stParentName, setStParentName] = useState("");
  const [stParentPhone, setStParentPhone] = useState("");
  const [stNote, setStNote] = useState("");

  // CSV bulk import
  const [csvClassId, setCsvClassId] = useState(initialClasses[0]?.id ?? "");
  const [csvText, setCsvText] = useState(
    "Họ tên,Tên TA,Khối,Cấp độ,Phụ huynh,SĐT,Ghi chú\nTrần Minh Khôi,Kevin,2,starters,Chị Lan,0987654321,Bé hoạt bát"
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3200);
  }

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClassId !== "all" && s.classId !== selectedClassId) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        s.parentPhone.includes(q)
      );
    });
  }, [students, selectedClassId, search]);

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: clsName,
        yleLevel: clsLevel,
        billingMode: clsBilling,
        packSize: clsPack,
        feePerSession: clsFee,
        scheduleText: clsSchedule,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Không thể tạo lớp");
      return;
    }
    setClasses((prev) => [...prev, { ...data.classRecord, studentCount: 0 }]);
    setClsName("");
    setModal("none");
    notify(`Đã tạo lớp ${data.classRecord.name}`);
    router.refresh();
  }

  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        classId: stClassId || null,
        fullName: stFullName,
        englishName: stEnglishName,
        grade: stGrade,
        yleLevel: stLevel,
        avatarId: stAvatar,
        parentName: stParentName,
        parentPhone: stParentPhone,
        personalityNote: stNote,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Không thể thêm học sinh");
      return;
    }
    setStudents((prev) => [data.student, ...prev]);
    setNewStudentResult({
      fullName: data.student.fullName,
      plainPin: data.plainPin,
      parentLink: `${appOrigin}/p/${data.student.parentToken}`,
    });
    setStFullName("");
    setStEnglishName("");
    setStParentName("");
    setStParentPhone("");
    setStNote("");
    setModal("none");
    notify(`Đã tiếp nhận bé ${data.student.fullName} — PIN: ${data.plainPin}`);
    router.refresh();
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    const targetCls = classes.find((c) => c.id === csvClassId);
    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        csvText,
        classId: csvClassId || null,
        yleLevel: targetCls?.yleLevel ?? "starters",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Lỗi nhập CSV");
      return;
    }
    const listRes = await fetch("/api/students");
    const listData = await listRes.json();
    if (listData.students) setStudents(listData.students);
    setModal("none");
    notify(`Đã nhập hàng loạt ${data.importedCount} học sinh từ CSV`);
    router.refresh();
  }

  function copyLink(url: string, label: string) {
    navigator.clipboard?.writeText(url).catch(() => {});
    notify(`Đã copy ${label}`);
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold heading-tight text-[#101828]">
            Quản lý Lớp học & Hồ sơ Học sinh
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Phân xếp cấp độ Cambridge YLE, nhận học sinh mới trong 5 phút và cấp mã PIN + link Zalo tự động.
          </p>
        </div>

        {isTeacher && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModal("csv")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={() => setModal("class")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tạo lớp mới
            </button>
            <button
              type="button"
              onClick={() => setModal("student")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] shadow-u-xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Nhận học sinh mới (5p)
            </button>
          </div>
        )}
      </div>

      {/* Onboarding Confirmation Card */}
      {newStudentResult && (
        <div className="p-4 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#027A48] space-y-1">
            <div className="font-bold text-sm">
              Tiếp nhận thành công bé {newStudentResult.fullName}
            </div>
            <div>
              Mã PIN 4 số cho bé:{" "}
              <code className="font-mono font-bold px-2 py-0.5 rounded bg-white border border-[#ABEFC6]">
                {newStudentResult.plainPin}
              </code>{" "}
              · Link Phụ huynh:{" "}
              <span className="font-mono underline">{newStudentResult.parentLink}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                copyLink(
                  `Chào ba mẹ bé ${newStudentResult.fullName}, đây là Link Phiếu học tập Zalo (không cần mật khẩu): ${newStudentResult.parentLink} · Mã PIN làm bài của con: ${newStudentResult.plainPin}`,
                  "thông tin PIN & Link Zalo"
                )
              }
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#027A48] text-white cursor-pointer"
            >
              Copy gửi Zalo
            </button>
            <button
              type="button"
              onClick={() => setNewStudentResult(null)}
              className="p-1.5 text-[#027A48] cursor-pointer"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Class Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {classes.map((cls) => {
          const isSelected = selectedClassId === cls.id;
          return (
            <div
              key={cls.id}
              className={`bg-white rounded-xl p-4 border shadow-u-xs space-y-3 transition ${
                isSelected ? "border-[#4F46E5] ring-2 ring-[#4F46E5]/10" : "border-[#EAECF0]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <YleLevelBadge level={cls.yleLevel} />
                <span className="text-xs font-medium text-[#667085] tabular-nums">
                  {cls.studentCount ?? 0} học sinh
                </span>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setSelectedClassId(isSelected ? "all" : cls.id)}
                  className="text-base font-bold text-[#101828] hover:text-[#4F46E5] text-left cursor-pointer"
                >
                  {cls.name}
                </button>
                <div className="flex items-center gap-1.5 text-xs text-[#667085] mt-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{cls.scheduleText}</span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#EAECF0] flex items-center justify-between text-xs">
                <span className="text-[#475467] tabular-nums">
                  {cls.billingMode === "monthly" ? "Theo tháng" : `Gói ${cls.packSize} buổi`}
                  {isTeacher ? ` · ${formatVnd(cls.feePerSession)}/buổi` : ""}
                </span>
                <Link
                  href={`/play/${cls.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-[#58A700] hover:underline"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  Link bé
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Student Roster Table */}
      <div className="bg-white border border-[#EAECF0] rounded-xl overflow-hidden shadow-u-sm">
        <div className="px-4 py-3 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-semibold text-[#101828]">
              Danh sách Học sinh ({filteredStudents.length})
            </h2>
            {selectedClassId !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedClassId("all")}
                className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] cursor-pointer"
              >
                Đang lọc lớp ×
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm tên bé hoặc SĐT phụ huynh..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#D0D5DD] text-xs focus:outline-none focus:border-[#4F46E5]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] border-b border-[#EAECF0] text-xs font-semibold text-[#667085]">
                <th className="py-2.5 px-4">Học sinh</th>
                <th className="py-2.5 px-4">Lớp & Cấp độ</th>
                <th className="py-2.5 px-4">Phụ huynh</th>
                <th className="py-2.5 px-4 text-right">Sao · Quỹ bù</th>
                <th className="py-2.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0] text-xs">
              {filteredStudents.map((st) => (
                <tr key={st.id} className="hover:bg-[#F9FAFB]/70 transition">
                  <td className="py-3 px-4">
                    <Link href={`/classes/students/${st.id}`} className="flex items-center gap-2.5 group">
                      <span className="w-8 h-8 rounded-full bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center font-bold shrink-0">
                        {getInitials(st.fullName)}
                      </span>
                      <div>
                        <div className="font-semibold text-[#101828] group-hover:text-[#4F46E5]">
                          {st.fullName}
                        </div>
                        <div className="text-[#667085]">
                          {st.englishName} · Lớp {st.grade}
                        </div>
                      </div>
                    </Link>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-col items-start gap-1">
                      <span className="font-medium text-[#101828]">{st.className ?? "Chưa xếp lớp"}</span>
                      <YleLevelBadge level={st.yleLevel} />
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#101828]">{st.parentName}</div>
                    <div className="text-[#667085] tabular-nums">{st.parentPhone}</div>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <div className="inline-flex items-center gap-1 font-semibold text-[#B58000]">
                      <Star className="w-3.5 h-3.5 fill-[#FFC800] text-[#E5A400]" />
                      {st.totalStars}
                    </div>
                    <div
                      className={`mt-0.5 ${
                        st.makeupCredits > 3 ? "text-[#B42318] font-semibold" : "text-[#667085]"
                      }`}
                    >
                      {st.makeupCredits} buổi bù
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {isTeacher && st.parentToken && (
                        <button
                          type="button"
                          onClick={() => copyLink(`${appOrigin}/p/${st.parentToken}`, `link Zalo của ${st.fullName}`)}
                          title="Copy Link Phụ huynh"
                          aria-label={`Copy Link Phụ huynh của ${st.fullName}`}
                          className="p-1.5 rounded-lg border border-[#D0D5DD] bg-white text-[#475467] hover:text-[#4F46E5] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <Link
                        href={`/classes/students/${st.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold bg-[#F9FAFB] border border-[#EAECF0] text-[#344054] hover:border-[#4F46E5]"
                      >
                        Hồ sơ
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create Class */}
      {modal === "class" && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#101828]">Tạo lớp Cambridge YLE mới</h3>
              <button type="button" onClick={() => setModal("none")} className="p-1 text-[#667085] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateClass} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Tên lớp</label>
                <input required value={clsName} onChange={(e) => setClsName(e.target.value)} placeholder="VD: Starters 02" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Cấp độ YLE</label>
                  <select value={clsLevel} onChange={(e) => setClsLevel(e.target.value as YleLevel)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                    <option value="starters">Pre A1 Starters</option>
                    <option value="movers">A1 Movers</option>
                    <option value="flyers">A2 Flyers</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Cách tính học phí</label>
                  <select value={clsBilling} onChange={(e) => setClsBilling(e.target.value as BillingMode)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                    <option value="monthly">Theo tháng</option>
                    <option value="session_pack">Theo gói buổi</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Học phí / buổi (VNĐ)</label>
                  <input type="number" required value={clsFee} onChange={(e) => setClsFee(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số buổi / gói</label>
                  <input type="number" min={1} value={clsPack} onChange={(e) => setClsPack(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Lịch học cố định</label>
                <input required value={clsSchedule} onChange={(e) => setClsSchedule(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal("none")} className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] font-semibold cursor-pointer">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer">Tạo lớp</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: 5-Minute Quick Student Onboarding */}
      {modal === "student" && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#101828]">Nhận học sinh mới trong 5 phút</h3>
              <button type="button" onClick={() => setModal("none")} className="p-1 text-[#667085] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Họ và tên bé *</label>
                  <input required value={stFullName} onChange={(e) => setStFullName(e.target.value)} placeholder="VD: Nguyễn Gia Hân" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tên tiếng Anh</label>
                  <input value={stEnglishName} onChange={(e) => setStEnglishName(e.target.value)} placeholder="VD: Hannah" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Xếp lớp</label>
                  <select value={stClassId} onChange={(e) => setStClassId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Cấp độ YLE</label>
                  <select value={stLevel} onChange={(e) => setStLevel(e.target.value as YleLevel)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                    <option value="starters">Starters</option>
                    <option value="movers">Movers</option>
                    <option value="flyers">Flyers</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Khối tiểu học</label>
                  <input type="number" min={1} max={5} value={stGrade} onChange={(e) => setStGrade(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Chọn Avatar nhân vật cho bé</label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setStAvatar(av.id)}
                      className={`py-2 px-1 rounded-lg border text-center font-medium cursor-pointer ${
                        stAvatar === av.id ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA]" : "border-[#EAECF0]"
                      }`}
                    >
                      {av.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tên phụ huynh *</label>
                  <input required value={stParentName} onChange={(e) => setStParentName(e.target.value)} placeholder="VD: Chị Lan" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">SĐT / Zalo *</label>
                  <input required value={stParentPhone} onChange={(e) => setStParentPhone(e.target.value)} placeholder="09xxxxxxxx" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Ghi chú test đầu vào / tính cách</label>
                <input value={stNote} onChange={(e) => setStNote(e.target.value)} placeholder="VD: Bé nhút nhát nhưng nghe hiểu tốt" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal("none")} className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] font-semibold cursor-pointer">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer">Tạo hồ sơ & Cấp PIN + Link</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: CSV Bulk Import */}
      {modal === "csv" && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#101828]">Import danh sách Học sinh từ Excel / CSV</h3>
              <button type="button" onClick={() => setModal("none")} className="p-1 text-[#667085] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCsvImport} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Nhập vào lớp</label>
                <select value={csvClassId} onChange={(e) => setCsvClassId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Dán dữ liệu CSV (Họ tên, Tên TA, Khối, Cấp độ, Phụ huynh, SĐT, Ghi chú)</label>
                <textarea rows={6} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full p-3 rounded-lg border border-[#D0D5DD] font-mono text-xs" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModal("none")} className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] font-semibold cursor-pointer">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer">Import ngay</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
