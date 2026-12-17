"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { media } from "@/content/projects";
import { isCalm } from "@/lib/motion";
import { onTick } from "@/lib/scroll";
import { useStory } from "@/lib/store";

type Spark = { x: number; y: number; life: number; size: number };

/**
 * Gold glints (§3.2 Velvet). The poster is sampled once at low resolution; bright, warm
 * (gold-hue) pixels become glint sites. Near the pointer they flash 4-point stars; when
 * idle, one random site glints about every 2s. Canvas 2D: cheaper than a shader pass here.
 */
export function Glints({ k, children }: { k: string; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const tier = useStory((s) => s.gpuTier);

  useEffect(() => {
    // weak devices skip glints (§6.5); wait until the tier is known
    if (isCalm() || tier === -1 || tier === 1) return;
    const w = wrap.current!;
    const c = cvs.current!;
    const ctx = c.getContext("2d")!;
    const m = media[k];
    const sites: [number, number][] = []; // normalised 0..1
    const img = new Image();
    img.src = `${m.src}-480.webp`;
    img.onload = () => {
      const S = 120;
      const h = Math.round((S * m.height) / m.width);
      const off = document.createElement("canvas");
      off.width = S;
      off.height = h;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      o.drawImage(img, 0, 0, S, h);
      const d = o.getImageData(0, 0, S, h).data;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < S; x++) {
          const i = (y * S + x) * 4;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const warm = r > b * 1.25 && g > b; // gold / rose-gold hue band
          if (lum > 0.72 && warm) sites.push([x / S, y / h]);
        }
    };

    const sparks: Spark[] = [];
    let px = -1e4, py = -1e4, lastIdle = 0, visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(w);
    const move = (e: PointerEvent) => {
      const r = w.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
    };
    const leave = () => { px = py = -1e4; };
    w.addEventListener("pointermove", move);
    w.addEventListener("pointerleave", leave);
    w.addEventListener("pointerdown", move);

    const off = onTick((t, dt) => {
      if (!visible || !sites.length) return;
      const W = w.clientWidth, H = w.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio);
      if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      // spawn near the pointer
      if (px > -1e3) {
        for (let n = 0; n < 3; n++) {
          const s = sites[(Math.random() * sites.length) | 0];
          const sx = s[0] * W, sy = s[1] * H;
          if (Math.hypot(sx - px, sy - py) < 160 && sparks.length < 40) sparks.push({ x: sx, y: sy, life: 1, size: 6 + Math.random() * 8 });
        }
      } else if (t - lastIdle > 2) {
        lastIdle = t;
        const s = sites[(Math.random() * sites.length) | 0];
        sparks.push({ x: s[0] * W, y: s[1] * H, life: 1, size: 8 + Math.random() * 6 });
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt * 1.6;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const a = Math.sin(s.life * Math.PI);
        const r = s.size * (0.4 + a * 0.6);
        ctx.fillStyle = `rgba(255,244,214,${a})`;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - r);
        ctx.quadraticCurveTo(s.x, s.y, s.x + r, s.y);
        ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + r);
        ctx.quadraticCurveTo(s.x, s.y, s.x - r, s.y);
        ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - r);
        ctx.fill();
      }
    });
    return () => {
      off();
      io.disconnect();
      w.removeEventListener("pointermove", move);
      w.removeEventListener("pointerleave", leave);
      w.removeEventListener("pointerdown", move);
    };
  }, [k, tier]);

  return (
    <div className="glints" ref={wrap}>
      {children}
      <canvas className="glints__canvas" ref={cvs} aria-hidden="true" />
    </div>
  );
}
