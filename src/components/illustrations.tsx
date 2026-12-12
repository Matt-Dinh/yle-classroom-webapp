"use client";

import React from "react";

export const AVATAR_OPTIONS = [
  { id: "fox", label: "Cáo cam", bg: "#FFF6D6", border: "#FFC800" },
  { id: "owl", label: "Cú xanh", bg: "#D7FFB8", border: "#58CC02" },
  { id: "lion", label: "Sư tử", bg: "#FFF0D6", border: "#FF9600" },
  { id: "rabbit", label: "Thỏ trắng", bg: "#DDF4FF", border: "#1CB0F6" },
  { id: "dino", label: "Khủng long", bg: "#ECFDF5", border: "#10B981" },
  { id: "panda", label: "Gấu trúc", bg: "#F5F3FF", border: "#7C3AED" },
] as const;

export function StudentAvatar({ avatarId, className = "w-12 h-12" }: { avatarId: string; className?: string }) {
  const opt = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
  return (
    <div
      className={`rounded-2xl flex items-center justify-center p-1.5 shrink-0 ${className}`}
      style={{ backgroundColor: opt.bg, border: `2px solid ${opt.border}` }}
    >
      {avatarId === "owl" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="35" r="22" fill="#58CC02" />
          <ellipse cx="32" cy="43" rx="13" ry="11" fill="#89E219" />
          <path d="M12 21L20 11L25 22Z" fill="#58CC02" />
          <path d="M52 21L44 11L39 22Z" fill="#58CC02" />
          <circle cx="24" cy="31" r="7.5" fill="#FFFFFF" />
          <circle cx="40" cy="31" r="7.5" fill="#FFFFFF" />
          <circle cx="25" cy="31" r="3.6" fill="#3C3C3C" />
          <circle cx="39" cy="31" r="3.6" fill="#3C3C3C" />
          <path d="M29 37L35 37L32 42Z" fill="#FFC800" />
        </svg>
      )}
      {avatarId === "lion" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#EA580C" />
          <circle cx="17" cy="18" r="6" fill="#F59E0B" />
          <circle cx="47" cy="18" r="6" fill="#F59E0B" />
          <circle cx="32" cy="34" r="16" fill="#FBBF24" />
          <circle cx="26" cy="31" r="2.6" fill="#1E293B" />
          <circle cx="38" cy="31" r="2.6" fill="#1E293B" />
          <polygon points="29,36 35,36 32,40" fill="#9A3412" />
          <path d="M27 42Q32 46 37 42" fill="none" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      {avatarId === "rabbit" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <ellipse cx="23" cy="18" rx="5" ry="14" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
          <ellipse cx="41" cy="18" rx="5" ry="14" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
          <ellipse cx="23" cy="19" rx="2.3" ry="8" fill="#FDA4AF" />
          <ellipse cx="41" cy="19" rx="2.3" ry="8" fill="#FDA4AF" />
          <circle cx="32" cy="40" r="17" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="26" cy="38" r="2.5" fill="#1E293B" />
          <circle cx="38" cy="38" r="2.5" fill="#1E293B" />
          <ellipse cx="32" cy="43" rx="3" ry="2" fill="#FB7185" />
        </svg>
      )}
      {avatarId === "dino" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <path d="M18 18L24 11L28 19L35 12L38 20" fill="none" stroke="#059669" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="14" y="18" width="36" height="34" rx="16" fill="#10B981" />
          <ellipse cx="32" cy="44" rx="14" ry="7" fill="#A7F3D0" />
          <circle cx="25" cy="31" r="3" fill="#1E293B" />
          <circle cx="39" cy="31" r="3" fill="#1E293B" />
          <path d="M26 40Q32 45 38 40" fill="none" stroke="#065F46" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}
      {avatarId === "panda" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="17" cy="19" r="7" fill="#1E293B" />
          <circle cx="47" cy="19" r="7" fill="#1E293B" />
          <circle cx="32" cy="35" r="20" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <ellipse cx="24" cy="34" rx="5.5" ry="6.5" fill="#1E293B" transform="rotate(-15 24 34)" />
          <ellipse cx="40" cy="34" rx="5.5" ry="6.5" fill="#1E293B" transform="rotate(15 40 34)" />
          <circle cx="25" cy="33" r="1.8" fill="#FFFFFF" />
          <circle cx="39" cy="33" r="1.8" fill="#FFFFFF" />
          <ellipse cx="32" cy="41" rx="3.5" ry="2.4" fill="#1E293B" />
        </svg>
      )}
      {(avatarId === "fox" || !["owl", "lion", "rabbit", "dino", "panda"].includes(avatarId)) && (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <path d="M12 12L24 24L10 30Z" fill="#FF9600" />
          <path d="M52 12L40 24L54 30Z" fill="#FF9600" />
          <circle cx="32" cy="36" r="20" fill="#FF9600" />
          <path d="M14 40Q32 58 50 40Q32 46 14 40Z" fill="#FFFFFF" />
          <circle cx="24" cy="34" r="3" fill="#3C3C3C" />
          <circle cx="40" cy="34" r="3" fill="#3C3C3C" />
          <ellipse cx="32" cy="42" rx="4" ry="3" fill="#3C3C3C" />
        </svg>
      )}
    </div>
  );
}

