"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, ScrollTrigger, pinLen } from "@/lib/motion";

/** 11 · Clickbait — thumbnails slam in (time-based for punch). Flashes stay < 3/s, low contrast (§3.2). */
export function Clickbait() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("thumbnails")!;
  const thumbs = p.groups[0].assets;

  useGSAP(
    () => {
      const el = root.current!;
      const cards = el.querySelectorAll<HTMLElement>(".cb__thumb");
      const play = el.querySelector<HTMLElement>(".cb__play")!;
      if (isCalm()) return;
      gsap.set(cards, { opacity: 0 });
      const slam = gsap.timeline({ paused: true });
      slam
        .fromTo(play, { scale: 0.2, opacity: 1 }, { scale: 14, opacity: 0, duration: 0.6, ease: "power3.in" })
        .fromTo(el.querySelector(".cb__static"), { opacity: 0 }, { opacity: 0.18, duration: 0.05, yoyo: true, repeat: 1 }, 0.55)
        .fromTo(
          cards,
          { scale: 1.35, rotate: () => gsap.utils.random(-3, 3), opacity: 0 },
          { scale: 1, rotate: 0, opacity: 1, duration: 0.5, ease: "back.out(1.8)", stagger: 0.12 },
          0.65,
        );
      ScrollTrigger.create({
        trigger: el,
        start: "top 55%",
        end: "bottom top",
        onEnter: () => slam.timeScale(1).play(),
        onLeaveBack: () => slam.timeScale(2).reverse(),
      });
      ScrollTrigger.create({ trigger: el, start: "top top", end: pinLen(50), pin: true });

      // exit: a CRT channel switch. Ultramarine slices tear in sideways and lock into place
      // (one 0.3s burst, low contrast, well under 3 flashes a second — WCAG 2.3.1)
      const slices = el.querySelectorAll<HTMLElement>(".cb__slice");
      const glitch = gsap.timeline({ paused: true });
      glitch
        .set(slices, { opacity: 1 })
        .fromTo(
          slices,
          { xPercent: () => gsap.utils.random(-60, 60), scaleY: () => gsap.utils.random(0.3, 1) },
          { xPercent: () => gsap.utils.random(-12, 12), scaleY: 1, duration: 0.12, ease: "steps(3)", stagger: { each: 0.012, from: "random" } },
        )
        .to(slices, { xPercent: 0, duration: 0.1, ease: "steps(2)" });
      ScrollTrigger.create({
        trigger: el,
        start: "bottom 75%",
        end: "bottom top",
        onEnter: () => glitch.invalidate().restart(),
        onLeaveBack: () => glitch.timeScale(2).reverse(),
      });
    },
    { scope: root },
  );

  return (
    <Chapter id="clickbait" ref={root} labelledBy="cb-title" className="cb">
      <span className="cb__play" aria-hidden="true">▶</span>
      <div className="cb__static" aria-hidden="true" />
      <div className="cb__glitch" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="cb__slice" />)}
      </div>
      <div className="cb__head">
        <h2 id="cb-title" className="display-l">{p.title}</h2>
        <OpenSet slug="thumbnails" />
      </div>
      <ul className="cb__grid">
        {thumbs.map((a) => (
          <li key={a.key} className="cb__thumb">
            <WorkLink slug="thumbnails" label={`Open ${p.title}`}>
              <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 40vw, 90vw" gl />
            </WorkLink>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}
