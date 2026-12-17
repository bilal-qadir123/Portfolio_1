"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, ScrollTrigger } from "@/lib/motion";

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
      ScrollTrigger.create({ trigger: el, start: "top top", end: "+=50%", pin: true });
    },
    { scope: root },
  );

  return (
    <Chapter id="clickbait" ref={root} labelledBy="cb-title" className="cb">
      <span className="cb__play" aria-hidden="true">▶</span>
      <div className="cb__static" aria-hidden="true" />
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
