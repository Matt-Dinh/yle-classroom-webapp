"use client";

import { Music2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "./sunny";
import styles from "./music-toggle.module.css";

export function MusicToggle({ src }: { src: string }) {
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const label = playing ? "Tắt nhạc" : "Bật nhạc";

  useEffect(() => {
    const audio = player.current;
    if (!audio) return;
    const pauseWhenHidden = () => {
      if (document.hidden) audio.pause();
    };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", pauseWhenHidden);
      audio.pause();
    };
  }, []);

  useEffect(() => {
    const audio = player.current;
    if (!audio || !playing) return;
    const timer = window.setInterval(() => {
      const voice = window.speechSynthesis;
      audio.volume = voice?.speaking || voice?.pending ? 0.06 : Math.min(0.42, audio.volume + 0.06);
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing]);

  async function toggle() {
    const audio = player.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setFailed(false);
    audio.volume = 0.06;
    try {
      await audio.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  return (
    <div className="relative shrink-0">
      <audio
        ref={player}
        src={src}
        preload="none"
        loop
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <Button
        className={styles.toggle}
        tone={playing ? "primary" : "audio"}
        onClick={toggle}
        aria-label={label}
        title={label}
      >
        {playing ? (
          <span className={styles.bars} aria-hidden="true"><span /><span /><span /><span /></span>
        ) : <Music2 size={19} aria-hidden="true" />}
        <span className={styles.label}>{label}</span>
      </Button>
      {failed && (
        <p role="alert" className="absolute top-full right-0 z-10 mt-2 w-44 rounded-control bg-danger-soft p-3 text-sm text-danger-ink shadow-lift">
          Chưa phát được nhạc. Hãy thử lại nhé.
        </p>
      )}
    </div>
  );
}
