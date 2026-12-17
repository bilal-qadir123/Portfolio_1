"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AssetGroup, Project } from "@/content/projects";
import { projects } from "@/content/projects";
import { Picture } from "@/components/media/Picture";
import { gsap, Draggable, isCalm, useClientFlag } from "@/lib/motion";

const formatLabel = (p: Project) => {
  const count = (m: string) => p.groups.filter((g) => g.mode === m).reduce((n, g) => n + (m === "single" ? g.assets.length : 1), 0);
  const parts: string[] = [];
  const c = count("carousel"), s = count("single"), st = p.groups.filter((g) => g.mode === "story").reduce((n, g) => n + g.assets.length, 0);
  if (c) parts.push(`${c} carousel${c > 1 ? "s" : ""}`);
  if (s) parts.push(`${s} post${s > 1 ? "s" : ""}`);
  if (st) parts.push(`${st} stor${st > 1 ? "ies" : "y"}`);
  if (p.groups.some((g) => g.mode === "book")) parts.push("book cover");
  return parts.join(" · ");
};

/** Carousel: drag/swipe with inertia snap, ←/→ keys, pill dots (§7.2). */
function Carousel({ group }: { group: AssetGroup }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const n = group.assets.length;
  const go = useCallback(
    (to: number) => {
      const t = Math.max(0, Math.min(n - 1, to));
      setI(t);
      const el = track.current!;
      const w = el.parentElement!.clientWidth;
      gsap.to(el, { x: -t * w, duration: isCalm() ? 0 : 0.6, ease: "expo.out" });
    },
    [n],
  );
  useEffect(() => {
    const el = track.current!;
    const [d] = Draggable.create(el, {
      type: "x",
      inertia: true,
      edgeResistance: 0.85,
      bounds: { minX: -(n - 1) * el.parentElement!.clientWidth, maxX: 0 },
      snap: (x) => Math.round(x / el.parentElement!.clientWidth) * el.parentElement!.clientWidth,
      onThrowComplete() {
        setI(Math.round(-this.x / el.parentElement!.clientWidth));
      },
    });
    return () => void d.kill();
  }, [n]);
  return (
    <div
      className="op-carousel"
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={group.label ?? "Carousel"}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(i + 1);
        if (e.key === "ArrowLeft") go(i - 1);
      }}
      data-lenis-prevent
    >
      <div className="op-carousel__viewport">
        <div className="op-carousel__track" ref={track}>
          {group.assets.map((a, j) => (
            <div className="op-carousel__slide" key={a.key} aria-hidden={j !== i} aria-label={`${j + 1} of ${n}`}>
              <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 40vw, 90vw" />
            </div>
          ))}
        </div>
      </div>
      <div className="op-carousel__ui">
        <button className="op-arrow" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous slide">←</button>
        <div className="op-dots" aria-hidden="true">
          {group.assets.map((a, j) => (
            <span key={a.key} data-on={j === i ? "" : undefined} />
          ))}
        </div>
        <button className="op-arrow" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Next slide">→</button>
      </div>
    </div>
  );
}

/** Story: 9:16, progress pills, 5s auto-advance, hold to pause, tap sides (§7.2). */
function Story({ group }: { group: AssetGroup }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const bars = useRef<HTMLDivElement>(null);
  const n = group.assets.length;
  const calm = useClientFlag(isCalm);
  useEffect(() => {
    const fills = bars.current!.querySelectorAll<HTMLElement>("i");
    fills.forEach((f, j) => gsap.set(f, { scaleX: j < i ? 1 : 0 }));
    if (calm) return;
    const tw = gsap.to(fills[i], { scaleX: 1, duration: 5, ease: "none", onComplete: () => setI((v) => (v + 1) % n) });
    if (paused) tw.pause();
    return () => void tw.kill();
  }, [i, paused, n, calm]);
  return (
    <div className="op-story" role="region" aria-roledescription="story" aria-label={`Story, ${i + 1} of ${n}`}>
      <div className="op-story__bars" ref={bars} aria-hidden="true">
        {group.assets.map((a) => (
          <span key={a.key}><i /></span>
        ))}
      </div>
      <div
        className="op-story__frame"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
      >
        <Picture k={group.assets[i].key} alt={group.assets[i].alt} sizes="(min-width: 1024px) 30vw, 80vw" />
        <button className="op-story__tap op-story__tap--l" aria-label="Previous" onClick={() => setI((v) => Math.max(0, v - 1))} />
        <button className="op-story__tap op-story__tap--r" aria-label="Next" onClick={() => setI((v) => (v + 1) % n)} />
      </div>
    </div>
  );
}

function Group({ group }: { group: AssetGroup }) {
  if (group.mode === "carousel") return <Carousel group={group} />;
  if (group.mode === "story" && group.assets.length > 1) return <Story group={group} />;
  return (
    <div className={`op-singles op-singles--${group.mode}`}>
      {group.assets.map((a) => (
        <figure key={a.key} className="op-single">
          <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 56vw, 92vw" />
        </figure>
      ))}
    </div>
  );
}

/** The Open Post — a project shown in its native formats (§7.2). */
export function OpenPost({ project, onNext }: { project: Project; onNext?: (slug: string) => void }) {
  const idx = projects.findIndex((p) => p.slug === project.slug);
  const next = projects[(idx + 1) % projects.length];
  const prev = projects[(idx - 1 + projects.length) % projects.length];
  return (
    <article className="op" style={{ ["--op-bg" as string]: project.palette.bg, ["--op-ink" as string]: project.palette.ink, ["--op-accent" as string]: project.palette.accent }}>
      <aside className="op__rail">
        <h1 className="op__title display-l">{project.title}</h1>
        <p className="op__desc">{project.description}</p>
        <p className="op__meta">{formatLabel(project)}</p>
        <p className="op__meta">Shows: {project.skill}</p>
        <nav className="op__nav" aria-label="Projects">
          <a className="link" href={`/work/${prev.slug}/`} onClick={(e) => { if (onNext) { e.preventDefault(); onNext(prev.slug); } }}>← {prev.title}</a>
          <a className="link" href={`/work/${next.slug}/`} onClick={(e) => { if (onNext) { e.preventDefault(); onNext(next.slug); } }}>{next.title} →</a>
        </nav>
      </aside>
      <div className="op__stage">
        {project.groups.map((g, i) => (
          <section key={i} className="op__group" aria-label={g.label}>
            <Group group={g} />
          </section>
        ))}
        <a
          className="op__next"
          href={`/work/${next.slug}/`}
          style={{ ["--next" as string]: next.palette.bg, color: next.palette.ink }}
          onClick={(e) => { if (onNext) { e.preventDefault(); onNext(next.slug); } }}
        >
          <span>Next</span>
          <strong className="display-l">{next.title}</strong>
        </a>
      </div>
    </article>
  );
}