export function MascotOwl({ className = "w-16 h-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <circle cx="40" cy="44" r="30" fill="#58CC02" />
      <ellipse cx="40" cy="54" rx="18" ry="15" fill="#89E219" />
      <path d="M14 26L24 14L30 28Z" fill="#58CC02" />
      <path d="M66 26L56 14L50 28Z" fill="#58CC02" />
      <circle cx="29" cy="39" r="10" fill="#FFFFFF" />
      <circle cx="51" cy="39" r="10" fill="#FFFFFF" />
      <circle cx="31" cy="39" r="5" fill="#3C3C3C" />
      <circle cx="49" cy="39" r="5" fill="#3C3C3C" />
      <circle cx="33" cy="37" r="1.8" fill="#FFFFFF" />
      <circle cx="51" cy="37" r="1.8" fill="#FFFFFF" />
      <path d="M36 46L44 46L40 53Z" fill="#FFC800" />
      <ellipse cx="30" cy="72" rx="6" ry="3.5" fill="#FF9600" />
      <ellipse cx="50" cy="72" rx="6" ry="3.5" fill="#FF9600" />
    </svg>
  );
}

export function CambridgeShieldIcon({ filled, className = "w-5 h-5" }: { filled: boolean; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? "#FFC800" : "none"}
      stroke={filled ? "#E5A400" : "#D0D5DD"}
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
    </svg>
  );
}

/**
 * Distinct flat-vector SVG illustrations for every seeded Cambridge YLE vocabulary item
 * (zero duplicate icons within any unit).
 */
