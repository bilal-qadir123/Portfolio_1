"use client";

import { useEffect, useRef } from "react";
import { isCalm } from "@/lib/motion";
import { onTick } from "@/lib/scroll";

type Stamp = { x: number; y: number; born: number; r: number; a: number };
const LIFE = 4; // seconds before a stroke fades
const MAX = 600;

/**
 * Red crayon scribbles (§3.2 Alter Ego). Hold to draw; strokes fade over 4s.
 * Stamped, slightly noisy brush so it reads as wax crayon, not a vector line.
 */
export function Crayon({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!active || isCalm()) return;
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const host = c.parentElement!;
    const stamps: Stamp[] = [];
    let down = false, lx = 0, ly = 0, now = 0, visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(host);

    const pos = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const add = (x: number, y: number) => {
      const d = Math.hypot(x - lx, y - ly);
      const n = Math.max(1, Math.floor(d / 2));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        stamps.push({ x: lx + (x - lx) * t + (Math.random() - 0.5) * 2, y: ly + (y - ly) * t + (Math.random() - 0.5) * 2, born: now, r: 2.4 + Math.random() * 1.4, a: 0.55 + Math.random() * 0.35 });
      }
      if (stamps.length > MAX) stamps.splice(0, stamps.length - MAX);
      lx = x; ly = y;
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a, button, .ae__piece")) return;
      down = true;
      [lx, ly] = pos(e);
    };
    const onMove = (e: PointerEvent) => down && add(...pos(e));
    const onUp = () => (down = false);
    host.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const off = onTick((t) => {
      now = t;
      if (!visible) return;
      const dpr = Math.min(2, window.devicePixelRatio);
      const W = c.clientWidth, H = c.clientHeight;
      if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (let i = stamps.length - 1; i >= 0; i--) {
        const s = stamps[i];
        const age = (t - s.born) / LIFE;
        if (age >= 1) { stamps.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(200,16,46,${(s.a * (1 - age)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return () => {
      off();
      io.disconnect();
      host.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [active]);
  return <canvas ref={ref} className="crayon" data-active={active ? "" : undefined} aria-hidden="true" />;
}
