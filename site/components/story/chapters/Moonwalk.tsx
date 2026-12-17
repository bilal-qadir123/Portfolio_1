"use client";

import { useRef } from "react";
import { getProject } from "@/content/projects";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { OpenSet } from "../OpenSet";
import { gsap, useGSAP, isCalm, isFinePointer, ScrollTrigger, pinLen } from "@/lib/motion";
import { useStory } from "@/lib/store";
import { Stars } from "@/components/ui/Stars";
import { print } from "@/lib/print";
import { book as glBook } from "@/lib/book";

/** 13 · Moonwalk — the book opens under a spotlight; the pill becomes the moon (§3.2). */
export function Moonwalk() {
  const root = useRef<HTMLElement>(null);
  const p = getProject("nobody-dances-like-michael")!;
  const [front, inner, back] = p.groups[0].assets;

  useGSAP(
    () => {
      const el = root.current!;
      const book = el.querySelector<HTMLElement>(".book")!;
      const cover = el.querySelector<HTMLElement>(".book__cover")!;
      const spot = el.querySelector<HTMLElement>(".mw__spot")!;

      // nav pill → moon state while we're in the night
      ScrollTrigger.create({
        trigger: el,
        start: "top 40%",
        endTrigger: "#contact",
        end: "bottom bottom",
        onToggle: (self) => useStory.getState().set({ pill: self.isActive ? "moon" : "nav" }),
      });

      if (isCalm()) return;
      // halftone → stars: as the night rises into view, a few of the print's dots become stars
      gsap.fromTo(print, { stars: 0 }, {
        stars: 1,
        ease: "none",
        immediateRender: false,
        scrollTrigger: { trigger: el, start: "top bottom", end: "top top", scrub: 0.6 },
      });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: pinLen(350),
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          onToggle: (self) => (glBook.active = self.isActive ? 1 : 0),
        },
        defaults: { ease: "none" },
      });
      // ≤900px the book stays closed — its open spread is twice as wide as the screen allows —
      // and simply flips from front to back (§3.2 mobile)
      if (window.matchMedia("(min-width: 901px)").matches)
        tl.to(cover, { rotateY: -170, duration: 0.25, ease: "sine.inOut" }, 0.4)
          .to(cover, { rotateY: 0, duration: 0.1, ease: "sine.inOut" }, 0.66);
      // the pill floats up and rounds into the moon
      tl.fromTo(
        el.querySelector(".mw__moon"),
        { top: "calc(100% - 76px)", left: "50%", width: 168, height: 44, borderRadius: 999, background: "#FEF2C4", boxShadow: "0 0 0 rgba(252,223,163,0)" },
        { top: "12%", left: "72%", width: "26vh", height: "26vh", background: "radial-gradient(circle at 38% 36%, #FFF4D6, #FCDFA3 55%, #E9C77F)", boxShadow: "0 0 120px rgba(252,223,163,.45)", duration: 0.15, ease: "sine.inOut" },
        0,
      );
      tl.fromTo(book, { y: "-70vh", rotateX: 30, opacity: 0 }, { y: 0, rotateX: 8, opacity: 1, duration: 0.25, ease: "power2.out" }, 0.1)
        .to(book, { rotateY: 180, duration: 0.18, ease: "sine.inOut" }, 0.68)
        .to(book, { y: "70vh", opacity: 0, duration: 0.12, ease: "power2.in" }, 0.88)
        .fromTo(el.querySelector(".mw__copy"), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.2)
        // the GL book follows the same choreography (it takes over from the DOM book when available)
        .fromTo(glBook, { y: -105, tilt: 30 }, { y: 0, tilt: 8, duration: 0.25, ease: "power2.out" }, 0.1)
        .fromTo(glBook, { open: 0 }, { open: 1, duration: 0.25, ease: "sine.inOut" }, 0.4)
        .to(glBook, { open: 0, duration: 0.1, ease: "sine.inOut" }, 0.66)
        .fromTo(glBook, { turn: 0 }, { turn: 1, duration: 0.18, ease: "sine.inOut" }, 0.68)
        .to(glBook, { y: 70, duration: 0.12, ease: "power2.in" }, 0.88)
        // the print's stars hand over to the night's own starfield
        .fromTo(print, { fade: 0 }, { fade: 1, duration: 0.12, immediateRender: false }, 0.02);

      if (isFinePointer()) {
        const tx = gsap.quickTo(book, "rotateZ", { duration: 0.8 });
        const sx = gsap.quickTo(spot, "x", { duration: 0.6 });
        const sy = gsap.quickTo(spot, "y", { duration: 0.6 });
        const mv = (e: PointerEvent) => {
          tx(((e.clientX / innerWidth) * 2 - 1) * 4);
          sx(e.clientX - innerWidth / 2);
          sy(e.clientY - innerHeight / 2);
        };
        window.addEventListener("pointermove", mv);
        return () => window.removeEventListener("pointermove", mv);
      }
    },
    { scope: root },
  );

  return (
    <Chapter id="moonwalk" ref={root} labelledBy="mw-title" className="mw">
      <Stars />
      <div className="mw__spot" aria-hidden="true" />
      <div className="mw__moon" aria-hidden="true" />
      <div className="mw__stage">
        <div className="book" aria-label="Book cover, front, title page and back">
          <div className="book__back">
            <Picture k={back.key} alt={back.alt} sizes="40vh" />
          </div>
          <div className="book__pages" aria-hidden="true" />
          <div className="book__cover">
            <div className="book__front">
              <Picture k={front.key} alt={front.alt} sizes="40vh" gl />
            </div>
            <div className="book__inside">
              <Picture k={inner.key} alt={inner.alt} sizes="40vh" />
            </div>
          </div>
        </div>
      </div>
      <div className="mw__copy">
        <h2 id="mw-title" className="voice">{p.title}</h2>
        <p className="body-copy">{p.description}</p>
        <p className="mw__credit">Cover design for ‘Nobody Dances Like Michael’ by Prithvi Raj Agarwal.</p>
        <OpenSet slug={p.slug} />
      </div>
    </Chapter>
  );
}