export function VocabIllustration({
  illustrationKey,
  word,
  className = "w-20 h-20",
}: {
  illustrationKey: string;
  word: string;
  className?: string;
}) {
  const key = illustrationKey.toLowerCase();

  switch (key) {
    // === Starters Unit 4: Wild Animals ===
    case "elephant":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <ellipse cx="20" cy="40" rx="14" ry="18" fill="#7DD3FC" />
          <ellipse cx="60" cy="40" rx="14" ry="18" fill="#7DD3FC" />
          <ellipse cx="20" cy="40" rx="8" ry="11" fill="#BAE6FD" />
          <ellipse cx="60" cy="40" rx="8" ry="11" fill="#BAE6FD" />
          <circle cx="40" cy="40" r="21" fill="#38BDF8" />
          <path d="M35 45Q35 64 47 64Q51 64 51 60Q51 57 47 57Q42 57 42 45Z" fill="#0EA5E9" />
          <circle cx="32" cy="36" r="3" fill="#1E293B" />
          <circle cx="48" cy="36" r="3" fill="#1E293B" />
        </svg>
      );
    case "giraffe":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <line x1="33" y1="16" x2="31" y2="26" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <line x1="47" y1="16" x2="49" y2="26" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <circle cx="33" cy="14" r="4" fill="#B45309" />
          <circle cx="47" cy="14" r="4" fill="#B45309" />
          <rect x="26" y="24" width="28" height="44" rx="14" fill="#FCD34D" />
          <ellipse cx="40" cy="54" rx="14" ry="10" fill="#FEF3C7" />
          <circle cx="32" cy="36" r="3" fill="#1E293B" />
          <circle cx="48" cy="36" r="3" fill="#1E293B" />
          <circle cx="30" cy="45" r="3.5" fill="#F59E0B" />
          <circle cx="50" cy="44" r="3" fill="#F59E0B" />
        </svg>
      );
    case "monkey":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="17" cy="40" r="9" fill="#92400E" />
          <circle cx="63" cy="40" r="9" fill="#92400E" />
          <circle cx="17" cy="40" r="5" fill="#FDE68A" />
          <circle cx="63" cy="40" r="5" fill="#FDE68A" />
          <circle cx="40" cy="40" r="22" fill="#92400E" />
          <circle cx="32" cy="35" r="10" fill="#FDE68A" />
          <circle cx="48" cy="35" r="10" fill="#FDE68A" />
          <ellipse cx="40" cy="48" rx="16" ry="12" fill="#FDE68A" />
          <circle cx="32" cy="35" r="3" fill="#1E293B" />
          <circle cx="48" cy="35" r="3" fill="#1E293B" />
          <path d="M33 49Q40 55 47 49" fill="none" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "lion":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="28" fill="#EA580C" />
          <circle cx="22" cy="24" r="7" fill="#F59E0B" />
          <circle cx="58" cy="24" r="7" fill="#F59E0B" />
          <circle cx="40" cy="42" r="19" fill="#FBBF24" />
          <circle cx="33" cy="38" r="3" fill="#1E293B" />
          <circle cx="47" cy="38" r="3" fill="#1E293B" />
          <polygon points="36,44 44,44 40,49" fill="#9A3412" />
        </svg>
      );
    case "hippo":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="24" cy="22" r="7" fill="#A78BFA" />
          <circle cx="56" cy="22" r="7" fill="#A78BFA" />
          <circle cx="40" cy="38" r="21" fill="#8B5CF6" />
          <rect x="18" y="42" width="44" height="24" rx="12" fill="#C4B5FD" />
          <circle cx="31" cy="34" r="3" fill="#1E293B" />
          <circle cx="49" cy="34" r="3" fill="#1E293B" />
          <circle cx="30" cy="52" r="3" fill="#6D28D9" />
          <circle cx="50" cy="52" r="3" fill="#6D28D9" />
        </svg>
      );
    case "crocodile":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="12" y="34" width="56" height="24" rx="12" fill="#22C55E" />
          <circle cx="28" cy="30" r="8" fill="#16A34A" />
          <circle cx="44" cy="30" r="8" fill="#16A34A" />
          <circle cx="28" cy="30" r="4" fill="#FFFFFF" />
          <circle cx="44" cy="30" r="4" fill="#FFFFFF" />
          <circle cx="29" cy="30" r="2" fill="#1E293B" />
          <circle cx="45" cy="30" r="2" fill="#1E293B" />
          <path d="M22 50L26 55L30 50L34 55L38 50L42 55L46 50" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );

    // === Starters Unit 5: At School (6 distinct objects) ===
    case "pencil":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#FEF3C7" />
          <g transform="rotate(-35 40 40)">
            <rect x="33" y="18" width="14" height="36" rx="3" fill="#FFC800" />
            <rect x="33" y="16" width="14" height="8" rx="2" fill="#FB7185" />
            <polygon points="33,54 47,54 40,66" fill="#FDE68A" />
            <polygon points="37,61 43,61 40,66" fill="#3C3C3C" />
          </g>
        </svg>
      );
    case "rubber":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#FCE7F3" />
          <g transform="rotate(-20 40 40)">
            <rect x="20" y="28" width="40" height="24" rx="6" fill="#F472B6" />
            <rect x="20" y="28" width="16" height="24" rx="6" fill="#38BDF8" />
          </g>
        </svg>
      );
    case "ruler":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#E0F2FE" />
          <rect x="14" y="30" width="52" height="20" rx="4" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />
          <path d="M22 30v7M30 30v10M38 30v7M46 30v10M54 30v7M62 30v10" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "bookcase":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="16" y="14" width="48" height="52" rx="6" fill="#B45309" />
          <rect x="21" y="20" width="38" height="17" rx="2" fill="#FEF3C7" />
          <rect x="21" y="42" width="38" height="18" rx="2" fill="#FEF3C7" />
          <rect x="24" y="24" width="7" height="13" fill="#EF4444" />
          <rect x="33" y="22" width="7" height="15" fill="#3B82F6" />
          <rect x="42" y="25" width="7" height="12" fill="#10B981" />
          <rect x="24" y="46" width="9" height="14" fill="#8B5CF6" />
          <rect x="35" y="48" width="12" height="12" fill="#F59E0B" />
        </svg>
      );
    case "crayon":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#ECFDF5" />
          <g transform="rotate(30 40 40)">
            <rect x="32" y="24" width="16" height="36" rx="3" fill="#10B981" />
            <polygon points="32,24 48,24 44,14 36,14" fill="#059669" />
            <rect x="32" y="34" width="16" height="14" fill="#065F46" />
            <ellipse cx="40" cy="41" rx="4" ry="5" fill="#A7F3D0" />
          </g>
        </svg>
      );
    case "board":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="18" width="60" height="40" rx="6" fill="#92400E" />
          <rect x="15" y="23" width="50" height="30" rx="2" fill="#065F46" />
          <path d="M22 34h18M22 42h28" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <rect x="32" y="58" width="16" height="4" rx="2" fill="#D97706" />
        </svg>
      );

    // === Movers Unit 3: Weather & Seasons (6 distinct icons) ===
    case "rainbow":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M14 54A26 26 0 0 1 66 54" fill="none" stroke="#FF4B4B" strokeWidth="6" strokeLinecap="round" />
          <path d="M21 54A19 19 0 0 1 59 54" fill="none" stroke="#FFC800" strokeWidth="6" strokeLinecap="round" />
          <path d="M28 54A12 12 0 0 1 52 54" fill="none" stroke="#1CB0F6" strokeWidth="6" strokeLinecap="round" />
          <circle cx="18" cy="56" r="8" fill="#E0F2FE" />
          <circle cx="62" cy="56" r="8" fill="#E0F2FE" />
        </svg>
      );
    case "cloudy":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#F1F5F9" />
          <circle cx="30" cy="44" r="13" fill="#94A3B8" />
          <circle cx="44" cy="38" r="16" fill="#CBD5E1" />
          <circle cx="56" cy="46" r="10" fill="#CBD5E1" />
          <rect x="28" y="44" width="30" height="13" rx="6" fill="#CBD5E1" />
        </svg>
      );
    case "windy":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#ECFEFF" />
          <path d="M16 32h32a6 6 0 1 0-6-6" fill="none" stroke="#06B6D4" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M14 44h44a6 6 0 1 1-6 6" fill="none" stroke="#0EA5E9" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M22 55h20" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "snowing":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#EFF6FF" />
          <circle cx="32" cy="32" r="11" fill="#93C5FD" />
          <circle cx="46" cy="30" r="13" fill="#BFDBFE" />
          <rect x="26" y="32" width="28" height="11" rx="5" fill="#BFDBFE" />
          <circle cx="28" cy="52" r="3" fill="#2563EB" />
          <circle cx="40" cy="56" r="3" fill="#3B82F6" />
          <circle cx="52" cy="51" r="3" fill="#2563EB" />
          <circle cx="35" cy="63" r="2.5" fill="#60A5FA" />
        </svg>
      );
    case "sunny":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="16" fill="#FFC800" />
          <path d="M40 12v8M40 60v8M12 40h8M60 40h8M20 20l6 6M54 54l6 6M60 20l-6 6M26 54l-6 6" stroke="#FF9600" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case "umbrella":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M14 42A26 26 0 0 1 66 42Z" fill="#7C3AED" />
          <path d="M28 42A12 26 0 0 1 52 42Z" fill="#A78BFA" />
          <path d="M40 42v20a5 5 0 0 1-10 0" fill="none" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    // === Flyers Unit 2: Space Explorer (6 distinct space icons) ===
    case "astronaut":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="36" r="22" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
          <rect x="24" y="25" width="32" height="20" rx="10" fill="#1E293B" />
          <ellipse cx="32" cy="31" rx="4" ry="2" fill="#38BDF8" />
          <rect x="24" y="56" width="32" height="12" rx="6" fill="#CBD5E1" />
          <circle cx="40" cy="62" r="3" fill="#4F46E5" />
        </svg>
      );
    case "planet":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="28" fill="#EEF2FF" />
          <ellipse cx="40" cy="42" rx="28" ry="8" fill="none" stroke="#4F46E5" strokeWidth="4" transform="rotate(-18 40 42)" />
          <circle cx="40" cy="40" r="15" fill="#7C3AED" />
          <circle cx="35" cy="35" r="4" fill="#C4B5FD" />
        </svg>
      );
    case "rocket":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#FFF1F2" />
          <path d="M40 14C48 22 50 38 48 52H32C30 38 32 22 40 14Z" fill="#EF4444" />
          <circle cx="40" cy="34" r="5" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="2" />
          <polygon points="32,44 22,56 32,54" fill="#1D4ED8" />
          <polygon points="48,44 58,56 48,54" fill="#1D4ED8" />
          <polygon points="35,54 45,54 40,66" fill="#FFC800" />
        </svg>
      );
    case "telescope":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#F0F9FF" />
          <g transform="rotate(-25 40 34)">
            <rect x="20" y="28" width="40" height="12" rx="3" fill="#2563EB" />
            <rect x="54" y="26" width="8" height="16" rx="2" fill="#1E40AF" />
          </g>
          <path d="M40 40L26 64M40 40L54 64M40 40V64" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case "comet":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#1E1B4B" />
          <path d="M22 58L52 28M30 60L58 34M18 48L46 22" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="52" cy="28" r="10" fill="#FFC800" />
          <circle cx="54" cy="26" r="4" fill="#FEF9C3" />
        </svg>
      );
    case "spaceship":
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#F5F3FF" />
          <ellipse cx="40" cy="36" rx="14" ry="11" fill="#38BDF8" />
          <ellipse cx="40" cy="44" rx="26" ry="9" fill="#6366F1" />
          <circle cx="26" cy="44" r="2.5" fill="#FFC800" />
          <circle cx="40" cy="46" r="2.5" fill="#FFC800" />
          <circle cx="54" cy="44" r="2.5" fill="#FFC800" />
        </svg>
      );

    default: {
      // Unique deterministic geometric emblem + 2-letter monogram + distinct color hue per custom/town/job word
      const palettes = [
        { bg: "#EEF2FF", fg: "#4338CA", ring: "#C7D2FE" },
        { bg: "#ECFDF5", fg: "#065F46", ring: "#A7F3D0" },
        { bg: "#F0F9FF", fg: "#075985", ring: "#BAE6FD" },
        { bg: "#FFF6D6", fg: "#B58000", ring: "#FDE68A" },
        { bg: "#F5F3FF", fg: "#5B21B6", ring: "#DDD6FE" },
        { bg: "#FFF1F2", fg: "#BE123C", ring: "#FECDD3" },
      ];
      const hash = word.split("").reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 0);
      const pal = palettes[hash % palettes.length];
      return (
        <div
          className={`rounded-2xl flex flex-col items-center justify-center font-kid font-bold select-none border-2 ${className}`}
          style={{ backgroundColor: pal.bg, color: pal.fg, borderColor: pal.ring }}
          aria-hidden="true"
        >
          <span className="text-2xl leading-none">{word.slice(0, 2).toUpperCase()}</span>
          <span className="text-[10px] font-sans font-semibold uppercase tracking-wider mt-1 opacity-80">
            {word.length} chữ
          </span>
        </div>
      );
    }
  }
}
