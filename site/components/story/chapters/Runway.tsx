"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet, WorkLink } from "../OpenSet";
import { gsap, useGSAP, isCalm, isFinePointer, pinLen } from "@/lib/motion";
import { onTick } from "@/lib/scroll";
import { live } from "@/lib/store";

const POSTERS = [
  { key: "fashion/morrow-denim", word: "Denim, reworked", speed: 0.6, cls: "rw__word--didone" },
  { key: "fashion/kickshift", word: "Move different.", speed: 1.3, cls: "rw__word--orange" },
  { key: "fashion/vera-mode", word: "Mid-season sale", speed: 0.9, cls: "rw__word--red" },
];

/** 10 · Runway — fashion. Horizontal track, velocity skew, words moving at their own speeds (§3.2). */
export function Runway() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("fashion")!;
  const alts = Object.fromEntries(p.groups.flatMap((g) => g.assets).map((a) => [a.key, a.alt]));

  useGSAP(
    () => {
      // the pinned, scrubbed choreography is desktop-only; ≤900px uses the stacked feed layout
      const mm = gsap.matchMedia();
      mm.add("(min-width: 901px)", () => {
      const el = root.current!;
      const track = el.querySelector<HTMLElement>(".rw__track")!;
      const posters = el.querySelectorAll<HTMLElement>(".rw__poster");
      const words = el.querySelectorAll<HTMLElement>(".rw__word");
      const wide = window.matchMedia("(min-width: 768px)").matches;
      if (isCalm() || !wide) return;

      const dist = () => track.scrollWidth - window.innerWidth;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: pinLen(400), pin: true, scrub: 0.4, anticipatePin: 1, invalidateOnRefresh: true },
        defaults: { ease: "none" },
      });
      tl.to(track, { x: () => -dist(), duration: 0.84 }, 0);
      words.forEach((w, i) => tl.fromTo(w, { x: "40vw" }, { x: () => `${-POSTERS[i].speed * 60}vw`, duration: 0.84 }, 0));
      tl.fromTo(el.querySelector(".rw__streaks"), { backgroundPositionX: "0vw" }, { backgroundPositionX: "-160vw", duration: 1 }, 0);

      // exit: Véra Mode's red "Shop now" button turns into a ▶ and grows until it fills the screen
      const btn = el.querySelector<HTMLElement>(".rw__btn")!;
      const cover = () => {
        // scale at which the button's box covers every corner of the viewport from where it sits
        // at the end of the track (layout box + the track's final offset)
        const w = btn.offsetWidth;
        const h = btn.offsetHeight;
        const end = el.querySelector<HTMLElement>(".rw__end")!;
        const cx = end.offsetLeft + end.offsetWidth / 2 - dist();
        const cy = window.innerHeight / 2;
        const dx = Math.max(cx, window.innerWidth - cx);
        const dy = Math.max(cy, window.innerHeight - cy);
        return 1.15 * Math.max((2 * dx) / w, (2 * dy) / h);
      };
      tl.fromTo(btn, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.06, ease: "back.out(2)" }, 0.74)
        .to(btn.querySelector(".rw__btn-label"), { opacity: 0, y: -10, duration: 0.03 }, 0.86)
        .fromTo(btn.querySelector(".rw__btn-play"), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.04, ease: "back.out(2.2)" }, 0.87)
        .to(btn, { borderRadius: "28px", duration: 0.03 }, 0.87)
        .to(btn, { scale: () => cover(), duration: 0.11, ease: "power2.in" }, 0.89)
        .to(btn.querySelector(".rw__btn-play"), { opacity: 0, duration: 0.03 }, 0.97);

      // skew with velocity (±6°), 3D tilt toward the pointer on hover
      const skew = gsap.quickTo(posters, "skewX", { duration: 0.5, ease: "power3.out" });
      const off = onTick(() => skew(gsap.utils.clamp(-6, 6, -live.rawVelocity * 0.08)));
      const cleanups: (() => void)[] = [off];
      if (isFinePointer())
        posters.forEach((pst) => {
          const rx = gsap.quickTo(pst, "rotateX", { duration: 0.5 });
          const ry = gsap.quickTo(pst, "rotateY", { duration: 0.5 });
          const mv = (e: PointerEvent) => {
            const r = pst.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            rx(-ny * 16);
            ry(nx * 16);
            pst.style.setProperty("--sheen-x", `${(nx + 0.5) * 100}%`);
          };
          const lv = () => { rx(0); ry(0); };
          pst.addEventListener("pointermove", mv);
          pst.addEventListener("pointerleave", lv);
          cleanups.push(() => { pst.removeEventListener("pointermove", mv); pst.removeEventListener("pointerleave", lv); });
        });
      return () => cleanups.forEach((f) => f());
      });
    },
    { scope: root },
  );

  return (
    <Chapter id="runway" ref={root} labelledBy="runway-title" className="rw">
      <div className="rw__streaks" aria-hidden="true" />
      <div className="rw__track">
        <div className="rw__intro">
          <h2 id="runway-title" className="display-l">{p.title}</h2>
          <p className="body-copy">{p.description}</p>
          <OpenSet slug="fashion" />
        </div>
        {POSTERS.map((s) => (
          <div key={s.key} className="rw__slot">
            <span className={`rw__word shout ${s.cls}`} aria-hidden="true">{s.word}</span>
            <div className="rw__poster">
              <WorkLink slug="fashion" label={`Open ${p.title}`}>
                <Picture k={s.key} alt={alts[s.key]} sizes="(min-width: 1024px) 30vw, 80vw" gl />
              </WorkLink>
              <span className="rw__sheen" aria-hidden="true" />
            </div>
          </div>
        ))}
        <div className="rw__end" aria-hidden="true">
          <span className="rw__btn">
            <span className="rw__btn-label">Shop now</span>
            <span className="rw__btn-play">{"\u25B6\uFE0E"}</span>
          </span>
        </div>
      </div>
    </Chapter>
  );
}
