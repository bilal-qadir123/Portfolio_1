"use client";

import { useRef } from "react";
import { Chapter } from "../Chapter";
import { gsap, useGSAP, isCalm, pinLen } from "@/lib/motion";
import { feed } from "@/lib/feed";

/** 04 · Breath — "Selected work": letters travel at their own speeds and lock at the centre (§3.2). */
export function Breath() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (isCalm()) return;
      const el = root.current!;
      const letters = el.querySelectorAll<HTMLElement>(".breath__l");
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: pinLen(100), pin: true, scrub: 0.6 },
        defaults: { ease: "none" },
      });
      // seeded offsets so it is the same every visit
      tl.fromTo(letters, { y: (i) => `${(((i * 97) % 120) - 60)}vh` }, { y: 0, duration: 0.5, ease: "brake" }, 0)
        .to(letters, { scaleY: 2.2, opacity: 0, y: "-30vh", stagger: 0.01, duration: 0.3, ease: "power3.in" }, 0.7)
        // feed rush #2: cocoa skeletons stream up and accelerate, then brake into REMAX
        .fromTo(feed, { breath: 0, rush: 0 }, { breath: 0.9, rush: 1, duration: 0.36, ease: "power3.in", immediateRender: false }, 0.66)
        // brake exactly as the last letter dissolves (appended at the timeline's end)
        .to(feed, { breath: 0, rush: 0, duration: 0.06, ease: "brake" });
    },
    { scope: root },
  );
  const text = "Selected work";
  return (
    <Chapter id="breath" ref={root} labelledBy="breath-title" className="breath">
      <h2 id="breath-title" className="breath__title display" aria-label={text}>
        {text.split("").map((c, i) => (
          <span key={i} className="breath__l" aria-hidden="true">
            {c === " " ? " " : c}
          </span>
        ))}
      </h2>
    </Chapter>
  );
}
