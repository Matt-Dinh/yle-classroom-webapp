import type { AttendanceStatus, BillingMode } from "../billing";
import type { YleLevel } from "../shields";
import type { StaffRole } from "../auth";

export interface AppSettings {
  schoolName: string;
  teacherDisplayName: string;
  quickTags: string[];
  bankBin: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  defaultBillingMode: BillingMode;
  defaultPackSize: number;
  lastBackupAt: string | null;
}

export interface StaffProfile {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  passwordHash: string;
}

export interface ClassRecord {
  id: string;
  name: string;
  slug: string;
  yleLevel: YleLevel;
  billingMode: BillingMode;
  packSize: number;
  feePerSession: number;
  scheduleText: string;
  plannedUnits: number;
  completedUnits: number;
  status: "active" | "paused" | "archived";
  studentCount?: number;
  nextSession?: { date: string; startMinute: number | null; endMinute: number | null } | null;
}

export interface StudentRecord {
  id: string;
  classId: string | null;
  className?: string;
  classSlug?: string;
  fullName: string;
  englishName: string;
  grade: number;
  yleLevel: YleLevel;
  avatarId: string;
  pinHash?: string;
  parentToken: string;
  parentName: string;
  parentPhone: string;
  personalityNote: string;
  totalStars: number;
  makeupCredits: number;
  packRemaining: number;
  status: "active" | "paused" | "archived";
  createdAt: string;
}

export interface YleUnit {
  id: string;
  yleLevel: YleLevel;
  unitNumber: number;
  title: string;
  topic: string;
  grammarFocus: string;
  objectives: string;
  vocabCount?: number;
}

export interface VocabItem {
  id: string;
  unitId: string;
  word: string;
  ipa: string;
  meaningVi: string;
  exampleSentence: string;
  illustrationKey: string;
  audioUrl: string | null;
}

export interface SessionRecord {
  id: string;
  classId: string;
  className?: string;
  classSlug?: string;
  yleLevel?: YleLevel;
  unitId: string | null;
  unitTitle?: string;
  sessionDate: string;
  startMinute?: number | null;
  endMinute?: number | null;
  version?: number;
  sessionType: "regular" | "makeup" | "holiday";
  homeworkAssigned: boolean;
  notes: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  studentName?: string;
  englishName?: string;
  avatarId?: string;
  parentToken?: string;
  status: AttendanceStatus;
  quickTags: string[];
  customNote: string;
  sessionStars: number;
  updatedAt: string;
}

export interface TuitionInvoice {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  yleLevel: YleLevel;
  parentToken: string;
  billingPeriod: string;
  billingMode: BillingMode;
  billableSessions: number;
  excusedSessions: number;
  feePerSession: number;
  baseAmount: number;
  adjustmentAmount: number;
  adjustmentReason: string;
  finalAmount: number;
  status: "draft" | "sent" | "pending_verify" | "paid";
  dueDate: string;
  paidAt: string | null;
  isOverdue: boolean;
}

export interface PracticeLog {
  id: string;
  studentId: string;
  studentName?: string;
  unitId: string;
  unitTitle?: string;
  gameType: "flashcard" | "listen_tap" | "word_builder" | "read_match";
  scorePercent: number;
  missedWords: string[];
  starsEarned: number;
  completedAt: string;
}

export interface MockExamResult {
  id: string;
  studentId: string;
  studentName?: string;
  yleLevel: YleLevel;
  examTitle: string;
  examDate: string;
  listeningScore: number;
  rwScore: number;
  listeningShields: number;
  rwShields: number;
  speakingShields: number;
  totalShields: number;
  teacherSummary: string;
}

export interface SpeakingSubmission {
  id: string;
  studentId: string;
  studentName?: string;
  unitId: string;
  unitTitle?: string;
  promptText: string;
  audioDataUrl: string | null;
  durationSeconds: number;
  teacherStars: number | null;
  teacherFeedback: string;
  createdAt: string;
}

export interface DashboardKpiItem {
  id: string;
  index: number;
  pillar: "TC1" | "TC2" | "TC3" | "TC4" | "TC2-3";
  label: string;
  valueDisplay: string;
  targetDisplay: string;
  status: "green" | "red";
  progressPercent: number;
  detail: string;
}

export interface ActionAlert {
  id: string;
  severity: "red" | "amber";
  category: "attendance" | "tuition" | "homework" | "shields" | "makeup" | "vocab";
  title: string;
  description: string;
  actionLabel: string;
  actionHref?: string;
  copyMessage?: string;
}

export interface DashboardSnapshot {
  kpis: DashboardKpiItem[];
  alerts: ActionAlert[];
  topMissedWords: { word: string; count: number; unitTitle: string }[];
  summaryCounts: {
    activeClasses: number;
    activeStudents: number;
    monthlyRevenueCollected: number;
    monthlyRevenuePending: number;
  };
}
