import type { Metadata } from "next";
import { ArrowLeft, Volume2 } from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Carousel } from "@/components/ui/carousel";
import { MusicToggle } from "@/components/ui/music-toggle";
import { FilePicker } from "@/components/ui/file-picker";
import { FullscreenPanel } from "@/components/ui/fullscreen-panel";
import { Button, ButtonLink, Panel, Progress, TextField } from "@/components/ui/sunny";
import { YleLevelBadge } from "@/components/ui/badges";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const swatches = [
  { name: "Xanh lá tươi · leaf", className: "bg-leaf text-ink" },
  { name: "Vàng sao · reward", className: "bg-reward text-ink" },
  { name: "Xanh nghe · audio-soft", className: "bg-audio-soft text-audio-ink" },
  { name: "Giấy · surface", className: "bg-surface text-ink" },
];

export default function DesignSystemPage() {
  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-7 sm:px-8 sm:py-10">
      <div><ButtonLink href="/" tone="secondary"><ArrowLeft className="size-4" aria-hidden="true" /> Trang chủ</ButtonLink></div>
      <header className="flex flex-wrap items-center gap-5 rounded-panel rounded-bl-lg bg-night p-6 text-chalk sm:p-8">
        <BrandMark size={88} className="ring-reward/40" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-reward">{APP_NAME}</p>
          <h1 className="heading-display text-4xl font-bold sm:text-5xl">Design system</h1>
          <p className="text-brand-soft">Màu, kiểu chữ và thành phần dùng chung trong app.</p>
        </div>
      </header>
      <section aria-labelledby="foundations" className="grid gap-3">
        <h2 id="foundations" className="heading-display text-3xl font-bold">Màu và kiểu chữ</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {swatches.map(({ name, className }) => (
            <div key={name} className={`flex min-h-20 items-end rounded-panel border border-line p-3 text-sm font-semibold ${className}`}>{name}</div>
          ))}
        </div>
        <p className="text-sm text-ink-soft">Baloo 2 cho tiêu đề. Plus Jakarta Sans cho nội dung. <span className="font-mono">JetBrains Mono</span> cho mã và phiên âm.</p>
      </section>
      <div className="grid gap-5 sm:grid-cols-2">
        <section aria-labelledby="actions">
          <Panel className="grid h-full content-start gap-4 p-5">
            <h2 id="actions" className="heading-display text-2xl font-bold">Nút và trạng thái</h2>
            <div className="flex flex-wrap gap-3">
              <Button>Lưu điểm danh</Button>
              <Button tone="secondary">Hủy</Button>
              <Button disabled aria-busy="true">Đang lưu…</Button>
              <Button tone="audio" play><Volume2 className="size-5" aria-hidden="true" /> Nghe lại</Button>
              <Button tone="reward" play>Tiếp tục</Button>
              <MusicToggle src="/hello-miss-trang.mp3" />
            </div>
            <div className="flex flex-wrap gap-2">
              <YleLevelBadge level="starters" />
              <YleLevelBadge level="movers" />
              <YleLevelBadge level="flyers" />
            </div>
          </Panel>
        </section>
        <section aria-labelledby="fields-progress">
          <Panel className="grid h-full content-start gap-5 p-5">
            <h2 id="fields-progress" className="heading-display text-2xl font-bold">Trường nhập và tiến độ</h2>
            <TextField id="preview-class" label="Tên lớp" defaultValue="Starters 01" hint="Tên sẽ xuất hiện trên link gửi phụ huynh." />
            <TextField id="preview-pin" label="Mã PIN" inputMode="numeric" defaultValue="12" error="Nhập đủ 4 chữ số." />
            <Progress label="Câu" value={3} max={5} />
            <FilePicker accept=".docx,.pdf" hint="Word hoặc PDF · Chỉ chọn thử, không tải lên" />
          </Panel>
        </section>
      </div>
      <FullscreenPanel title={<h2 className="heading-display text-2xl font-bold">Xem tài liệu</h2>}>
        <div className="grid flex-1 place-items-center bg-canvas-muted p-8 text-ink-soft">
          Mở toàn màn hình để xem rộng hơn. Nhấn Esc để trở lại.
        </div>
      </FullscreenPanel>
      <Carousel
        id="preview-carousel"
        title="Băng chuyền khóa học"
        slides={(["starters", "movers", "flyers"] as const).map((level) => ({
          label: level,
          preview: <span className="ss-tile block p-5"><YleLevelBadge level={level} /></span>,
          content: <Panel className="bg-brand-soft p-5"><YleLevelBadge level={level} /></Panel>,
        }))}
      />
    </main>
  );
}
