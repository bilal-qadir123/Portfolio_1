"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, pinLen } from "@/lib/motion";
import { liquid, LIQUID_COLORS } from "@/lib/liquid";

// order, liquid colour, backdrop word (BASE carries its own type, so no word)
const SEQ = [
  { key: "beauty/sleep-deep", color: "#582F16", word: "SLEEP DEEP" },
  { key: "beauty/bakina", color: "#C8754E", word: "BAKINA" },
  { key: "beauty/base", color: "#C58A55", word: "" },
  { key: "beauty/dot-key-bundle", color: "#C9D8B6", word: "BUNDLE" },
  { key: "beauty/dot-key-trio", color: "#F4C9CF", word: "TRIO" },
];

/** 08 · The Pour — beauty & skincare. Liquid curtains in each poster's own colour (§3.2). */
export function Pour() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("beauty")!;
  const alts = Object.fromEntries(p.groups[0].assets.map((a) => [a.key, a.alt]));

  useGSAP(
    () => {
      // the pinned, scrubbed choreography is desktop-only; ≤900px uses the stacked feed layout
      const mm = gsap.matchMedia();
      mm.add("(min-width: 901px)", () => {
      const el = root.current!;
      const items = el.querySelectorAll<HTMLElement>(".pour__item");
      const curtain = el.querySelector<HTMLElement>(".pour__curtain")!;
      const words = el.querySelectorAll<HTMLElement>(".pour__word");
      if (isCalm()) {
        gsap.set(items, { opacity: 1, position: "relative" });
        return;
      }
      // one shared control object drives both the GL liquid and the DOM curtain fallback
      const applyDom = () => {
        const y = liquid.rise > 0 ? -110 + Math.min(1, liquid.rise) * 110 : liquid.y;
        curtain.style.transform = `translateY(${y}%)`;
        curtain.style.color = curtain.style.backgroundColor = LIQUID_COLORS[Math.round(liquid.ci)];
      };
      gsap.set(liquid, { y: -110, rise: 0, stream: 0, ci: 0 });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: pinLen(450),
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          onToggle: (self) => (liquid.active = self.isActive ? 1 : 0),
        },
        defaults: { ease: "none" },
        onUpdate: applyDom,
      });
      // the first pour: a cocoa stream fills the screen from the bottom up
      tl.fromTo(liquid, { stream: 0 }, { stream: 1, duration: 0.02, ease: "power2.out" }, 0)
        .fromTo(liquid, { rise: 0 }, { rise: 1.12, duration: 0.1, ease: "power1.in" }, 0)
        // hand-off: the full pool becomes a full curtain (both cover the screen — invisible swap)
        .set(liquid, { rise: 0, stream: 0, y: 0 }, 0.1);
      const step = 0.84 / SEQ.length;
      SEQ.forEach((s, i) => {
        const at = 0.1 + i * step;
        // reveal: the liquid drains downward off the poster
        tl.set(items, { opacity: (j) => (j === i ? 1 : 0) }, at)
          // the copy sits opposite the poster
          .set(el, { attr: { "data-side": i % 2 ? "r" : "l" } }, at)
          .set(words, { opacity: (j) => (j === i ? 1 : 0) }, at)
          .to(liquid, { y: 110, duration: step * 0.35, ease: "power1.in" }, at)
          .fromTo(items[i], { y: "6vh", scale: 0.97 }, { y: 0, scale: 1, duration: step * 0.35 }, at)
          .fromTo(words[i], { yPercent: 20 }, { yPercent: -20, duration: step }, at);
        // the next curtain falls in the next poster's own colour
        if (i < SEQ.length - 1) {
          tl.set(liquid, { y: -110, ci: i + 1 }, at + step * 0.6).to(liquid, { y: 0, duration: step * 0.4, ease: "power2.in" }, at + step * 0.6);
        }
      });
      // exit: the liquid cools and darkens into velvet
      tl.set(liquid, { y: -110, ci: LIQUID_COLORS.length - 1 }, 0.94).to(liquid, { y: 0, duration: 0.06, ease: "power2.in" }, 0.94);
      return () => {
        liquid.active = 0;
      };
      });
    },
    { scope: root },
  );

  return (
    <Chapter id="pour" ref={root} labelledBy="pour-title" className="pour">
      <div className="pour__words" aria-hidden="true">
        {SEQ.map((s) => (
          <span key={s.key} className="pour__word shout">{s.word}</span>
        ))}
      </div>
      <ul className="pour__items">
        {SEQ.map((s, i) => (
          <li key={s.key} className={`pour__item pour__item--${i % 2 ? "r" : "l"}`}>
            <WorkLink slug="beauty" label={`Open ${p.title}`}>
              <Picture k={s.key} alt={alts[s.key]} sizes="(min-width: 1024px) 40vw, 86vw" gl />
            </WorkLink>
          </li>
        ))}
      </ul>
      <div className="pour__curtain" aria-hidden="true">
        <svg className="pour__drips" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0,0 H1200 V40 C1150,40 1140,110 1110,110 C1080,110 1080,50 1040,48 C990,46 990,90 950,90 C910,90 905,44 860,42 C800,40 810,120 770,120 C730,120 740,46 690,44 C640,42 650,80 610,80 C570,80 575,42 520,40 C470,38 480,100 440,100 C400,100 405,46 360,44 C310,42 320,70 280,70 C240,70 245,40 200,40 C150,40 160,115 120,115 C80,115 85,44 40,42 C20,41 10,40 0,40 Z" fill="currentColor" />
        </svg>
      </div>
      <div className="pour__copy">
        <h2 id="pour-title" className="display-l">{p.title}</h2>
        <p className="body-copy">{p.description}</p>
        <OpenSet slug="beauty" />
      </div>
    </Chapter>
  );
}
