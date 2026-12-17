"use client";

import { useRef } from "react";
import { site } from "@/content/site";
import { Chapter } from "../Chapter";
import { gsap, useGSAP, isCalm, Flip, pinLen } from "@/lib/motion";
import { useStory } from "@/lib/store";
import { feed } from "@/lib/feed";

/** 01 · Made you stop. (§3.2) */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const ready = useStory((s) => s.ready);

  // ---- scroll-out: pinned 150vh. Created on mount (not after the loader) so its pin
  // spacing is registered before every later chapter's ScrollTrigger. ----
  useGSAP(
    () => {
      const el = root.current!;
      const lines = el.querySelectorAll<HTMLElement>(".hero__line");
      const sticker = el.querySelector<HTMLElement>(".hero__sticker")!;
      const sub = el.querySelector<HTMLElement>(".hero__sub")!;
      const calm = isCalm();
      const st = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: pinLen(150),
          pin: true,
          scrub: calm ? true : 0.6,
          anticipatePin: 1,
          // pill hand-off: sticker → nav once the sticker has travelled (~25vh of 150vh).
          // Driven by the pin's own progress: a second trigger on a pinned element is offset by its spacer.
          onUpdate: (self) => {
            const s = useStory.getState();
            if (!s.ready || (s.pill !== "sticker" && s.pill !== "nav")) return;
            const want = self.progress > 0.16 ? "nav" : "sticker";
            if (s.pill !== want) s.set({ pill: want });
          },
        },
      });
      st.to(lines[0], { yPercent: -120, opacity: 0, ease: "none" }, 0)
        .to(lines[1], { scale: 0.4, yPercent: 60, opacity: 0, ease: "none", transformOrigin: "50% 100%" }, 0)
        .to(sub, { opacity: 0, ease: "none", duration: 0.3 }, 0)
        .to(sticker, { opacity: 0, scale: 0.6, y: "30vh", rotate: 0, ease: "none", duration: 0.5 }, 0.15)
        // the background feed field thins out as the hero leaves
        .fromTo(feed, { hero: 0.35 }, { hero: 0, ease: "none", duration: 0.9 }, 0.1);

    },
    { scope: root },
  );

  // ---- entrance: plays once the loader brakes ----
  useGSAP(
    () => {
      if (!ready) return;
      const el = root.current!;
      const sticker = el.querySelector<HTMLElement>(".hero__sticker")!;
      const sub = el.querySelector<HTMLElement>(".hero__sub")!;
      const chars = el.querySelectorAll<HTMLElement>(".hero__char");
      useStory.getState().set({ pill: window.scrollY > window.innerHeight * 0.25 ? "nav" : "sticker" });
      if (isCalm() || window.scrollY > 10) return;
      const inner = gsap.timeline({ delay: 0.05 });
      inner
        .fromTo(
          chars,
          { yPercent: -110, rotate: () => gsap.utils.random(-6, 6), opacity: 0 },
          { yPercent: 0, rotate: 0, opacity: 1, duration: 0.8, ease: "settle", stagger: 0.03 },
        )
        .fromTo(
          sticker,
          { scale: 1.6, rotate: -14, opacity: 0, y: -40 },
          { scale: 1, rotate: -4, opacity: 1, y: 0, duration: 0.5, ease: "back.out(2.2)", immediateRender: false },
          0.65,
        )
        // the slap shockwave: neighbouring glyphs get a small impulse
        .to(chars, { y: () => gsap.utils.random(-6, 6), duration: 0.08, yoyo: true, repeat: 1, ease: "power2.out" }, 1.1)
        .fromTo(sub, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "expo.out", immediateRender: false }, 1.0);
      void Flip; // Flip-based pill morph arrives with the GL layer
    },
    { scope: root, dependencies: [ready] },
  );

  // characters grouped by word, so on phones "Made you" can break into two lines (§11)
  const words = (text: string) =>
    text.split(" ").map((word, w, all) => (
      <span key={w} className="hero__word">
        {word.split("").map((ch, i) => (
          <span key={i} className="hero__char" aria-hidden="true">
            {ch}
          </span>
        ))}
        {w < all.length - 1 ? <span className="hero__char" aria-hidden="true">{" "}</span> : null}
      </span>
    ));

  return (
    <Chapter id="hero" ref={root} labelledBy="hero-title" className="hero">
      <div className="hero__stage">
        <h1 id="hero-title" className="hero__title display">
          <span className="sr-only">
            {site.thesis} {site.sticker} — {site.roles.join(", ")}.
          </span>
          <span className="hero__line hero__line--a">{words("Made you")}</span>
          <span className="hero__line hero__line--b">{words("stop.")}</span>
          <span className="hero__sticker pill" aria-hidden="true">
            BY PRACHI GUPTA
          </span>
        </h1>
        <p className="hero__sub" aria-hidden="true">
          {site.roles.join(" · ")}
        </p>
      </div>
    </Chapter>
  );
}
