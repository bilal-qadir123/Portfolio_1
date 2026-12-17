"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, pinLen } from "@/lib/motion";
import { Loupe } from "@/components/ui/Loupe";

/** 05 · Quiet Luxury — REMAX Furnitures. The slowest, stillest chapter (§3.2). */
export function QuietLuxury() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("remax")!;
  const carousel2 = p.groups[1].assets;

  useGSAP(
    () => {
      // the pinned, scrubbed choreography is desktop-only; ≤900px uses the stacked feed layout
      const mm = gsap.matchMedia();
      mm.add("(min-width: 901px)", () => {
      const el = root.current!;
      if (isCalm()) return;
      const hero = el.querySelector<HTMLElement>(".ql__hero-frame")!;
      const band = el.querySelector<HTMLElement>(".ql__band")!;
      const slides = el.querySelectorAll<HTMLElement>(".ql__slide img");
      const pair = el.querySelectorAll<HTMLElement>(".ql__pair > *");
      const grid = el.querySelector<HTMLElement>(".ql__grid")!;
      const light = el.querySelector<HTMLElement>(".ql__light")!;
      const dots = el.querySelectorAll<HTMLElement>(".ql__dots span");
      const gridPic = grid.querySelector<HTMLElement>("picture")!;
      const flare = el.querySelector<HTMLElement>(".ql__flare")!;
      // where the static post sits in the grid mockup (Obsidian · Balance · Curated Interiors).
      // Layout boxes (offset*) ignore transforms, and .ql__pair / .ql__grid cover the same area.
      const tile = () => {
        const a = pair[1];
        // in the mockup the third tile starts at 68.75% of the width and is cropped on the right
        const sc = gridPic.offsetHeight / a.offsetHeight;
        const tx = gridPic.offsetLeft + gridPic.offsetWidth * 0.6875 + (a.offsetWidth * sc) / 2;
        const ty = gridPic.offsetTop + gridPic.offsetHeight / 2;
        return {
          x: tx - (a.offsetLeft + a.offsetWidth / 2),
          y: ty - (a.offsetTop + a.offsetHeight / 2),
          s: sc,
        };
      };

      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: pinLen(450), pin: true, scrub: 1.2, anticipatePin: 1, invalidateOnRefresh: true },
        defaults: { ease: "none" },
      });
      // A · the oval arch opens, then relaxes into the full, uncropped rectangle
      tl.fromTo(hero, { clipPath: "inset(50% 50% 50% 50% round 999px)" }, { clipPath: "inset(0% 22% 0% 22% round 999px)", duration: 0.08, ease: "sine.out" }, 0)
        .to(hero, { clipPath: "inset(0% 0% 0% 0% round 2px)", duration: 0.07, ease: "sine.inOut" }, 0.08)
        .fromTo(el.querySelectorAll(".ql__copy > *"), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.02 }, 0.12)
        // C · the slow carousel band
        .to(el.querySelector(".ql__intro"), { autoAlpha: 0, y: "-10vh", duration: 0.05 }, 0.32)
        .fromTo(band, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, 0.34)
        .fromTo(band.querySelector(".ql__track"), { x: "8vw" }, { x: () => -(band.querySelector<HTMLElement>(".ql__track")!.scrollWidth - window.innerWidth * 0.92), duration: 0.34, ease: "sine.inOut" }, 0.36)
        .fromTo(slides, { xPercent: -4 }, { xPercent: 4, duration: 0.34 }, 0.36)
        .to(band, { autoAlpha: 0, duration: 0.03 }, 0.7)
        // D · story + static settle
        .set(el.querySelector(".ql__pair"), { autoAlpha: 1 }, 0.705)
        .fromTo(pair, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.06, stagger: 0.02, ease: "sine.inOut" }, 0.71)
        // E · how it lived on the feed: the story steps back, the static post lands in its
        // tile of the profile grid (third column), then its neighbours load in beside it
        .to(pair[0], { opacity: 0, y: "6vh", duration: 0.04, ease: "sine.in" }, 0.84)
        .to(pair[1], { x: () => tile().x, y: () => tile().y, scale: () => tile().s, duration: 0.06, ease: "sine.inOut" }, 0.85)
        .set(grid, { autoAlpha: 1 }, 0.91)
        .fromTo(gridPic, { clipPath: "inset(0% 0% 0% 68.75%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.05, ease: "sine.inOut" }, 0.91)
        .set(el.querySelector(".ql__pair"), { autoAlpha: 0 }, 0.912)
        .fromTo(grid.querySelector(".openset"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.03 }, 0.95)
        // the sun travels across the whole chapter
        .fromTo(light, { xPercent: -60 }, { xPercent: 60, duration: 1 }, 0);
      // carousel position dots
      tl.eventCallback("onUpdate", () => {
        const pr = gsap.utils.clamp(0, 1, (tl.progress() - 0.36) / 0.34);
        const i = Math.round(pr * (dots.length - 1));
        dots.forEach((d, j) => d.toggleAttribute("data-on", j === i));
      });
      // exit: the sun over-exposes into the clean white of noon over the next 40vh (§3.2)
      gsap.fromTo(flare, { opacity: 0 }, {
        opacity: 1,
        ease: "power1.in",
        scrollTrigger: {
          trigger: el,
          start: () => tl.scrollTrigger!.end,
          end: () => tl.scrollTrigger!.end + window.innerHeight * 0.4,
          scrub: 1.2,
          invalidateOnRefresh: true,
        },
      });
      });
    },
    { scope: root },
  );

  return (
    <Chapter id="remax" ref={root} labelledBy="remax-title" className="ql">
      <div className="ql__light" aria-hidden="true" />
      <div className="leaf" aria-hidden="true" />
      <div className="ql__intro">
        <div className="ql__hero-frame">
          <WorkLink slug="remax" label="Open REMAX Furnitures">
            <Loupe k="remax/obsidian">
              <Picture k="remax/obsidian" alt={p.groups[0].assets[0].alt} sizes="(min-width: 1024px) 38vw, 86vw" gl />
            </Loupe>
          </WorkLink>
        </div>
        <div className="ql__copy">
          <h2 id="remax-title" className="display-l">{p.title}</h2>
          <p className="voice">Modern form. Timeless presence.</p>
          <p className="body-copy">{p.description}</p>
        </div>
      </div>

      <div className="ql__band">
        {/* a swipe row on phones and in calm mode: focusable so arrow keys can scroll it */}
        <div className="ql__track" role="region" aria-label="REMAX carousel: Balance series" tabIndex={0}>
          {carousel2.map((a) => (
            <figure className="ql__slide" key={a.key}>
              <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 34vw, 80vw" />
            </figure>
          ))}
        </div>
        <div className="ql__dots" aria-hidden="true">
          {carousel2.map((a) => <span key={a.key} />)}
        </div>
      </div>

      <div className="ql__pair">
        <Picture k="remax/chair-story" alt={p.groups[3].assets[0].alt} sizes="(min-width: 1024px) 22vw, 60vw" />
        <Picture k="remax/curated-interiors" alt={p.groups[2].assets[0].alt} sizes="(min-width: 1024px) 30vw, 80vw" />
      </div>

      <div className="ql__grid">
        <Picture k="remax/grid-mockup" alt={p.groups[4].assets[0].alt} sizes="90vw" />
        <OpenSet slug="remax" />
      </div>
      <div className="ql__flare" aria-hidden="true" />
    </Chapter>
  );
}
