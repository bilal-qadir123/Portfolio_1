"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AssetGroup, Project } from "@/content/projects";
import { projects } from "@/content/projects";
import { Picture } from "@/components/media/Picture";
import { Loupe } from "@/components/ui/Loupe";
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
      aria-label={`${group.label ?? "Carousel"}: ${n} slides, use arrow keys`}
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

/** Profile: the grid mockup shown as a row of a feed profile, the way it lived (§7.2). */
function Profile({ group, title }: { group: AssetGroup; title: string }) {
  const a = group.assets[0];
  const initials = title.split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
  return (
    <figure className="op-profile">
      <figcaption className="op-profile__head">
        <span className="op-profile__avatar" aria-hidden="true">{initials}</span>
        <span>
          <strong>{title}</strong>
          <small>As it appeared in the profile grid</small>
        </span>
      </figcaption>
      <div className="op-profile__tabs" aria-hidden="true">
        <span data-on="">▦</span>
        <span>▶</span>
        <span>◎</span>
      </div>
      <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 56vw, 92vw" />
    </figure>
  );
}

const BOOK_VIEWS = ["Front cover", "Title page", "Back cover"] as const;

/** Book: a CSS 3D hardcover with page controls — front, open to the title page, back (§7.2). */
function Book({ group }: { group: AssetGroup }) {
  const [v, setV] = useState(0);
  const book = useRef<HTMLDivElement>(null);
  const [front, inner, back] = group.assets;
  useEffect(() => {
    const el = book.current!;
    const d = isCalm() ? 0 : 0.9;
    const cover = el.querySelector(".op-book__cover");
    // open, the spread is twice the book's width: on narrow screens it shrinks to fit
    const narrow = window.matchMedia("(max-width: 900px)").matches;
    gsap.to(el, { rotateY: v === 2 ? 180 : v === 1 ? 0 : -14, x: v === 1 ? "50%" : 0, scale: v === 1 && narrow ? 0.72 : 1, duration: d, ease: "expo.inOut" });
    gsap.to(cover, { rotateY: v === 1 ? -180 : 0, duration: d, ease: "expo.inOut" });
  }, [v]);
  return (
    <div
      className="op-bookwrap"
      role="region"
      aria-roledescription="book"
      aria-label={`Book, ${BOOK_VIEWS[v]}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") setV((x) => Math.min(2, x + 1));
        if (e.key === "ArrowLeft") setV((x) => Math.max(0, x - 1));
      }}
    >
      <div className="op-book__stage">
        <div className="op-book" ref={book}>
          <div className="op-book__back"><Picture k={back.key} alt={back.alt} sizes="(min-width: 1024px) 30vw, 70vw" /></div>
          <div className="op-book__pages" aria-hidden="true" />
          <div className="op-book__cover">
            <div className="op-book__front"><Picture k={front.key} alt={front.alt} sizes="(min-width: 1024px) 30vw, 70vw" /></div>
            <div className="op-book__inside"><Picture k={inner.key} alt={inner.alt} sizes="(min-width: 1024px) 30vw, 70vw" /></div>
          </div>
        </div>
      </div>
      <div className="op-carousel__ui">
        <button className="op-arrow" onClick={() => setV((x) => Math.max(0, x - 1))} disabled={v === 0} aria-label="Previous page">←</button>
        <div className="op-book__views">
          {BOOK_VIEWS.map((label, j) => (
            <button key={label} className="op-book__view" aria-pressed={v === j} onClick={() => setV(j)}>{label}</button>
          ))}
        </div>
        <button className="op-arrow" onClick={() => setV((x) => Math.min(2, x + 1))} disabled={v === 2} aria-label="Next page">→</button>
      </div>
    </div>
  );
}

function Group({ group, title }: { group: AssetGroup; title: string }) {
  if (group.mode === "carousel") return <Carousel group={group} />;
  if (group.mode === "story" && group.assets.length > 1) return <Story group={group} />;
  if (group.mode === "profile") return <Profile group={group} title={title} />;
  if (group.mode === "book" && group.assets.length >= 3) return <Book group={group} />;
  return (
    <div className={`op-singles op-singles--${group.mode}`}>
      {group.assets.map((a) => (
        <figure key={a.key} className="op-single">
          <Loupe k={a.key}>
            <Picture k={a.key} alt={a.alt} sizes="(min-width: 1024px) 56vw, 92vw" />
          </Loupe>
        </figure>
      ))}
    </div>
  );
}

const PULL = 120; // px of over-scroll that charges the "next" pill (§7.2)

/**
 * Pull to next: past the end of a viewer, wheel or touch over-scroll charges the pill and lets
 * the next project's colour creep in; releasing a full charge opens the next viewer.
 */
function usePullToNext(scroller: () => HTMLElement | null, zone: React.RefObject<HTMLElement | null>, go: () => void) {
  useEffect(() => {
    const box = scroller();
    const target: HTMLElement | Window = box ?? window;
    const z = zone.current!;
    let charge = 0;
    let idle = 0;
    let fired = false;
    const atEnd = () => {
      if (box) return box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
      return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    };
    const paint = () => {
      const c = Math.min(1, charge / PULL);
      z.style.setProperty("--charge", String(c));
      z.toggleAttribute("data-charged", c >= 1);
    };
    const release = () => {
      if (fired) return;
      if (charge >= PULL) {
        fired = true;
        go();
        return;
      }
      gsap.to({ c: charge }, { c: 0, duration: 0.4, ease: "expo.out", onUpdate() { charge = this.targets()[0].c; paint(); } });
    };
    const wheel = (e: Event) => {
      const dy = (e as WheelEvent).deltaY;
      if (!atEnd() || dy <= 0) { if (dy < 0 && charge) { charge = 0; paint(); } return; }
      charge = Math.min(PULL * 1.2, charge + dy * 0.6);
      paint();
      clearTimeout(idle);
      idle = window.setTimeout(release, 180);
    };
    let y0 = 0;
    let pulling = false;
    const ts = (e: Event) => { y0 = (e as TouchEvent).touches[0].clientY; pulling = atEnd(); };
    const tm = (e: Event) => {
      if (!pulling) return;
      charge = Math.max(0, Math.min(PULL * 1.2, (y0 - (e as TouchEvent).touches[0].clientY) * 0.8));
      paint();
    };
    const te = () => { if (pulling) release(); pulling = false; };
    target.addEventListener("wheel", wheel, { passive: true });
    target.addEventListener("touchstart", ts, { passive: true });
    target.addEventListener("touchmove", tm, { passive: true });
    target.addEventListener("touchend", te);
    return () => {
      clearTimeout(idle);
      target.removeEventListener("wheel", wheel);
      target.removeEventListener("touchstart", ts);
      target.removeEventListener("touchmove", tm);
      target.removeEventListener("touchend", te);
    };
  }, [scroller, zone, go]);
}

/** The Open Post — a project shown in its native formats (§7.2). */
export function OpenPost({ project, onNext, scroller }: { project: Project; onNext?: (slug: string) => void; scroller?: () => HTMLElement | null }) {
  const idx = projects.findIndex((p) => p.slug === project.slug);
  const next = projects[(idx + 1) % projects.length];
  const prev = projects[(idx - 1 + projects.length) % projects.length];
  const zone = useRef<HTMLAnchorElement>(null);
  const getScroller = useCallback(() => (scroller ? scroller() : null), [scroller]);
  const goNext = useCallback(() => {
    if (onNext) onNext(next.slug);
    else window.location.href = `/work/${next.slug}/`;
  }, [onNext, next.slug]);
  usePullToNext(getScroller, zone, goNext);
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
            <Group group={g} title={project.title} />
          </section>
        ))}
        <a
          ref={zone}
          className="op__next"
          href={`/work/${next.slug}/`}
          style={{ ["--next" as string]: next.palette.bg, ["--next-ink" as string]: next.palette.ink }}
          onClick={(e) => { if (onNext) { e.preventDefault(); onNext(next.slug); } }}
        >
          <span className="op__next-label">Next</span>
          <strong className="display-l">{next.title}</strong>
          <span className="pill op__charge" aria-hidden="true">
            <span className="op__charge-fill" />
            <span className="op__charge-text">Keep scrolling to open</span>
            <span className="op__charge-text op__charge-text--ready">Release to open</span>
          </span>
        </a>
      </div>
    </article>
  );
}
