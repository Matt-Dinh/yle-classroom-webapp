export type YleLevel = "starters" | "movers" | "flyers";

export interface ShieldSummary {
  listening: number;
  readingWriting: number;
  speaking: number;
  total: number;
  status: "green" | "amber" | "red";
  verdict: string;
}

export const YLE_LEVEL_META: Record<
  YleLevel,
  { label: string; short: string; ageRange: string; dotColor: string; bg: string; text: string; border: string }
> = {
  starters: {
    label: "Pre A1 Starters",
    short: "Starters",
    ageRange: "6–8 tuổi",
    dotColor: "#10B981",
    bg: "#ECFDF5",
    text: "#065F46",
    border: "#A7F3D0",
  },
  movers: {
    label: "A1 Movers",
    short: "Movers",
    ageRange: "8–10 tuổi",
    dotColor: "#0EA5E9",
    bg: "#F0F9FF",
    text: "#075985",
    border: "#BAE6FD",
  },
  flyers: {
    label: "A2 Flyers",
    short: "Flyers",
    ageRange: "9–11 tuổi",
    dotColor: "#7C3AED",
    bg: "#F5F3FF",
    text: "#5B21B6",
    border: "#DDD6FE",
  },
};

export function clampShield(val: number): number {
  return Math.max(1, Math.min(5, Math.round(val)));
}

/**
 * Converts percentage accuracy (0-100) from Listening or Reading & Writing test into 1-5 Cambridge shields.
 */
export function percentToShields(percent: number): number {
  const clamped = Math.max(0, Math.min(100, percent));
  if (clamped >= 90) return 5;
  if (clamped >= 75) return 4;
  if (clamped >= 60) return 3;
  if (clamped >= 40) return 2;
  return 1;
}

/**
 * Evaluates Cambridge YLE readiness against Plan Sheet 3 KPI #7 thresholds:
 * - Green: total >= 12/15 AND no individual skill < 3 shields.
 * - Red: total < 10/15 OR any skill <= 2 shields.
 * - Amber: 10-11/15 with all skills >= 3.
 */
export function evaluateShields(
  listeningRaw: number,
  rwRaw: number,
  speakingRaw: number,
  level: YleLevel = "starters"
): ShieldSummary {
  const listening = clampShield(listeningRaw);
  const readingWriting = clampShield(rwRaw);
  const speaking = clampShield(speakingRaw);
  const total = listening + readingWriting + speaking;
  const levelName = YLE_LEVEL_META[level].short;
  const hasWeakSkill = listening <= 2 || readingWriting <= 2 || speaking <= 2;

  if (total >= 12 && !hasWeakSkill) {
    return {
      listening,
      readingWriting,
      speaking,
      total,
      status: "green",
      verdict: `Đạt chuẩn Xanh (${total}/15 khiên) — Con đã sẵn sàng dự thi ${levelName}.`,
    };
  }

  if (total < 10 || hasWeakSkill) {
    const weakNames: string[] = [];
    if (listening <= 2) weakNames.push("Listening");
    if (readingWriting <= 2) weakNames.push("Reading & Writing");
    if (speaking <= 2) weakNames.push("Speaking");
    const detail = weakNames.length > 0 ? ` (${weakNames.join(", ")} ≤ 2 khiên)` : "";
    return {
      listening,
      readingWriting,
      speaking,
      total,
      status: "red",
      verdict: `Cần kèm bổ trợ${detail} — Giáo viên sẽ luyện tăng cường kỹ năng yếu trước khi thi ${levelName}.`,
    };
  }

  return {
    listening,
    readingWriting,
    speaking,
    total,
    status: "amber",
    verdict: `Tiến bộ đều (${total}/15 khiên) — Luyện thêm để cán mốc 12/15 khiên thi thật ${levelName}.`,
  };
}
