"use client";

import { useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./sunny";
import styles from "./carousel.module.css";

type Slide = {
  label: string;
  content: ReactNode;
  preview?: ReactNode;
};

type CarouselProps = {
  id: string;
  title: string;
  slides: Slide[];
  index?: number;
  onChange?: (index: number) => void;
  "data-reveal"?: boolean;
};

export function Carousel({ id, title, slides, index, onChange, ...attributes }: CarouselProps) {
  const [current, setCurrent] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const selected = index ?? current;
  const active = slides[selected] ? selected : 0;
  const previews = slides.length === 3 && slides.every((slide) => slide.preview);

  function select(next: number) {
    const position = (next + slides.length) % slides.length;
    if (index === undefined) setCurrent(position);
    onChange?.(position);
  }

  if (!slides.length) return null;

  return (
    <section
      {...attributes}
      aria-labelledby={id}
      aria-roledescription="băng chuyền"
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        if (event.target instanceof Element && event.target.closest("[data-slide]")) {
          heading.current?.focus({ preventScroll: true });
        }
        select(active + (event.key === "ArrowLeft" ? -1 : 1));
      }}
    >
      <div className={styles.heading}>
        <h2 ref={heading} id={id} tabIndex={-1} className="heading-display">{title}</h2>
        {slides.length > 1 && (
          <div className="flex shrink-0 items-center gap-2.5">
            <Button tone="secondary" className={styles.arrow} aria-label={`${title} – xem trước`} onClick={() => select(active - 1)}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button tone="secondary" className={styles.arrow} aria-label={`${title} – xem tiếp`} onClick={() => select(active + 1)}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
      <p className="sr-only" role="status">{slides[active].label}, {active + 1} trên {slides.length}</p>
      <div
        className={styles.track}
        onTouchStart={({ touches }) => {
          touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!touch.current) return;
          const dx = changedTouches[0].clientX - touch.current.x;
          const dy = changedTouches[0].clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) select(active - Math.sign(dx));
        }}
      >
        {slides.map((slide, i) => (
          <div key={slide.label} data-slide={i} className={i === active ? styles.selected : styles.preview}>
            {i === active ? slide.content : previews && (
              <button
                type="button"
                aria-label={`Xem ${slide.label}`}
                onClick={(event) => {
                  if (event.detail === 0) heading.current?.focus({ preventScroll: true });
                  select(i);
                }}
              >
                {slide.preview}
              </button>
            )}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className={styles.dots}>
          {slides.map((slide, i) => (
            <button
              type="button"
              key={slide.label}
              aria-label={`Chuyển đến ${slide.label}`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => select(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
