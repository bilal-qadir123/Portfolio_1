"use client";

import { useEffect, useRef } from "react";
import { useStory } from "@/lib/store";
import { gsap, isCalm, isFinePointer } from "@/lib/motion";

/** The travelling pill in its "nav" role: current chapter + journey progress (§2.4, §8). */
export function NavPill({ onOpen }: { onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const label = useStory((s) => s.chapterLabel);
  const pill = useStory((s) => s.pill);
  const ready = useStory((s) => s.ready);
  const prev = useRef(label);

  // journey fill — subscribe without re-rendering
  useEffect(
    () =>
      useStory.subscribe((s) => {
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${s.journey})`;
      }),
    [],
  );

  // the "stop tick": squish + vertical text roll when the chapter changes (§5.4)
  useEffect(() => {
    const el = labelRef.current;
    if (!el || prev.current === label) return;
    prev.current = label;
    if (isCalm()) return;
    gsap.fromTo(el, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: "expo.out" });
    gsap.fromTo(ref.current, { scaleX: 1.06 }, { scaleX: 1, duration: 0.3, ease: "back.out(2.2)" });
  }, [label]);

  // the pill hand-off (§2.4): the "BY PRACHI GUPTA" sticker flies on an arc into the nav slot.
  // FLIP with a ghost so the real button never fights its own CSS transition.
  const prevPill = useRef(pill);
  useEffect(() => {
    const from = prevPill.current;
    prevPill.current = pill;
    const el = ref.current;
    const sticker = document.querySelector<HTMLElement>(".hero__sticker");
    if (sticker) sticker.style.visibility = pill === "sticker" ? "" : "hidden";
    if (!el || !sticker || from !== "sticker" || pill !== "nav" || isCalm()) return;
    const s = sticker.getBoundingClientRect();
    if (s.width === 0 || Number(getComputedStyle(sticker).opacity) < 0.05 || s.bottom < 0) return;

    el.style.transition = "none";
    el.style.opacity = "0";
    const n = el.getBoundingClientRect();
    const ghost = document.createElement("div");
    ghost.className = "pill pill-ghost";
    ghost.setAttribute("aria-hidden", "true");
    ghost.textContent = sticker.textContent;
    const cs = getComputedStyle(sticker);
    Object.assign(ghost.style, { width: `${s.width}px`, height: `${s.height}px`, fontSize: cs.fontSize, letterSpacing: cs.letterSpacing });
    document.body.appendChild(ghost);
    // rect of a rotated element is its bounding box: recover the centre, then place by centre
    const sx = s.left + s.width / 2;
    const sy = s.top + s.height / 2;
    gsap.set(ghost, { x: sx, y: sy, xPercent: -50, yPercent: -50, rotate: -4 });
    const restore = () => {
      ghost.remove();
      el.style.opacity = "";
      el.style.transition = "";
    };
    const tl = gsap.timeline({
      onComplete: () => {
        restore();
        gsap.fromTo(el, { scaleX: 1.06 }, { scaleX: 1, duration: 0.3, ease: "back.out(2.2)" });
      },
    });
    tl.to(ghost, { x: n.left + n.width / 2, duration: 0.7, ease: "power2.inOut" }, 0)
      .to(ghost, { y: n.top + n.height / 2, duration: 0.7, ease: "power3.in" }, 0)
      .to(ghost, { width: n.width, height: n.height, rotate: 0, duration: 0.7, ease: "power2.inOut" }, 0)
      .to(ghost, { color: "transparent", duration: 0.2 }, 0.45);
    return () => {
      tl.kill();
      restore();
    };
  }, [pill]);

  // magnetic pull on fine pointers (12px within 80px, elastic release)
  useEffect(() => {
    const el = ref.current;
    if (!el || !isFinePointer()) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      const reach = Math.max(r.width, r.height) / 2 + 80;
      if (d < reach) {
        xTo((dx / reach) * 12);
        yTo((dy / reach) * 12);
      } else {
        xTo(0);
        yTo(0);
      }
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const hidden = !ready || pill === "loader" || pill === "sticker" || pill === "email";
  return (
    <button
      ref={ref}
      className="navpill pill"
      data-state={pill}
      data-hidden={hidden ? "" : undefined}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : 0}
      onClick={onOpen}
      aria-label={`Open index. Current chapter: ${label}`}
      aria-haspopup="dialog"
    >
      <span className="navpill__fill" ref={fillRef} aria-hidden="true" />
      <span className="navpill__label" ref={labelRef}>
        {label}
      </span>
      <span className="navpill__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
