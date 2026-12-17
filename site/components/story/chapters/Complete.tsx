"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, pinLen } from "@/lib/motion";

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
      const chips = el.querySelectorAll<HTMLElement>(".cp__chip");
      const pics = el.querySelectorAll<HTMLElement>(".cp__ad .worklink");
      if (isCalm()) {
        gsap.set(fill, { scaleX: 1 });
        return;
      }
      // each piece starts as one third of the bar. Layout boxes (offset*) ignore transforms;
      // the bar and the ads share the section as their offset parent.
      const from = (i: number) => {
        const ad = ads[i];
        const w = bar.offsetWidth / 3;
        return {
          x: bar.offsetLeft + w * (i + 0.5) - (ad.offsetLeft + ad.offsetWidth / 2),
          y: bar.offsetTop + bar.offsetHeight / 2 - (ad.offsetTop + ad.offsetHeight / 2),
          sx: w / ad.offsetWidth,
          sy: bar.offsetHeight / ad.offsetHeight,
        };
      };
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: pinLen(250), pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true },
        defaults: { ease: "none" },
      });
      tl.fromTo(fill, { scaleX: 0.92 }, { scaleX: 1, duration: 0.2 }, 0)
        .to(bar, { scaleX: 1.04, duration: 0.02, ease: "power2.out" }, 0.2)
        .to(bar, { scaleX: 1, opacity: 0, duration: 0.03 }, 0.22)
        // the bar splits into three pink pieces that fly into the three ads, then load into the work
        .set(chips, { opacity: 1 }, 0.22)
        .fromTo(
          chips,
          {
            x: (i: number) => from(i).x,
            y: (i: number) => from(i).y,
            scaleX: (i: number) => from(i).sx,
            scaleY: (i: number) => from(i).sy,
            borderRadius: "999px",
          },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: "6px", duration: 0.08, stagger: 0.015, ease: "back.out(1.2)" },
          0.22,
        )
        .fromTo(pics, { opacity: 0 }, { opacity: 1, duration: 0.04, stagger: 0.015 }, 0.3)
        .to(chips, { opacity: 0, duration: 0.03, stagger: 0.015 }, 0.32)
        .fromTo(el.querySelector(".cp__half"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 50% 0 0)", duration: 0.06 }, 0.3)
        .fromTo(el.querySelector(".cp__whole"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.08 }, 0.36)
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
            <span className="cp__chip" aria-hidden="true" />
          </li>
        ))}
      </ul>
      <div className="cp__foot">
        <p className="cp__kinetic display">
          <span className="cp__half">Aadhi nahi.</span>{" "}
          <span className="cp__whole">Poori koshish.</span>
        </p>
        <p className="body-copy">{p.description}</p>
        <OpenSet slug="pcos-complete" />
      </div>
    </Chapter>
  );
}
