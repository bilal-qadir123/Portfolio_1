"use client";

// The one persistent WebGL canvas (blueprint §6.1). Fixed behind the DOM; never owns layout,
// text or accessibility. Rendering is driven from the single gsap ticker (frameloop "never")
// and skipped entirely whenever nothing GL is visible.

import "./colour";
import { useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { onTick } from "@/lib/scroll";
import { feedOpacity } from "@/lib/feed";
import { useStory } from "@/lib/store";
import { DPR_CAP } from "@/lib/gpu";
import { FeedField } from "./FeedField";
import { Liquid } from "./Liquid";
import { liquid } from "@/lib/liquid";
import { book } from "@/lib/book";
import { Book } from "./Book";
import { Bubble } from "./Bubble";
import { bubble } from "@/lib/bubble";
import { velvet } from "@/lib/velvet";
import { Velvet } from "./Velvet";
import { Print } from "./Print";
import { print, printVisible } from "@/lib/print";

function Driver({ tier }: { tier: number }) {
  const advance = useThree((s) => s.advance);
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const canvas = gl.domElement;
  const visible = useRef(false);
  const inFront = useRef(false);

  useEffect(() => {
    let dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP[tier] ?? 1);
    let slow = 0;
    let frames = 0;
    let acc = 0;
    return onTick((t, dt) => {
      const cls = document.documentElement.classList;
      const front =
        liquid.active > 0 || (book.active > 0 && cls.contains("gl-book")) || (bubble.active > 0 && cls.contains("gl-bubble")) || printVisible();
      const show = front || feedOpacity() > 0.002 || (velvet.active > 0 && velvet.amount > 0.002);
      if (front !== inFront.current) {
        // the liquid has to cover the posters, so the canvas steps in front of the content
        // (still below the nav pill and cursor, and never catching pointer events)
        (canvas.closest<HTMLElement>(".gl") ?? canvas).style.zIndex = front ? "50" : "-1";
        inFront.current = front;
      }
      if (show !== visible.current) {
        canvas.style.visibility = show ? "visible" : "hidden";
        if (!show) gl.clear(); // leave no ghost frame behind
        visible.current = show;
      }
      if (!show) return;
      advance(t * 1000);

      // runtime FPS monitor: step DPR down when the average stays under 45 fps for 2 s
      frames++;
      acc += dt;
      if (acc >= 0.5) {
        const fps = frames / acc;
        slow = fps < 45 ? slow + acc : 0;
        frames = 0;
        acc = 0;
        if (slow >= 2 && dpr > 1) {
          dpr = Math.max(1, dpr - 0.25);
          setDpr(dpr);
          slow = 0;
        }
      }
    });
  }, [advance, canvas, gl, setDpr, tier]);

  // context loss → instant DOM fallback (§13.5)
  useEffect(() => {
    const lost = (e: Event) => {
      e.preventDefault();
      useStory.getState().set({ gpuTier: 0 });
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas]);

  return null;
}

if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  // dev-only handle for inspecting GL layers from the console / test scripts
  (window as unknown as Record<string, unknown>).__gl = { liquid, book, bubble, velvet, print };
}

export default function Scene({ tier }: { tier: number }) {
  return (
    <Canvas
      className="gl"
      orthographic
      frameloop="never"
      linear
      flat
      legacy
      dpr={[1, DPR_CAP[tier] ?? 1]}
      camera={{ position: [0, 0, 100], near: 0.1, far: 1000, zoom: 1 }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance", stencil: false, depth: true }}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100lvh", zIndex: -1, pointerEvents: "none", visibility: "hidden" }}
      aria-hidden="true"
    >
      <Driver tier={tier} />
      <Velvet />
      <FeedField tier={tier} />
      {/* tier 1 pours with the DOM curtain instead of the liquid shader (§6.5) */}
      {tier >= 2 ? <Liquid /> : null}
      <Book tier={tier} />
      <Bubble tier={tier} />
      <Print />
    </Canvas>
  );
}
