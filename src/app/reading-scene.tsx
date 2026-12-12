"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";
import { Music2, Music4, Pause, Play, Sparkle, Star, Volume2 } from "lucide-react";
import { speakEnglishGb } from "@/components/ui/badges";
import { Button } from "@/components/ui/sunny";
import styles from "./reading-scene.module.css";

function LetterBlock({ letter }: { letter: string }) {
  return (
    <span className={styles.block}>
      <span>{letter}</span>
      <span>{letter.toLowerCase()}</span>
      <span>{letter}</span>
      <span>{letter.toLowerCase()}</span>
    </span>
  );
}

export function ReadingScene() {
  const [paused, setPaused] = useState(false);
  const [reading, setReading] = useState(false);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (paused || event.pointerType !== "mouse") return;
    const frame = event.currentTarget;
    const bounds = frame.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    frame.style.setProperty("--yaw", `${x * 14}deg`);
    frame.style.setProperty("--pitch", `${-y * 12}deg`);
  }

  return (
    <div
      className={styles.scene}
      data-paused={paused}
      data-reading={reading}
      onPointerMove={tilt}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--yaw");
        currentTarget.style.removeProperty("--pitch");
      }}
    >
      <div className={styles.photoPaper} aria-hidden="true" />
      <figure className={styles.featurePhoto}>
        <Image
          src="/classroom/cung-nhau-hoc.webp"
          alt="Các bạn cùng học tiếng Anh quanh bàn với sách, bút màu và máy tính."
          fill
          priority
        />
      </figure>
      <span className={styles.tape} aria-hidden="true" />
      <figure className={styles.snapshot}>
        <div className={styles.snapshotImage}>
          <Image src="/classroom/co-tro.webp" alt="Miss Trang chụp ảnh cùng các bạn nhỏ." fill />
        </div>
      </figure>
      <span className={styles.starSticker} aria-hidden="true">
        <Star fill="currentColor" strokeWidth={1.5} />
        <span className={styles.starFace} />
      </span>
      <div className={styles.dino} onAnimationEnd={() => setReading(false)}>
        <Image src="/reading-dino.webp" alt="Khủng long xanh đeo tai nghe, ôm cuốn sách vàng." fill priority />
      </div>
      <Button
        tone="secondary"
        className={styles.greeting}
        aria-label="Nghe lời chào Hello!"
        onClick={() => {
          speakEnglishGb("Hello!");
          setReading(true);
        }}
      >
        <Volume2 aria-hidden="true" /> <span lang="en">Hello!</span>
      </Button>
      <div className={styles.decorations} aria-hidden="true">
        <LetterBlock letter="A" />
        <LetterBlock letter="B" />
        <LetterBlock letter="C" />
        <Music4 className={styles.notes} strokeWidth={3} />
        <Music2 className={styles.note} strokeWidth={3} />
        <Sparkle className={styles.glint} fill="currentColor" />
        <Sparkle className={styles.spark} fill="currentColor" />
      </div>
      <Button
        tone="secondary"
        className={styles.pause}
        aria-label={paused ? "Tiếp tục hoạt cảnh" : "Tạm dừng hoạt cảnh"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
      </Button>
    </div>
  );
}
