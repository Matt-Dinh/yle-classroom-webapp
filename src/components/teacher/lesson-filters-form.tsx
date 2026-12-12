"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { LessonFilters } from "@/lib/lesson-plans";
import { YLE_LEVEL_META } from "@/lib/shields";

const field = "w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink";

export function LessonFiltersForm({
  classes,
  filters,
}: {
  classes: { id: string; name: string }[];
  filters: LessonFilters;
}) {
  const [program, setProgram] = useState(filters.program ?? "");
  const [level, setLevel] = useState(filters.yleLevel ?? String(filters.grade ?? ""));

  return (
    <form method="get" action="/library/lessons" aria-label="Tìm giáo án" className="rounded-xl border border-line bg-surface p-4 shadow-paper">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="space-y-1 text-sm font-medium text-ink-strong lg:col-span-2">
          <span>Tên hoặc chủ đề</span>
          <input className={field} name="q" type="search" defaultValue={filters.q ?? ""} maxLength={200} placeholder="VD: Animals" />
        </label>
        <label className="space-y-1 text-sm font-medium text-ink-strong">
          <span>Chương trình</span>
          <select
            className={field}
            name="program"
            value={program}
            onChange={(event) => {
              const selected = event.currentTarget.value;
              setProgram(selected);
              if ((selected === "cambridge_yle" && /^\d$/.test(level)) || (selected === "global_success" && !/^\d$/.test(level))) {
                setLevel("");
              }
            }}
          >
            <option value="">Tất cả</option>
            <option value="cambridge_yle">Cambridge YLE</option>
            <option value="global_success">Global Success</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium text-ink-strong">
          <span>Cấp độ hoặc khối</span>
          <select className={field} name={/^\d$/.test(level) ? "grade" : "yleLevel"} value={level} onChange={(event) => setLevel(event.currentTarget.value)}>
            <option value="">Tất cả</option>
            {program !== "global_success" && (
              <optgroup label="Cambridge YLE">
                {Object.entries(YLE_LEVEL_META).map(([value, meta]) => <option key={value} value={value}>{meta.short}</option>)}
              </optgroup>
            )}
            {program !== "cambridge_yle" && (
              <optgroup label="Global Success">
                {[1, 2, 3, 4, 5].map((grade) => <option key={grade} value={grade}>Khối {grade}</option>)}
              </optgroup>
            )}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium text-ink-strong">
          <span>Lớp dạy</span>
          <select className={field} name="classId" defaultValue={filters.classId ?? ""}>
            <option value="">Tất cả</option>
            {classes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium text-ink-strong">
          <span>Ngày dạy</span>
          <input className={field} name="plannedDate" type="date" defaultValue={filters.plannedDate ?? ""} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg border border-brand-line bg-brand-soft px-3 py-2 text-sm font-semibold text-brand-hover hover:bg-brand-line">
          <Search className="size-4" aria-hidden="true" /> Tìm giáo án
        </button>
        {Object.values(filters).some(Boolean) && (
          <Link href="/library/lessons" className="text-sm font-semibold text-ink-soft hover:underline">Bỏ bộ lọc</Link>
        )}
      </div>
    </form>
  );
}
