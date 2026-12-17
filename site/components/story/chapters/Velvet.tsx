"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, pinLen } from "@/lib/motion";
import { velvet as glVelvet } from "@/lib/velvet";
import { Glints } from "@/components/ui/Glints";

const ORDER = ["jewellery/zevar-mahal-box", "jewellery/zevar-mahal-silk", "jewellery/zevar-mahal-green", "jewellery/giva"];

/** 09 · Velvet — jewellery. Box lid opens; gold glints under the cursor (§3.2). */
export function Velvet() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("jewellery")!;
  const alts = Object.fromEntries(p.groups.flatMap((g) => g.assets).map((a) => [a.key, a.alt]));

  useGSAP(
    () => {
      // the pinned, scrubbed choreography is desktop-only; ≤900px uses the stacked feed layout
      const mm = gsap.matchMedia();
      mm.add("(min-width: 901px)", () => {
      const el = root.current!;
      const items = el.querySelectorAll<HTMLElement>(".vv__item");
      if (isCalm()) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: pinLen(300),
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          onToggle: (self) => (glVelvet.active = self.isActive ? 1 : 0),
        },
        defaults: { ease: "none" },
      });
      tl.fromTo(el.querySelector(".vv__folds"), { opacity: 0, scale: 1.2 }, { opacity: 1, scale: 1, duration: 0.15 }, 0);
      // the jewellery-box lid: hinged on the top edge
      tl.fromTo(items[0], { rotateX: -100, transformOrigin: "50% 0%", opacity: 0 }, { rotateX: 0, opacity: 1, duration: 0.15, ease: "sine.inOut" }, 0.12);
      tl.to(items[0], { opacity: 0, y: "-6vh", duration: 0.06 }, 0.36);
      [1, 2, 3].forEach((i, n) => {
        const at = 0.4 + n * 0.2;
        tl.fromTo(items[i], { opacity: 0, scale: 0.94, y: "6vh" }, { opacity: 1, scale: 1, y: 0, duration: 0.08, ease: "sine.out" }, at);
        if (i < 3) tl.to(items[i], { opacity: 0, y: "-6vh", duration: 0.06 }, at + 0.15);
      });
      tl.to(el.querySelector(".vv__light"), { backgroundColor: "rgba(232,183,160,.25)", duration: 0.15 }, 0.82);
      // the GL cloth: folds rise, warm toward blush for Giva, then settle before the sideways rush
      tl.fromTo(glVelvet, { amount: 0 }, { amount: 1, duration: 0.15, ease: "sine.out" }, 0)
        .fromTo(glVelvet, { warm: 0 }, { warm: 1, duration: 0.15 }, 0.82)
        .to(glVelvet, { amount: 0, duration: 0.05, ease: "sine.in" }, 0.95);
      return () => {
        glVelvet.active = 0;
      };
      });
    },
    { scope: root },
  );

  return (
    <Chapter id="velvet" ref={root} labelledBy="velvet-title" className="vv">
      <div className="vv__folds" aria-hidden="true" />
      <div className="vv__light" aria-hidden="true" />
      <ul className="vv__items">
        {ORDER.map((k) => (
          <li key={k} className="vv__item">
            <WorkLink slug="jewellery" label={`Open ${p.title}`}>
              <Glints k={k}>
                <Picture k={k} alt={alts[k]} sizes="(min-width: 1024px) 30vw, 80vw" gl />
              </Glints>
            </WorkLink>
          </li>
        ))}
      </ul>
      <div className="vv__copy">
        <h2 id="velvet-title" className="display-l">{p.title}</h2>
        <p className="body-copy">{p.description}</p>
        <OpenSet slug="jewellery" />
      </div>
    </Chapter>
  );
}
