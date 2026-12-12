"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/sunny";
import styles from "./classroom-train.module.css";

const wheels = [
  [173, 647], [404, 647], [698, 647], [928, 647],
  [1206, 647], [1432, 647], [1968, 663],
];

export function ClassroomTrain() {
  const scene = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!scene.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(scene.current);
    return () => observer.disconnect();
  }, []);

  const label = paused ? "Cho tàu chạy tiếp" : "Tạm dừng đoàn tàu";

  return (
    <div className={styles.scene} ref={scene} data-running={visible && loaded && !paused}>
      <div className={styles.train}>
        <div className={styles.carriages}>
          <Image
            src="/classroom-train.webp"
            width={2172}
            height={724}
            alt="Miss Trang và sáu bạn nhỏ phiên bản chibi ngồi trên nóc đoàn tàu nhiều màu, vẫy tay chào."
            onLoad={() => setLoaded(true)}
          />
          {wheels.map(([x, y]) => (
            <span
              key={x}
              aria-hidden="true"
              className={styles.wheel}
              style={{ "--x": x / 2172, "--y": y / 724 } as CSSProperties}
            />
          ))}
          <div className={styles.steam} aria-hidden="true">
            <span /><span /><span />
          </div>
        </div>
      </div>
      <Button
        className={styles.control}
        tone="secondary"
        aria-label={label}
        title={label}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
      </Button>
    </div>
  );
}
