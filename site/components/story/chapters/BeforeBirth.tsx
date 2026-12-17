"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, isFinePointer, pinLen } from "@/lib/motion";
import { bubble as glBubble } from "@/lib/bubble";
import { Spring } from "@/lib/physics";
import { onTick } from "@/lib/scroll";
import { live } from "@/lib/store";

/** 07 · Before Birth — pregnancy education. A refracting bubble that always yields to the work (§3.2). */
export function BeforeBirth() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("pregnancy-education")!;
  const posts = p.groups[0].assets;

  useGSAP(
    () => {
      // the pinned, scrubbed choreography is desktop-only; ≤900px uses the stacked feed layout
      const mm = gsap.matchMedia();
      mm.add("(min-width: 901px)", () => {
      const el = root.current!;
      const bubble = el.querySelector<HTMLElement>(".bb__bubble")!;
      const cards = el.querySelectorAll<HTMLElement>(".bb__post");
      if (isCalm()) return;

      // bubble follows the pointer on a soft spring, within a limited radius
      const sx = new Spring(0), sy = new Spring(0);
      let yield_ = 0;
      const off = onTick((_t, dt) => {
        const tx = isFinePointer() ? live.pointer.nx * window.innerWidth * 0.18 : 0;
        const ty = isFinePointer() ? -live.pointer.ny * window.innerHeight * 0.12 : 0;
        const x = sx.step(tx + yield_, dt);
        const y = sy.step(ty, dt);
        bubble.style.translate = `${x}px ${y}px`;
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: pinLen(250),
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          onToggle: (self) => (glBubble.active = self.isActive ? 1 : 0),
        },
        defaults: { ease: "none" },
      });
      tl.fromTo(bubble, { scale: 0.05 }, { scale: 1, duration: 0.2, ease: "power2.out" }, 0);
      // each post passes behind the bubble, then comes forward to be read while the bubble moves aside
      cards.forEach((c, i) => {
        const at = 0.2 + i * 0.2;
        tl.fromTo(c, { xPercent: 140, rotateY: -35, z: -300, opacity: 0 }, { xPercent: 0, rotateY: 0, z: 0, opacity: 1, duration: 0.1 }, at)
          .call(() => { yield_ = window.innerWidth * 0.3; }, [], at + 0.1)
          .to(c, { xPercent: -140, rotateY: 35, z: -300, opacity: 0, duration: 0.1 }, at + 0.15);
      });
      tl.call(() => { yield_ = 0; }, [], 0.82)
        .to(bubble, { y: "-60vh", scale: 1.2, duration: 0.12, ease: "power2.in" }, 0.85)
        .to(bubble, { scale: 0, opacity: 0, duration: 0.03 }, 0.97);
      return () => {
        off();
        glBubble.active = 0;
      };
      });
    },
    { scope: root },
  );

  return (
    <Chapter id="birth" ref={root} labelledBy="birth-title" className="bb">
      <div className="bb__bubble" aria-hidden="true">
        <span className="bb__ring" />
        <span className="bb__ring" />
        <span className="bb__ring" />
      </div>
      <ul className="bb__posts">
        {posts.map((a) => (
          <li key={a.key} className="bb__post">
            <WorkLink slug={p.slug} label={`Open ${p.title}`}>
              <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 30vw, 80vw" gl />
            </WorkLink>
          </li>
        ))}
      </ul>
      <div className="bb__copy">
        <h2 id="birth-title" className="display-l">Before birth</h2>
        <p className="body-copy">{p.description}</p>
        <OpenSet slug={p.slug} />
      </div>
    </Chapter>
  );
}
