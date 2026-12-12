"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { Button, Panel } from "./sunny";

const Toolbar = createContext<HTMLDivElement | null>(null);

// A lazy-loaded viewer can contribute controls without moving its editor state.
export function FullscreenActions({ children }: { children: ReactNode }) {
  const toolbar = useContext(Toolbar);
  return toolbar ? createPortal(children, toolbar) : null;
}

export function FullscreenPanel({ title, actions, children }: {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null);
  const ownsFullscreen = useRef(false);

  useEffect(() => {
    if (!expanded) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    const background: HTMLElement[] = [];
    for (let node: HTMLElement | null = panel.current; node?.parentElement && node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          background.push(sibling);
        }
      }
    }

    function syncFullscreen() {
      if (ownsFullscreen.current && !document.fullscreenElement) setExpanded(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && (!document.fullscreenElement || document.fullscreenElement === root)) {
        setExpanded(false);
      }
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      window.removeEventListener("keydown", escape);
      root.style.overflow = previousOverflow;
      background.forEach((element) => { element.inert = false; });
      if (ownsFullscreen.current && document.fullscreenElement === root) {
        void document.exitFullscreen().catch(() => {});
      }
      ownsFullscreen.current = false;
    };
  }, [expanded]);

  function toggle() {
    setExpanded(!expanded);
    // Keep menus rendered into document.body accessible above the editor.
    if (!expanded && document.fullscreenEnabled && !document.fullscreenElement) {
      ownsFullscreen.current = true;
      void document.documentElement.requestFullscreen().catch(() => {
        // Keep the panel maximized within the tab when native fullscreen is blocked.
        ownsFullscreen.current = false;
      });
    }
  }

  const label = expanded ? "Thoát toàn màn hình" : "Toàn màn hình";
  const Icon = expanded ? Minimize2 : Maximize2;
  return (
    <Panel ref={panel} data-expanded={expanded} className={`group/viewer flex min-w-0 flex-col overflow-hidden ${
      expanded ? "fixed inset-0 z-50 m-0! h-dvh rounded-none border-0 shadow-none" : ""
    }`}>
      <div className="@container flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <div className="min-w-16 flex-1">{title}</div>
        {actions}
        <div ref={setToolbar} className="order-last flex w-full flex-wrap items-center justify-end gap-2 empty:hidden @[54rem]:order-none @[54rem]:w-auto" />
        <Button tone="secondary" onClick={toggle} aria-label={label} title={label} className="shrink-0 px-3">
          <Icon className="size-4" aria-hidden />
          <span className="hidden md:inline">{label}</span>
        </Button>
      </div>
      <Toolbar.Provider value={toolbar}>{children}</Toolbar.Provider>
    </Panel>
  );
}
