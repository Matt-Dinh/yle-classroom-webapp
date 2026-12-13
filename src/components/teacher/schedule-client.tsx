"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, ButtonLink, Panel, TextField } from "@/components/ui/sunny";
import { addCalendarDays, recurringDates, weekStart } from "@/lib/schedule";

type ClassItem = { id: string; name: string; status: string; yleLevel: string; scheduleText?: string };
type Slot = { id: string; classId: string; className: string; sessionDate: string; startMinute: number | null; endMinute: number | null; sessionType: string; version: number; seriesId: string | null; seriesVersion: number | null; isException: boolean; lockedReason: string | null };
type WeekData = { week: string; today: string; sessions: Slot[]; classes: ClassItem[] };
type Draft = { classId: string; date: string; startTime: string; endTime: string; sessionType: "regular" | "makeup"; repeats: boolean; weekdays: number[]; until: string; scope: "single" | "following" };

const dayNames = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
const timeLabel = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const dateLabel = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const weekday = (date: string) => ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;

function SlotButton({ slot, onOpen }: { slot: Slot; onOpen: (slot: Slot) => void }) {
  return <button type="button" onClick={() => onOpen(slot)} className="w-full h-full min-h-0 text-left overflow-hidden rounded-control border border-brand-line bg-brand-soft px-2 py-1 text-brand-hover focus-visible:outline-2 focus-visible:outline-focus" aria-label={`${slot.className}, ${slot.startMinute === null || slot.endMinute === null ? "chưa có giờ" : `${timeLabel(slot.startMinute)} đến ${timeLabel(slot.endMinute)}`}, ${dateLabel(slot.sessionDate)}${slot.isException ? ", đã đổi lịch" : ""}`}>
    <span className="block font-bold text-xs truncate">{slot.className}</span>
    <span className="block text-xs tabular-nums">{slot.startMinute === null || slot.endMinute === null ? "Chưa có giờ" : `${timeLabel(slot.startMinute)}–${timeLabel(slot.endMinute)}`}</span>
    {(slot.sessionType === "makeup" || slot.isException || slot.lockedReason) && <span className="block text-xs truncate">{[slot.sessionType === "makeup" && "Học bù", slot.isException && "Đã đổi lịch", slot.lockedReason && "Đã khóa"].filter(Boolean).join(" · ")}</span>}
  </button>;
}

