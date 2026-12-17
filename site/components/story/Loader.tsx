"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { gsap, isCalm, registerGsap } from "@/lib/motion";
import { useStory } from "@/lib/store";
import { feed } from "@/lib/feed";

// Feed-ratio skeleton cards (w/h): 4:5, 1:1, 9:16, 16:9 …
const CARDS = [0.8, 1, 0.5625, 1.777, 0.8, 1, 0.8, 0.5625, 1, 1.777, 0.8, 1];

/** Registers a loading task. The loader waits for all of them (§4). */
const tasks: Promise<unknown>[] = [];
export const addLoadTask = (p: Promise<unknown>) => tasks.push(p);

/**
 * 00 · Loading the feed. First paint is pure HTML/CSS (skeleton column + empty pill);
 * the pill fills with real progress, then the feed rushes, brakes, and hands over to the hero.
 */
export function Loader() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsap();
    const el = ref.current!;
    const fill = el.querySelector<HTMLElement>(".loader__fill")!;
    const text = el.querySelector<HTMLElement>(".loader__text")!;
    const column = el.querySelector<HTMLElement>(".loader__column")!;
    const calm = isCalm();
    const returning = sessionStorage.getItem("thumbstop-seen") === "1";
    const start = performance.now();
    const MIN = returning ? 0 : 1200;
    const CAP = 4000;
    let done = false;
    let shown = 0;

    // real progress: fonts + registered tasks (+ hero images)
    const heroImgs = Array.from(document.querySelectorAll<HTMLImageElement>("img[fetchpriority='high']"));
    const all: Promise<unknown>[] = [
      document.fonts?.ready ?? Promise.resolve(),
      ...heroImgs.map((img) => (img.complete ? Promise.resolve() : new Promise((r) => img.addEventListener("load", r, { once: true })))),
      ...tasks,
    ];
    let finished = 0;
    const setProgress = () => {
      const p = all.length ? finished / all.length : 1;
      useStory.getState().set({ progress: p });
      gsap.to(fill, { scaleX: Math.max(p, shown), duration: 0.4, ease: "power2.out" });
      shown = Math.max(p, shown);
    };
    all.forEach((p) => p.finally(() => { finished++; setProgress(); }));
    setProgress();

    const finish = () => {
      if (done) return;
      done = true;
      sessionStorage.setItem("thumbstop-seen", "1");
      gsap.killTweensOf(fill);
      const reveal = () => {
        useStory.getState().set({ ready: true, pill: "sticker" });
        // the GL feed takes over from the CSS skeletons: fade in with a last rush that brakes
        if (calm) feed.ready = 1;
        else {
          gsap.fromTo(feed, { ready: 0 }, { ready: 1, duration: 0.8, ease: "expo.out" });
          gsap.fromTo(feed, { rush: 0.7 }, { rush: 0, duration: 0.5, ease: "brake" });
        }
      };
      if (calm) {
        gsap.set(fill, { scaleX: 1 });
        gsap.set(el, { pointerEvents: "none" });
        gsap.to(el, { opacity: 0, duration: 0.3, onComplete: () => { el.hidden = true; } });
        reveal();
        return;
      }
      const speed = returning ? 0.4 : 1;
      const tl = gsap.timeline({ onComplete: () => { el.hidden = true; } });
      tl.to(fill, { scaleX: 1, duration: 0.25 * speed, ease: "power2.out" })
        .to(text, { opacity: 1, duration: 0.25 * speed }, 0)
        // the rush: feed accelerates and stretches
        .to(column, { yPercent: -60, scaleY: 1.6, filter: "blur(6px)", duration: 0.6 * speed, ease: "power3.in" }, 0.1 * speed)
        // BRAKE
        .to(column, { scaleY: 1, filter: "blur(0px)", duration: 0.12 * speed, ease: "brake" })
        .call(reveal)
        .set(el, { pointerEvents: "none" })
        .to(el, { opacity: 0, duration: 0.5 * speed, ease: "expo.out" });
      // any input fast-forwards
      const skip = () => tl.timeScale(4);
      window.addEventListener("wheel", skip, { once: true, passive: true });
      window.addEventListener("keydown", skip, { once: true });
      window.addEventListener("pointerdown", skip, { once: true });
    };

    Promise.all(all).then(() => {
      const wait = Math.max(0, MIN - (performance.now() - start));
      setTimeout(finish, wait);
    });
    const cap = setTimeout(finish, CAP);
    return () => clearTimeout(cap);
  }, []);

  return (
    <div ref={ref} className="loader" aria-hidden="true">
      <div className="loader__pill">
        <span className="loader__fill" />
        <span className="loader__text">{site.sticker}</span>
      </div>
      <div className="loader__viewport">
        <div className="loader__column">
          {[...CARDS, ...CARDS].map((r, i) => (
            <div key={i} className="skeleton" style={{ aspectRatio: r }} />
          ))}
        </div>
      </div>
    </div>
  );
}
