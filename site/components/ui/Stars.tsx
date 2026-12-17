"use client";

import { useEffect, useRef } from "react";
import { isCalm } from "@/lib/motion";
import { onTick } from "@/lib/scroll";

/** Twinkling starfield (canvas 2D; renders only while visible). 1500 on large screens, 600 on mobile. */
export function Stars() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const N = window.innerWidth < 768 ? 600 : 1500;
    const stars = Array.from({ length: N }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() ** 3 * 1.6 + 0.3,
      ph: Math.random() * Math.PI * 2,
      sp: 0.6 + Math.random() * 1.8,
    }));
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);
    const calm = isCalm();
    let drawn = false;
    const off = onTick((t) => {
      if (!visible || (calm && drawn)) return;
      const dpr = Math.min(2, window.devicePixelRatio);
      const W = c.clientWidth, H = c.clientHeight;
      if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        const a = calm ? 0.8 : 0.45 + 0.55 * Math.sin(t * s.sp + s.ph) ** 2;
        ctx.fillStyle = `rgba(255,246,218,${a.toFixed(2)})`;
        ctx.fillRect(s.x * W, s.y * H, s.r, s.r);
      }
      drawn = true;
    });
    return () => { off(); io.disconnect(); };
  }, []);
  return <canvas ref={ref} className="stars" aria-hidden="true" />;
}