export function ScheduleClient({ initial, canEdit, initialClassId }: { initial: WeekData; canEdit: boolean; initialClassId?: string }) {
  const [data, setData] = useState(initial);
  const [week, setWeek] = useState(initial.week);
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [movedDate, setMovedDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const originalDraft = useRef("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstRender = useRef(true);
  const triggerRef = useRef<HTMLElement | null>(null);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addCalendarDays(week, i)), [week]);
  const activeClasses = data.classes.filter((c) => c.status === "active");

  useEffect(() => {
    const handlePop = () => { const value = new URLSearchParams(window.location.search).get("week"); try { setWeek(weekStart(value ?? initial.today)); } catch { setWeek(weekStart(initial.today)); } };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [initial.today]);

  useEffect(() => {
    if (firstRender.current && week === initial.week && revision === 0) { firstRender.current = false; return; }
    firstRender.current = false;
    const controller = new AbortController();
    fetch(`/api/schedule?week=${encodeURIComponent(week)}`, { signal: controller.signal, cache: "no-store" })
      .then(async (res) => { if (!res.ok) throw new Error("Không tải được lịch học"); return res.json() as Promise<WeekData>; })
      .then((next) => { setData(next); setLoadError(""); })
      .catch((err: unknown) => { if (!controller.signal.aborted) setLoadError(err instanceof Error ? err.message : "Không tải được lịch học"); });
    return () => controller.abort();
  }, [week, revision, initial.week]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (draft && dialog && !dialog.open) dialog.showModal();
    if (!draft && dialog?.open) dialog.close();
  }, [draft]);

  const goWeek = useCallback((date: string) => {
    const next = weekStart(date);
    const url = new URL(window.location.href);
    url.searchParams.set("week", next);
    window.history.pushState({}, "", url);
    setWeek(next);
    setNotice(""); setMovedDate(null);
  }, []);

  function openNew(date: string, minute = 17 * 60 + 30) {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const start = Math.max(0, Math.min(1349, minute));
    setSlot(null); setError(""); setUncertain(false);
    const next: Draft = { classId: activeClasses.find((c) => c.id === initialClassId)?.id ?? activeClasses[0]?.id ?? "", date, startTime: timeLabel(start), endTime: timeLabel(start + 90), sessionType: "regular", repeats: false, weekdays: [weekday(date)], until: addCalendarDays(date, 83), scope: "single" };
    originalDraft.current = JSON.stringify(next); setDraft(next);
  }

  function openSlot(item: Slot) {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSlot(item); setError(""); setUncertain(false);
    const next: Draft = { classId: item.classId, date: item.sessionDate, startTime: item.startMinute === null ? "" : timeLabel(item.startMinute), endTime: item.endMinute === null ? "" : timeLabel(item.endMinute), sessionType: item.sessionType === "makeup" ? "makeup" : "regular", repeats: false, weekdays: [weekday(item.sessionDate)], until: item.sessionDate, scope: "single" };
    originalDraft.current = JSON.stringify(next); setDraft(next);
  }

  function closeDialog() {
    setDraft(null); setError("");
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }

  function requestClose() {
    if (saving) return;
    if (uncertain) { setError("Hãy tải lại lịch để kiểm tra kết quả trước khi đóng."); return; }
    if (draft && JSON.stringify(draft) !== originalDraft.current && !window.confirm("Bỏ các thay đổi chưa lưu?")) return;
    closeDialog();
  }

  async function reloadAfterUncertain() {
    setSaving(true);
    try {
      const response = await fetch(`/api/schedule?week=${encodeURIComponent(week)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Không tải lại được lịch");
      const next = await response.json() as WeekData;
      setData(next);
      if (slot) {
        const refreshed = next.sessions.find((item) => item.id === slot.id);
        if (!refreshed) { closeDialog(); setNotice("Ca đã được dời hoặc xóa. Lịch đã được tải lại."); return; }
        setSlot(refreshed);
      }
      setUncertain(false); setError("Đã tải lại lịch. Hãy kiểm tra lịch trước khi thử lưu lại.");
    } catch { setError("Không tải lại được lịch. Kiểm tra kết nối và thử lại."); }
    finally { setSaving(false); }
  }

  const preview = useMemo(() => {
    if (!draft || slot || !draft.repeats) return null;
    try { return recurringDates(draft.date, draft.until, draft.weekdays); } catch { return []; }
  }, [draft, slot]);

  async function submit(action: "save" | "delete") {
    if (!draft || saving || uncertain) return;
    const body = slot ? { scope: draft.scope, version: slot.version, seriesVersion: slot.seriesVersion ?? undefined, date: draft.date, startTime: draft.startTime, endTime: draft.endTime } : { classId: draft.classId, date: draft.date, startTime: draft.startTime, endTime: draft.endTime, sessionType: draft.sessionType, ...(draft.repeats ? { repeat: { weekdays: draft.weekdays, until: draft.until } } : {}) };
    const query = slot && action === "delete" ? `?${new URLSearchParams({ scope: draft.scope, version: String(slot.version), ...(slot.seriesVersion == null ? {} : { seriesVersion: String(slot.seriesVersion) }) })}` : "";
    setSaving(true); setError("");
    try {
      const check = await fetch("/api/schedule/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(slot ? { action: action === "delete" ? "delete" : "update", id: slot.id, data: body } : { action: "create", data: body }) });
      let previewResult;
      try { previewResult = await check.json(); }
      catch { throw new Error("Không thể kiểm tra lịch. Vui lòng thử lại."); }
      if (!check.ok || !previewResult.canSave) {
        const conflicts = Array.isArray(previewResult.conflicts) ? previewResult.conflicts.map((c: { date: string; className: string; startMinute: number; endMinute: number }) => `${c.className}, ${dateLabel(c.date)}, ${timeLabel(c.startMinute)}–${timeLabel(c.endMinute)}`).join("; ") : "";
        throw new Error(`${previewResult.error ?? "Không thể xác nhận lịch"}${conflicts ? `: ${conflicts}` : ""}`);
      }
      if (Array.isArray(previewResult.warnings) && previewResult.warnings.length && !window.confirm(`${previewResult.warnings.join("\n")}\nTiếp tục lưu?`)) return;
      if (action === "delete" && slot && !window.confirm(`Xóa ${previewResult.count} ca của ${slot.className}, ${slot.startMinute === null || slot.endMinute === null ? "chưa có giờ" : `${timeLabel(slot.startMinute)}–${timeLabel(slot.endMinute)}`}, từ ngày ${dateLabel(slot.sessionDate)}? ${previewResult.skippedExceptions} ca đã đổi riêng sẽ được giữ.`)) return;
      if (action === "save" && slot && draft.scope === "following" && !window.confirm(`Đổi giờ ${previewResult.count} ca của ${slot.className}. ${previewResult.skippedExceptions} ca đã đổi riêng sẽ được giữ. Tiếp tục?`)) return;
      let res: Response;
      try {
        res = await fetch(slot ? `/api/schedule/${encodeURIComponent(slot.id)}${query}` : "/api/schedule", { method: action === "delete" ? "DELETE" : slot ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, ...(action === "delete" ? {} : { body: JSON.stringify(body) }) });
      } catch {
        setUncertain(true); throw new Error("Chưa rõ ca đã được lưu hay chưa. Hãy tải lại lịch trước khi thử lại.");
      }
      let result: { error?: string; conflicts?: { date: string; className: string; startMinute: number; endMinute: number }[] };
      try { result = await res.json(); }
      catch { setUncertain(true); throw new Error("Chưa rõ ca đã được lưu hay chưa. Hãy tải lại lịch trước khi thử lại."); }
      if (res.status >= 500) { setUncertain(true); throw new Error("Chưa rõ ca đã được lưu hay chưa. Hãy tải lại lịch trước khi thử lại."); }
      if (!res.ok) {
        const conflicts = Array.isArray(result.conflicts) ? result.conflicts.map((c: { date: string; className: string; startMinute: number; endMinute: number }) => `${c.className}, ${dateLabel(c.date)}, ${timeLabel(c.startMinute)}–${timeLabel(c.endMinute)}`).join("; ") : "";
        throw new Error(`${result.error ?? "Không lưu được lịch"}${conflicts ? `: ${conflicts}` : ""}`);
      }
      const moved = slot && action === "save" && weekStart(draft.date) !== week;
      closeDialog(); setRevision((n) => n + 1); setMovedDate(moved ? draft.date : null); setNotice(moved ? `Đã dời ca sang ngày ${dateLabel(draft.date)}.` : action === "delete" ? "Đã xóa ca học." : "Đã lưu lịch học.");
    } catch (err) { setError(err instanceof Error ? err.message : "Không thể lưu. Hãy tải lại lịch trước khi thử lại."); }
    finally { setSaving(false); }
  }

  const known = data.sessions.filter((s) => s.startMinute !== null && s.endMinute !== null);
  const minHour = Math.min(7, ...known.map((s) => Math.floor(s.startMinute! / 60)));
  const maxHour = Math.max(21, ...known.map((s) => Math.ceil(s.endMinute! / 60)));
  const height = (maxHour - minHour) * 60 * 0.8;
  const totalMinutes = known.reduce((sum, s) => sum + s.endMinute! - s.startMinute!, 0);

  return <div className="space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="heading-display text-3xl font-bold text-ink-strong">Lịch học</h1><p className="text-sm text-ink-muted">{data.week === week ? `${data.sessions.length} ca · ${Math.floor(totalMinutes / 60)} giờ ${totalMinutes % 60} phút` : "Đang tải lịch…"}</p></div>{canEdit && <Button onClick={() => openNew(data.today >= week && data.today <= days[6] ? data.today : week)}>+ Thêm ca</Button>}</header>
    <Panel className="flex flex-wrap items-center gap-2 p-3"><Button tone="secondary" aria-label="Tuần trước" onClick={() => goWeek(addCalendarDays(week, -7))}>‹</Button><strong className="min-w-44 text-center tabular-nums">{dateLabel(week)} – {dateLabel(days[6])}</strong><Button tone="secondary" aria-label="Tuần sau" onClick={() => goWeek(addCalendarDays(week, 7))}>›</Button><Button tone="secondary" onClick={() => goWeek(data.today)}>Tuần này</Button><label className="text-sm font-semibold">Chọn ngày <input className="ss-field ml-2" type="date" value={week} onChange={(e) => { if (e.target.value) goWeek(e.target.value); }} /></label></Panel>
    {notice && <p role="status" className="rounded-control bg-good-soft p-3 text-good-ink">{notice} {movedDate && <button className="font-bold underline" onClick={() => goWeek(movedDate)}>Xem tuần mới</button>}</p>}
    {loadError && <Panel className="p-4 text-danger-ink" role="alert">{loadError} <Button tone="secondary" onClick={() => setRevision((n) => n + 1)}>Thử lại</Button></Panel>}
    {!activeClasses.length && canEdit && <Panel className="p-4">Chưa có lớp đang hoạt động. <Link href="/classes" className="font-bold text-brand underline">Tạo lớp học</Link></Panel>}
    {data.week === week && <><Panel className="hidden xl:block overflow-hidden p-0"><div className="grid grid-cols-[4rem_repeat(7,minmax(0,1fr))] border-b border-line"><div className="p-2 text-sm text-ink-muted">Giờ</div>{days.map((date, i) => <div key={date} className={`border-l border-line p-2 text-center text-sm ${date === data.today ? "bg-brand-soft font-bold" : ""}`}><div>{dayNames[i]}</div><div className="tabular-nums">{dateLabel(date)}{date === data.today && " · Hôm nay"}</div>{canEdit && <button type="button" className="min-h-11 text-brand underline" onClick={() => openNew(date)}>Thêm ca</button>}</div>)}</div><div className="grid grid-cols-[4rem_repeat(7,minmax(0,1fr))]"><div className="relative" style={{ height }}>{Array.from({ length: maxHour - minHour + 1 }, (_, i) => <span key={i} className="absolute right-2 -translate-y-1/2 text-xs tabular-nums text-ink-muted" style={{ top: i * 48 }}>{timeLabel((minHour + i) * 60)}</span>)}</div>{days.map((date) => <div key={date} className="relative border-l border-line" style={{ height }} onClick={(e) => { if (!canEdit || e.target !== e.currentTarget) return; const offset = e.clientY - e.currentTarget.getBoundingClientRect().top; openNew(date, Math.floor((minHour * 60 + offset / 0.8) / 30) * 30); }}>
      {Array.from({ length: (maxHour - minHour) * 2 }, (_, i) => <div key={i} className="pointer-events-none absolute w-full border-t border-line" style={{ top: i * 24 }} />)}
      {known.filter((s) => s.sessionDate === date).map((s) => <div key={s.id} className="absolute inset-x-0.5" style={{ top: (s.startMinute! - minHour * 60) * 0.8, height: (s.endMinute! - s.startMinute!) * 0.8 }}><SlotButton slot={s} onOpen={openSlot} /></div>)}
    </div>)}</div><div className="grid grid-cols-7 gap-2 border-t border-line p-3">{days.map((date, i) => <details key={date}><summary className="cursor-pointer text-sm font-semibold text-brand">{dayNames[i]} · {data.sessions.filter((s) => s.sessionDate === date).length} ca</summary><div className="mt-2 grid gap-2">{data.sessions.filter((s) => s.sessionDate === date).map((s) => <div key={s.id} className="min-h-11"><SlotButton slot={s} onOpen={openSlot} /></div>)}</div></details>)}</div>{data.sessions.some((s) => s.startMinute === null) && <div className="border-t border-line p-3"><h2 className="font-bold">Chưa có giờ</h2><div className="mt-2 flex flex-wrap gap-2">{data.sessions.filter((s) => s.startMinute === null).map((s) => <div key={s.id} className="min-h-11 w-48"><SlotButton slot={s} onOpen={openSlot} /></div>)}</div></div>}</Panel>
    <div className="space-y-3 xl:hidden"><nav aria-label="Ngày trong tuần" className="grid grid-cols-7 gap-1">{days.map((date, i) => <a key={date} href={`#day-${date}`} className={`rounded-control border border-line p-1 text-center text-xs ${date === data.today ? "bg-brand-soft font-bold" : "bg-surface"}`}><span className="block">{i === 6 ? "CN" : `T${i + 2}`}</span><span>{date.slice(8)}</span><span className="block">{data.sessions.filter((s) => s.sessionDate === date).length} ca</span></a>)}</nav>{days.map((date, i) => <Panel key={date} id={`day-${date}`} className="scroll-mt-24 p-3"><div className="flex items-center justify-between gap-2"><h2 className="font-bold">{dayNames[i]} · {dateLabel(date)} {date === data.today && "· Hôm nay"}</h2>{canEdit && <Button tone="secondary" onClick={() => openNew(date)}>Thêm ca</Button>}</div><div className="mt-2 grid gap-2">{data.sessions.filter((s) => s.sessionDate === date).map((s) => <div key={s.id} className="min-h-12"><SlotButton slot={s} onOpen={openSlot} /></div>)}{!data.sessions.some((s) => s.sessionDate === date) && <p className="text-sm text-ink-muted">Chưa có ca học.</p>}</div></Panel>)}</div></>}
    <dialog ref={dialogRef} onCancel={(e) => { e.preventDefault(); requestClose(); }} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(100%-1.5rem,36rem)] overflow-y-auto rounded-panel border border-line bg-surface p-0 text-ink shadow-paper backdrop:bg-night/60">
      {draft && <form onSubmit={(e) => { e.preventDefault(); void submit("save"); }} className="space-y-4 p-4 sm:p-6"><div className="flex items-start justify-between gap-4"><h2 className="heading-display text-2xl font-bold">{slot ? "Chi tiết ca học" : "Thêm ca học"}</h2><Button tone="secondary" disabled={saving} onClick={requestClose}>Đóng</Button></div>
        {slot?.lockedReason && <p className="rounded-control bg-notice-soft p-3 text-sm text-notice-ink">{slot.lockedReason}</p>}
        {slot && slot.startMinute === null && <p className="rounded-control bg-notice-soft p-3 text-sm text-notice-ink">Ca cũ chưa có giờ. {slot.lockedReason ? "Giờ học chưa được ghi nhận." : "Cô nhập giờ trước khi điểm danh."}</p>}
        <label className="grid gap-1 text-sm font-semibold">Lớp học<select className="ss-field" value={draft.classId} disabled={!!slot || !canEdit} onChange={(e) => setDraft({ ...draft, classId: e.target.value })} required><option value="">Chọn lớp</option>{slot && !data.classes.some((c) => c.id === slot.classId) && <option value={slot.classId}>{slot.className} · Đã lưu trữ</option>}{data.classes.filter((c) => c.status === "active" || c.id === draft.classId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        {!slot && data.classes.find((c) => c.id === draft.classId)?.scheduleText && <p className="rounded-control bg-page p-3 text-sm text-ink-muted">Mô tả lịch công khai hiện có: {data.classes.find((c) => c.id === draft.classId)?.scheduleText}. Mô tả này không tự tạo ca và có thể khác lịch nội bộ.</p>}
        <TextField id="schedule-date" label={draft.repeats ? "Từ ngày" : "Ngày học"} type="date" value={draft.date} disabled={!canEdit || !!slot?.lockedReason || draft.scope === "following"} onChange={(e) => setDraft({ ...draft, date: e.target.value, ...(!slot && !draft.repeats && e.target.value ? { weekdays: [weekday(e.target.value)], until: addCalendarDays(e.target.value, 83) } : {}) })} required />
        <div className="grid grid-cols-2 gap-3"><TextField id="schedule-start" label="Giờ bắt đầu" type="time" value={draft.startTime} disabled={!canEdit || !!slot?.lockedReason} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} required /><TextField id="schedule-end" label="Giờ kết thúc" type="time" value={draft.endTime} disabled={!canEdit || !!slot?.lockedReason} onChange={(e) => setDraft({ ...draft, endTime: e.target.value })} required /></div>
        <label className="grid gap-1 text-sm font-semibold">Loại ca<select className="ss-field" disabled={!!slot || !canEdit} value={draft.sessionType} onChange={(e) => setDraft({ ...draft, sessionType: e.target.value as Draft["sessionType"] })}><option value="regular">Ca thường</option><option value="makeup">Học bù</option></select></label>
        {!slot && canEdit && <><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={draft.repeats} onChange={(e) => setDraft({ ...draft, repeats: e.target.checked })} /> Lặp hằng tuần</label>{draft.repeats && <><fieldset><legend className="text-sm font-semibold">Các ngày học</legend><div className="mt-2 flex flex-wrap gap-2">{dayNames.map((name, i) => <label key={name} className="flex min-h-11 items-center gap-1 rounded-control border border-line px-2 text-sm"><input type="checkbox" checked={draft.weekdays.includes(i + 1)} onChange={(e) => setDraft({ ...draft, weekdays: e.target.checked ? [...draft.weekdays, i + 1] : draft.weekdays.filter((d) => d !== i + 1) })} />{name}</label>)}</div></fieldset><TextField id="schedule-until" label="Đến hết ngày" type="date" value={draft.until} onChange={(e) => setDraft({ ...draft, until: e.target.value })} required /><p className="text-sm text-ink-muted">{preview?.length ? `Sẽ thêm ${preview.length} ca, từ ${dateLabel(preview[0])} đến ${dateLabel(preview[preview.length - 1])}. Mỗi thứ là một chuỗi riêng.` : "Chọn ngày kết thúc và thứ hợp lệ trong tối đa 52 tuần."}</p></>}</>}
        {slot?.seriesId && !slot.isException && canEdit && !slot.lockedReason && <label className="grid gap-1 text-sm font-semibold">Phạm vi thay đổi<select className="ss-field" value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value as Draft["scope"] })}><option value="single">Chỉ ca này</option><option value="following">Ca này và các ca tiếp theo cùng thứ</option></select><span className="font-normal text-ink-muted">Các ca đã đổi riêng được giữ nguyên.</span></label>}
        {error && <p role="alert" className="rounded-control bg-danger-soft p-3 text-sm text-danger-ink">{error}</p>}
        <div className="flex flex-wrap gap-2">{uncertain && <Button tone="secondary" disabled={saving} onClick={() => void reloadAfterUncertain()}>Tải lại lịch</Button>}{slot && slot.sessionDate === data.today && !uncertain && <ButtonLink tone="secondary" href={`/today?sessionId=${encodeURIComponent(slot.id)}`}>Điểm danh</ButtonLink>}{canEdit && !slot?.lockedReason && <><Button type="submit" disabled={saving || uncertain || !draft.classId || (!!draft.repeats && !preview?.length)}>{saving ? "Đang lưu…" : slot ? "Lưu thay đổi" : preview?.length ? `Thêm ${preview.length} ca` : "Thêm ca"}</Button>{slot && <Button tone="secondary" disabled={saving || uncertain} onClick={() => void submit("delete")}>Xóa ca</Button>}</>}</div>
      </form>}
    </dialog>
  </div>;
}
