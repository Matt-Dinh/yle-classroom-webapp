"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./landing.module.css";

export function LandingContent({ children }: { children: ReactNode }) {
  const content = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!content.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!entry.target.matches(":focus-within") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          entry.target.classList.add(styles.arriving);
        }
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08 });
    for (const item of content.current.querySelectorAll("[data-reveal]")) {
      if (item.getBoundingClientRect().top >= window.innerHeight) observer.observe(item);
    }
    return () => observer.disconnect();
  }, []);

  return <main ref={content} className={styles.content}>{children}</main>;
}
