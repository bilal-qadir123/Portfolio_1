"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { chapters } from "@/content/chapters";
import { site } from "@/content/site";
import { Picture } from "@/components/media/Picture";
import { gsap, isCalm } from "@/lib/motion";
import { scrollToChapter } from "@/lib/scroll";
import { useStory } from "@/lib/store";

/**
 * The profile-grid index (§8). The live story zooms out into one tile of a
 * profile grid; picking a tile jumps there and zooms back in.
 */
export function GridIndex({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const current = useStory((s) => s.chapter);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const story = document.getElementById("story");
    const calm = isCalm();
    if (open) {
      lastFocus.current = document.activeElement as HTMLElement;
      el.hidden = false;
      const tiles = el.querySelectorAll(".grid__tile");
      const tl = gsap.timeline();
      if (story && !calm) tl.to(story, { scale: 0.86, opacity: 0.25, filter: "blur(6px)", duration: 0.8, ease: "expo.inOut" }, 0);
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: calm ? 0.2 : 0.5, ease: "expo.out" }, calm ? 0 : 0.25);
      if (!calm)
        tl.fromTo(
          tiles,
          { scale: 0.85, opacity: 0, y: 24 },
          { scale: 1, opacity: 1, y: 0, duration: 0.6, ease: "expo.out", stagger: { each: 0.03, from: "center" } },
          0.3,
        );
      (el.querySelector<HTMLElement>("[data-current]") ?? el.querySelector<HTMLElement>("button, a"))?.focus();
      document.documentElement.classList.add("grid-open");
    } else if (!el.hidden) {
      const tl = gsap.timeline({
        onComplete: () => {
          el.hidden = true;
          document.documentElement.classList.remove("grid-open");
        },
      });
      tl.to(el, { opacity: 0, duration: calm ? 0.15 : 0.35, ease: "power2.in" }, 0);
      if (story) tl.to(story, { scale: 1, opacity: 1, filter: "blur(0px)", duration: calm ? 0.01 : 0.7, ease: "expo.out", clearProps: "transform,filter,opacity" }, calm ? 0 : 0.15);
      lastFocus.current?.focus?.();
    }
  }, [open]);

  // focus trap
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return onClose();
    if (e.key !== "Tab") return;
    const f = Array.from(ref.current!.querySelectorAll<HTMLElement>("a, button"));
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const go = (id: string) => {
    scrollToChapter(id, true);
    onClose();
  };

  const tiles = chapters.filter((c) => c.inGrid);
  return (
    <div
      ref={ref}
      id="work-index"
      className="grid"
      role="dialog"
      aria-modal="true"
      aria-label="Index"
      hidden
      onKeyDown={onKeyDown}
    >
      <div className="grid__inner">
        <header className="grid__profile">
          <div className="grid__avatar">
            <Picture k="about/portrait" alt="" sizes="96px" />
          </div>
          <div>
            <p className="grid__name">{site.name}</p>
            <p className="grid__roles">{site.roles.join(" · ")}</p>
            <p className="grid__posts">
              <strong>500+</strong> posts
            </p>
          </div>
          <button className="pill grid__close" onClick={onClose}>
            Close
          </button>
        </header>
        <nav aria-label="Chapters">
          <ul className="grid__tiles">
            {tiles.map((c) => (
              <li key={c.id}>
                <button
                  className="grid__tile"
                  onClick={() => go(c.id)}
                  data-current={current === c.id ? "" : undefined}
                  style={{ background: c.bg, color: c.ink }}
                >
                  {c.tile ? <Picture k={c.tile} alt="" sizes="(min-width: 900px) 280px, 33vw" className="grid__img" /> : null}
                  <span className="grid__label">{c.label}</span>
                </button>
              </li>
            ))}
            <li>
              <Link className="grid__tile grid__tile--info" href="/info/" onClick={onClose}>
                <span className="grid__label">The short version</span>
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
