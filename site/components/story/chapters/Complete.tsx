"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm } from "@/lib/motion";

/** 06 · Complete — PCOS Complete™. The visitor completes the chapter (§3.2). */
export function Complete() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("pcos-complete")!;
  const ads = p.groups[0].assets;

  useGSAP(
    () => {
      const el = root.current!;
      const fill = el.querySelector<HTMLElement>(".cp__fill")!;
      const bar = el.querySelector<HTMLElement>(".cp__bar")!;
      const ads = el.querySelectorAll<HTMLElement>(".cp__ad");
      if (isCalm()) {
        gsap.set(fill, { scaleX: 1 });
        return;
      }
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "+=250%", pin: true, scrub: 0.6, anticipatePin: 1 },
        defaults: { ease: "none" },
      });
      tl.fromTo(fill, { scaleX: 0.92 }, { scaleX: 1, duration: 0.2 }, 0)
        .to(bar, { scaleX: 1.04, duration: 0.02, ease: "power2.out" }, 0.2)
        .to(bar, { scaleX: 1, opacity: 0, duration: 0.03 }, 0.22)
        // the bar splits into the three ads
        .fromTo(ads, { scaleY: 0.04, scaleX: 0.3, opacity: 0, y: "-18vh" }, { scaleY: 1, scaleX: 1, opacity: 1, y: 0, duration: 0.08, stagger: 0.02, ease: "back.out(1.4)" }, 0.22)
        .fromTo(el.querySelector(".cp__half"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 50% 0 0)", duration: 0.08 }, 0.32)
        .fromTo(el.querySelector(".cp__whole"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.1 }, 0.42)
        .fromTo(el.querySelector(".cp__ratio"), { xPercent: 30, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.15 }, 0.6)
        .to(ads, { rotateX: 25, z: -200, opacity: 0.35, duration: 0.2, stagger: 0.02 }, 0.75)
        .to(el.querySelector(".cp__zero"), { scale: 3, duration: 0.25, ease: "power2.in" }, 0.75);
    },
    { scope: root },
  );

  return (
    <Chapter id="pcos" ref={root} labelledBy="pcos-title" className="cp">
      <p className="cp__ratio display" aria-hidden="true">
        4<span className="cp__zero">0</span>:1
      </p>
      <div className="cp__head">
        <h2 id="pcos-title" className="sr-only">{p.title}</h2>
        <p className="voice cp__close" aria-hidden="true">You were this close.</p>
        <div className="cp__bar" aria-hidden="true">
          <span className="cp__fill" />
        </div>
      </div>
      <ul className="cp__ads">
        {ads.map((a) => (
          <li key={a.key} className="cp__ad">
            <WorkLink slug="pcos-complete" label={`Open ${p.title}`}>
              <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 26vw, 80vw" gl />
            </WorkLink>
          </li>
        ))}
      </ul>
      <div className="cp__foot">
        <p className="cp__kinetic display" aria-label="Aadhi nahi. Poori koshish.">
          <span className="cp__half" aria-hidden="true">Aadhi nahi.</span>{" "}
          <span className="cp__whole" aria-hidden="true">Poori koshish.</span>
        </p>
        <p className="body-copy">{p.description}</p>
        <OpenSet slug="pcos-complete" />
      </div>
    </Chapter>
  );
}
