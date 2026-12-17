"use client";

import { useEffect, useRef, useState } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet } from "../OpenSet";
import { openProject } from "@/components/viewer/ViewerOverlay";
import { gsap, useGSAP, isCalm, Draggable, isFinePointer, useClientFlag, pinLen } from "@/lib/motion";
import { onTick } from "@/lib/scroll";
import { live, useStory } from "@/lib/store";
import { Crayon } from "@/components/ui/Crayon";
import { print } from "@/lib/print";

// collage layout (vw/vh offsets, rotation) — art-directed
const LAYOUT = [
  { l: 6, t: 10, w: 22, r: -6 },
  { l: 30, t: 4, w: 20, r: 4 },
  { l: 52, t: 14, w: 30, r: -3 },
  { l: 14, t: 52, w: 24, r: 5 },
  { l: 42, t: 50, w: 19, r: -5 },
  { l: 66, t: 46, w: 20, r: 7 },
];

/** 12 · Alter Ego — the site breaks its own rules: duotone, collage, crayon (§3.2). */
export function AlterEgo() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("alter-ego")!;
  const posters = p.groups[0].assets;
  const theme = useStory((s) => s.theme);
  const [drawMode, setDrawMode] = useState(false);
  const fine = useClientFlag(isFinePointer);
  // on touch, drawing must not fight scrolling: only capture touches while "Draw" is on
  useEffect(() => {
    if (root.current) root.current.style.touchAction = drawMode ? "none" : "";
  }, [drawMode]);

  const toggleTheme = () => {
    const next = theme === "alter" ? "default" : "alter";
    useStory.getState().set({ theme: next });
    document.documentElement.dataset.theme = next;
    localStorage.setItem("thumbstop-theme", next);
  };

  useGSAP(
    () => {
      const el = root.current!;
      const rows = el.querySelectorAll<HTMLElement>(".ae__row");
      const pieces = Array.from(el.querySelectorAll<HTMLElement>(".ae__piece"));
      const titles = el.querySelectorAll<HTMLElement>(".ae__riso");
      if (isCalm()) return;

      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: pinLen(350), pin: true, scrub: 0.6, anticipatePin: 1 },
        defaults: { ease: "none" },
      });
      rows.forEach((r, i) => tl.fromTo(r, { xPercent: i % 2 ? -30 : 0 }, { xPercent: i % 2 ? 0 : -30, duration: 1 }, 0));
      tl.fromTo(pieces, { y: "110vh", rotate: (i) => LAYOUT[i].r * 4 }, { y: 0, rotate: (i) => LAYOUT[i].r, duration: 0.12, stagger: 0.035, ease: "power3.out" }, 0.08)
        .to(el.querySelector(".ae__canvas"), { x: "-8vw", y: "-4vh", duration: 0.5 }, 0.3)
        .fromTo(el.querySelector(".ae__halftone"), { opacity: 0, "--dot": "0px" }, { opacity: 1, "--dot": "9px", duration: 0.12 }, 0.86)
        // the GL print layer (when drawn, the CSS screen above is hidden): ink dots grow to a solid
        .fromTo(print, { halftone: 0 }, { halftone: 1, duration: 0.14, ease: "power1.in" }, 0.86);

      // riso misregistration jitters with velocity
      const off = onTick(() => {
        const j = live.velocity * 4;
        titles.forEach((t) => t.style.setProperty("--mis", `${j.toFixed(2)}px`));
      });

      let drags: Draggable[] = [];
      if (isFinePointer()) {
        drags = Draggable.create(pieces, {
          inertia: true,
          zIndexBoost: true,
          onPress() { gsap.to(this.target, { scale: 1.03, boxShadow: "0 30px 60px -10px rgba(0,0,0,.55)", duration: 0.2 }); },
          onRelease() { gsap.to(this.target, { scale: 1, boxShadow: "0 14px 30px -10px rgba(0,0,0,.45)", duration: 0.4 }); },
          onClick() { openProject("alter-ego", this.target as HTMLElement); },
        });
      }
      return () => {
        off();
        print.halftone = 0;
        drags.forEach((d) => d.kill());
      };
    },
    { scope: root },
  );

  return (
    <Chapter id="alter" ref={root} labelledBy="alter-title" className="ae">
      <div className="ae__wall" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="ae__row">
            {"PRA CHI VIS UAL PRA CHI VIS UAL PRA CHI VIS UAL"}
          </div>
        ))}
      </div>
      <div className="ae__canvas" data-lenis-prevent-touch>
        {posters.map((a, i) => (
          <figure
            key={a.key}
            className="ae__piece"
            style={{ left: `${LAYOUT[i].l}vw`, top: `${LAYOUT[i].t}vh`, width: `${LAYOUT[i].w}vw` }}
          >
            <span className="ae__tape" aria-hidden="true" />
            <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 26vw, 70vw" gl />
          </figure>
        ))}
      </div>
      <Crayon active={drawMode || fine} />
      <div className="ae__copy">
        <h2 id="alter-title" className="ae__riso display-l" data-text={p.title}>{p.title}</h2>
        <p className="body-copy">{p.description}</p>
        <div className="ae__actions">
          <OpenSet slug="alter-ego" />
          <button className="pill ae__sticker" onClick={toggleTheme} aria-pressed={theme === "alter"}>
            {theme === "alter" ? "Back to normal" : "Stay in alter ego?"}
          </button>
          <button className="pill ae__draw" onClick={() => setDrawMode((v) => !v)} aria-pressed={drawMode}>
            {drawMode ? "Stop drawing" : "Draw"}
          </button>
        </div>
      </div>
      <div className="ae__halftone" aria-hidden="true" />
    </Chapter>
  );
}
