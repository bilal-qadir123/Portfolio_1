"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { media } from "@/content/projects";
import { isFinePointer, isCalm } from "@/lib/motion";

/**
 * Material loupe (§3.2 Quiet Luxury): a 140px brass-rimmed lens, 2.2× (1.8× on DPR-2).
 * DOM version (background-image zoom). Pointer-only; it never hides the work at rest.
 */
export function Loupe({ k, children }: { k: string; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = wrap.current!;
    const l = lens.current!;
    if (!isFinePointer() || isCalm()) return;
    const m = media[k];
    const src = `${m.src}-${m.variants[m.variants.length - 1]}.webp`;
    const zoom = window.devicePixelRatio >= 2 ? 1.8 : 2.2;
    l.style.backgroundImage = `url("${src}")`;
    const move = (e: PointerEvent) => {
      const r = w.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      l.style.transform = `translate(${x - 70}px, ${y - 70}px)`;
      l.style.backgroundSize = `${r.width * zoom}px ${r.height * zoom}px`;
      l.style.backgroundPosition = `${-(x * zoom - 70)}px ${-(y * zoom - 70)}px`;
    };
    const enter = () => l.setAttribute("data-on", "");
    const leave = () => l.removeAttribute("data-on");
    w.addEventListener("pointermove", move);
    w.addEventListener("pointerenter", enter);
    w.addEventListener("pointerleave", leave);
    return () => {
      w.removeEventListener("pointermove", move);
      w.removeEventListener("pointerenter", enter);
      w.removeEventListener("pointerleave", leave);
    };
  }, [k]);
  return (
    <div className="loupe" ref={wrap}>
      {children}
      <div className="loupe__lens" ref={lens} aria-hidden="true" />
    </div>
  );
}
