"use client";

import { useRef } from "react";
import { site } from "@/content/site";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { gsap, useGSAP, isCalm, pinLen } from "@/lib/motion";
import { feed } from "@/lib/feed";

// Works shown on the "500+ designs" stack (DOM version; the GL stack replaces it on capable devices)
const STACK = [
  "remax/obsidian", "beauty/bakina", "pcos/aadhi-nahi", "alter-ego/alter-ego", "jewellery/zevar-mahal-green",
  "fashion/morrow-denim", "beauty/dot-key-trio", "trimacare/hear-before-birth", "beauty/base", "remax/balance",
  "alter-ego/hanbon-niche", "beauty/sleep-deep",
];

/** 02 · Hello (§3.2) */
export function Hello() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const calm = isCalm();
      const portrait = el.querySelector(".hello__portrait");
      const pin = el.querySelector(".hello__pin");
      const greet = el.querySelectorAll<HTMLElement>(".hello__greet span");
      const bio = el.querySelector(".hello__bio");
      const cards = el.querySelectorAll<HTMLElement>(".stack__card");
      const counters = el.querySelectorAll<HTMLElement>("[data-count]");

      if (calm) {
        gsap.set(greet, { fontVariationSettings: "'wdth' 100, 'opsz' 96", fontWeight: 800 });
        counters.forEach((c) => (c.textContent = c.dataset.count!));
        return;
      }

      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: pinLen(220), pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true },
        defaults: { ease: "none" },
      });
      // portrait: peel and place
      tl.fromTo(portrait, { y: "40vh", rotate: 12, scale: 1.1, boxShadow: "0 40px 80px -20px rgba(72,40,22,.45)" },
        { y: 0, rotate: -3, scale: 1, boxShadow: "0 12px 32px -8px rgba(72,40,22,.25)", duration: 0.15 }, 0);
      tl.fromTo(pin, { scale: 0 }, { scale: 1, duration: 0.03, ease: "back.out(3)" }, 0.17);
      // greeting gains weight like spreading ink
      greet.forEach((g, i) =>
        tl.fromTo(g, { fontWeight: 200, fontVariationSettings: "'wdth' 75, 'opsz' 96" },
          { fontWeight: 800, fontVariationSettings: "'wdth' 100, 'opsz' 96", duration: 0.2 }, 0.1 + i * 0.05));
      tl.fromTo(bio, { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.3);
      // 500+ stack builds, counter rolls in lockstep
      // with WebGL the feed's own cards fly in (FeedField convergence) and the DOM cards settle
      // under them; without it, the DOM cards drop in from above
      // only when the copy and the stack sit side by side (>900px); stacked, the flight would cross the bio
      const side = window.matchMedia("(min-width: 901px)").matches;
      const gl = () => side && document.documentElement.dataset.gl === "on";
      if (side) tl.fromTo(feed, { converge: 0 }, { converge: 1, duration: 0.42 }, 0.36);
      tl.fromTo(cards,
        // stacked (≤900px) the stack sits below the bio, so its cards rise from below instead of falling through the text
        { y: () => (gl() ? "0vh" : side ? "-80vh" : "35vh"), x: () => (gl() ? 0 : gsap.utils.random(side ? -200 : -40, side ? 200 : 40)), rotate: () => (gl() ? 0 : gsap.utils.random(side ? -40 : -10, side ? 40 : 10)), scale: () => (gl() ? 1.04 : 1), opacity: 0 },
        { y: 0, x: 0, rotate: (i) => ((i * 37) % 9) - 4, scale: 1, opacity: 1, duration: 0.25, stagger: 0.015 }, 0.4);
      const big = counters[0];
      const obj = { v: 0 };
      tl.to(obj, { v: Number(big.dataset.count), duration: 0.45, onUpdate: () => (big.textContent = String(Math.round(obj.v))) }, 0.4);
      counters.forEach((c, i) => {
        if (i === 0) return;
        const o = { v: 0 };
        tl.to(o, { v: Number(c.dataset.count), duration: 0.1, onUpdate: () => (c.textContent = String(Math.round(o.v))) }, 0.85);
      });

      // stack: fan on hover
      const stack = el.querySelector<HTMLElement>(".stack")!;
      const fan = () => gsap.to(cards, { rotate: (i) => (i - cards.length / 2) * 7, x: (i) => (i - cards.length / 2) * 18, y: (i) => Math.abs(i - cards.length / 2) * 6, duration: 0.6, ease: "expo.out", overwrite: "auto" });
      const collapse = () => gsap.to(cards, { rotate: (i) => ((i * 37) % 9) - 4, x: 0, y: 0, duration: 0.5, ease: "expo.out", overwrite: "auto" });
      stack.addEventListener("pointerenter", fan);
      stack.addEventListener("pointerleave", collapse);
      return () => {
        stack.removeEventListener("pointerenter", fan);
        stack.removeEventListener("pointerleave", collapse);
      };
    },
    { scope: root },
  );

  const [s1, s2, s3] = site.hello.stats;
  return (
    <Chapter id="hello" ref={root} labelledBy="hello-title" className="hello">
      <div className="hello__grid">
        <figure className="hello__portrait">
          <span className="hello__pin" aria-hidden="true" />
          <Picture k="about/portrait" alt="Portrait of Prachi Gupta resting her chin on her hand, wearing glasses and a black top." sizes="(min-width: 1024px) 30vw, 70vw" />
        </figure>

        <div className="hello__text">
          <h2 id="hello-title" className="hello__greet display">
            {site.hello.greeting.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </h2>
          <div className="hello__bio body-copy">
            {site.hello.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p className="hello__soft">{site.hello.softSkills}</p>
          </div>
          <dl className="hello__stats">
            {[s1, s2, s3].map((s) => (
              <div key={s.label} className="hello__stat">
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="hello__num">
                    <span data-count={s.value}>{s.value}</span>
                    {s.suffix}
                  </span>
                  <span className="hello__label" aria-hidden="true">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="stack" aria-hidden="true">
          {STACK.map((k) => (
            <div key={k} className="stack__card">
              <Picture k={k} alt="" sizes="220px" />
            </div>
          ))}
        </div>
      </div>
    </Chapter>
  );
}
