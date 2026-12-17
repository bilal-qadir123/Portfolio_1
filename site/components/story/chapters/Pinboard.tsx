"use client";

import { useRef } from "react";
import { site } from "@/content/site";
import { Chapter } from "../Chapter";
import { Picture } from "@/components/media/Picture";
import { gsap, useGSAP, isCalm, Draggable, isFinePointer, pinLen } from "@/lib/motion";
import { Pendulum } from "@/lib/physics";
import { onTick } from "@/lib/scroll";
import { live } from "@/lib/store";

const TOOL_COLORS: Record<string, [string, string]> = {
  Canva: ["#7d2ae8", "#ffffff"], // white wordmark, as Canva's own (5.6:1)
  Photoshop: ["#001e36", "#31a8ff"],
  Illustrator: ["#330000", "#ff9a00"],
  Figma: ["#1e1e1e", "#a259ff"],
  CapCut: ["#ffffff", "#000000"],
  VN: ["#ffffff", "#111111"],
};
const TOOL_MARK: Record<string, string> = { Canva: "Canva", Photoshop: "Ps", Illustrator: "Ai", Figma: "F", CapCut: "CC", VN: "VN" };

/** 03 · Pinboard — experience on pushpins + toolkit stickers (§3.2) */
export function Pinboard() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const cards = Array.from(el.querySelectorAll<HTMLElement>(".pin-card"));
      const pins = el.querySelectorAll<HTMLElement>(".pin-card__pin");
      const stickers = Array.from(el.querySelectorAll<HTMLElement>(".tool"));
      const calm = isCalm();
      if (calm) return;

      // pendulum physics per card; gusts from scroll velocity and from the pointer crossing a card
      const pend = cards.map(() => new Pendulum());
      let lastX = 0;
      const offTick = onTick((_t, dt) => {
        const gust = live.rawVelocity * 0.6;
        pend.forEach((p, i) => {
          const a = p.step(dt, gust);
          cards[i].style.setProperty("--swing", `${a.toFixed(2)}deg`);
        });
      });
      const onMove = (e: PointerEvent) => {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        const i = cards.indexOf((e.currentTarget as HTMLElement));
        if (i >= 0) pend[i].kick(gsap.utils.clamp(-3, 3, dx * 0.15));
      };
      cards.forEach((c) => c.addEventListener("pointermove", onMove));

      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: pinLen(180), pin: true, scrub: 0.6, anticipatePin: 1 },
        defaults: { ease: "none" },
      });
      tl.fromTo(cards, { y: "-110vh" }, { y: 0, duration: 0.22, stagger: 0.03, ease: "power2.out" }, 0)
        .fromTo(pins, { scale: 1.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.03, stagger: 0.03 }, 0.2)
        .call(() => [10, -8, 12].forEach((k, i) => pend[i]?.kick(k)), [], 0.24)
        .fromTo(stickers, { scale: 0, rotate: 0 }, { scale: 1, rotate: () => gsap.utils.random(-8, 8), duration: 0.05, stagger: 0.02, ease: "back.out(2.2)" }, 0.35)
        .to(el.querySelector(".pinboard__board"), { scale: 0.85, opacity: 0.4, duration: 0.3 }, 0.7);

      // stickers: throwable, positions remembered
      let drags: Draggable[] = [];
      if (isFinePointer()) {
        const saved = JSON.parse(localStorage.getItem("thumbstop-stickers") ?? "{}");
        stickers.forEach((s) => {
          const p = saved[s.dataset.tool!];
          if (p) gsap.set(s, { x: p.x, y: p.y });
        });
        drags = Draggable.create(stickers, {
          bounds: el.querySelector(".pinboard__board") as HTMLElement,
          inertia: true,
          onPress() { gsap.to(this.target, { scale: 1.1, boxShadow: "var(--shadow-lifted)", duration: 0.2 }); },
          onRelease() { gsap.to(this.target, { scale: 1, boxShadow: "var(--shadow-paper)", duration: 0.4, ease: "back.out(2.2)" }); },
          onThrowComplete() {
            const all = JSON.parse(localStorage.getItem("thumbstop-stickers") ?? "{}");
            all[(this.target as HTMLElement).dataset.tool!] = { x: this.x, y: this.y };
            localStorage.setItem("thumbstop-stickers", JSON.stringify(all));
          },
        });
      }
      return () => {
        offTick();
        cards.forEach((c) => c.removeEventListener("pointermove", onMove));
        drags.forEach((d) => d.kill());
      };
    },
    { scope: root },
  );

  return (
    <Chapter id="pinboard" ref={root} labelledBy="pinboard-title" className="pinboard">
      <div className="pinboard__board" data-lenis-prevent-touch>
        <h2 id="pinboard-title" className="pinboard__title display">
          Experience
        </h2>
        <ol className="pinboard__cards">
          {site.experience.map((x) => (
            <li key={x.company} className="pin-card">
              <span className="pin-card__pin" aria-hidden="true" />
              <div className="pin-card__photo">
                <Picture k={x.image} alt="" sizes="320px" />
              </div>
              <p className="pin-card__role">{x.role}</p>
              <h3 className="pin-card__company">{x.company}</h3>
              <p className="pin-card__dates">{x.dates}</p>
              <p className="pin-card__summary">{x.summary}</p>
            </li>
          ))}
        </ol>
        <div className="pinboard__tools">
          <h3 className="sr-only">Tools I use</h3>
          <ul className="tools">
            {site.tools.map((t) => {
              const [bg, fg] = TOOL_COLORS[t.name];
              return (
                <li key={t.name} className="tool" data-tool={t.name} style={{ background: bg, color: fg }}>
                  <span aria-hidden="true">{TOOL_MARK[t.name]}</span>
                  <span className="sr-only">
                    {t.name}
                    {t.note ? ` (${t.note})` : ""}
                  </span>
                  {t.note ? <span className="tool__note" aria-hidden="true">{t.note}</span> : null}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Chapter>
  );
}
