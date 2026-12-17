"use client";

// The cursor is a toolbox (blueprint §10.1): like switching tools in Photoshop, it changes
// by chapter. Fine pointers only; calm mode and touch keep the native cursor.

import { useEffect, useRef } from "react";
import { onTick } from "@/lib/scroll";
import { live, useStory } from "@/lib/store";
import { isCalm, isFinePointer } from "@/lib/motion";

const TOOL: Record<string, string> = {
  hero: "lens",
  pour: "drop",
  velvet: "glint",
  runway: "stretch",
  clickbait: "play",
  alter: "crayon",
  moonwalk: "spot",
  contact: "spot",
};
// elements that keep the native cursor (grab, loupe…) — the custom one steps aside
const NATIVE = ".tool, .ae__piece, .op-carousel__track, .loupe, input, textarea, [data-native-cursor]";
const INTERACTIVE = "a, button, [role='button'], label, summary";

export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFinePointer() || isCalm()) return;
    const el = root.current!;
    const html = document.documentElement;
    html.classList.add("has-cursor");

    let rx = -100;
    let ry = -100;
    let shown = false;
    let lastX = 0;
    let lastY = 0;

    const setTool = () => {
      const s = useStory.getState();
      el.dataset.tool = s.viewer || s.gridOpen ? "default" : TOOL[s.chapter] ?? "default";
    };
    setTool();
    const unsub = useStory.subscribe(setTool);

    const over = (e: PointerEvent) => {
      const t = e.target as Element | null;
      el.dataset.hover = t?.closest(NATIVE) ? "native" : t?.closest(INTERACTIVE) ? "link" : "";
    };
    const leave = () => {
      shown = false;
      el.dataset.visible = "";
    };
    const down = () => (el.dataset.press = "1");
    const up = () => (el.dataset.press = "");
    document.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });

    const stop = onTick((_, dt) => {
      if (!live.pointer.moved) return;
      const { x, y } = live.pointer;
      if (!shown) {
        shown = true;
        el.dataset.visible = "1";
        rx = x;
        ry = y;
      }
      // dot: no lag · ring: lerp 0.18 per 60 Hz frame, frame-rate independent
      const k = 1 - Math.pow(1 - 0.18, dt * 60);
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      dot.current!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      let extra = "";
      if (el.dataset.tool === "stretch") {
        // runway: the ring stretches into an ellipse along the direction of travel
        const vx = x - lastX;
        const vy = y - lastY;
        const speed = Math.min(1, Math.hypot(vx, vy) / 40);
        const ang = (Math.atan2(vy, vx) * 180) / Math.PI;
        extra = ` rotate(${ang}deg) scale(${1 + speed * 0.9}, ${1 - speed * 0.35})`;
      }
      ring.current!.style.transform = `translate3d(${rx}px, ${ry}px, 0)${extra}`;
      lastX = x;
      lastY = y;
    });

    return () => {
      stop();
      unsub();
      html.classList.remove("has-cursor");
      document.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <div ref={root} className="cursor" aria-hidden="true" data-tool="default">
      <div ref={ring} className="cursor__ring">
        <span className="cursor__glyph" />
      </div>
      <div ref={dot} className="cursor__dot" />
    </div>
  );
}
