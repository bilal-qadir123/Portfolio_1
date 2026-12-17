"use client";

// One ticker for everything (blueprint §12.4):
// gsap.ticker → lenis.raf → ScrollTrigger.update → velocity model → environment → GL subscribers.

import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";
import { gsap, ScrollTrigger, registerGsap, isCalm } from "./motion";
import { live, useStory } from "./store";

type TickFn = (time: number, dt: number) => void;
const subscribers = new Set<TickFn>();
/** Subscribe to the single frame loop. Returns an unsubscribe function. */
export function onTick(fn: TickFn) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

let lenis: Lenis | null = null;
export const getLenis = () => lenis;

export function scrollToY(y: number, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, duration: immediate ? 0 : 1.2 });
  else window.scrollTo({ top: y, behavior: immediate || isCalm() ? "auto" : "smooth" });
}
export function scrollToChapter(id: string, immediate = false) {
  const el = document.querySelector<HTMLElement>(`[data-chapter="${id}"]`);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY;
  scrollToY(y, immediate);
}

/* ---------------- environment: the light arc ---------------- */
type Env = { id: string; label: string; top: number; bottom: number; bg: string; bg2: string; ink: string };
let envs: Env[] = [];
function measureEnvs() {
  envs = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]")).map((el) => {
    // pinned chapters sit inside a taller pin-spacer: measure that so the whole pin belongs to the chapter
    const box = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
    const r = box.getBoundingClientRect();
    const top = r.top + window.scrollY;
    return {
      id: el.dataset.chapter!,
      label: el.dataset.label ?? "",
      top,
      bottom: top + r.height,
      bg: el.dataset.bg ?? "#d5ebe4",
      bg2: el.dataset.bg2 ?? el.dataset.bg ?? "#d5ebe4",
      ink: el.dataset.ink ?? "#482816",
    };
  });
}

let lastFrom = "";
let lastTo = "";
let lastT = -1;
let lastInk = "";
let lastChapter = "";
function updateEnvironment(scroll: number) {
  if (!envs.length) return;
  const vh = window.innerHeight;
  const mid = scroll + vh * 0.5;
  let i = envs.findIndex((e) => mid >= e.top && mid < e.bottom);
  if (i === -1) i = mid < envs[0].top ? 0 : envs.length - 1;
  const e = envs[i];
  const next = envs[i + 1];
  const h = e.bottom - e.top;
  const zone = Math.min(vh * 0.6, h * 0.35);
  let from = e.bg;
  let to = e.bg2;
  let t = Math.min(1, Math.max(0, (mid - e.top) / Math.max(1, h - zone)));
  if (next && mid > e.bottom - zone) {
    from = e.bg2;
    to = next.bg;
    t = (mid - (e.bottom - zone)) / zone;
  }
  const root = document.documentElement.style;
  if (from !== lastFrom) root.setProperty("--from", (lastFrom = from));
  if (to !== lastTo) root.setProperty("--to", (lastTo = to));
  const tr = Math.round(t * 1000) / 1000;
  if (tr !== lastT) root.setProperty("--t", String((lastT = tr)));
  if (e.ink !== lastInk) root.setProperty("--ink", (lastInk = e.ink));
  if (e.id !== lastChapter) {
    lastChapter = e.id;
    useStory.getState().set({ chapter: e.id, chapterLabel: e.label });
  }
  const max = document.documentElement.scrollHeight - vh;
  live.scroll = scroll;
  const journey = max > 0 ? scroll / max : 0;
  if (Math.abs(journey - useStory.getState().journey) > 0.002) useStory.getState().set({ journey });
}

/* ---------------- keyboard: never focus something you can't see ---------------- */
/** shown enough to read a focus ring on: rendered, mostly opaque and horizontally on screen */
function shown(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2 || r.right <= 0 || r.left >= window.innerWidth) return false;
  let op = 1;
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.visibility === "hidden" || cs.display === "none") return false;
    op *= Number(cs.opacity);
  }
  return op > 0.9;
}
/**
 * Tab can land on a link that a pinned chapter's timeline hasn't revealed yet (or has already
 * moved off a horizontal track). Find the first point of the pin where it is fully shown, by
 * probing the timeline (pinned content is fixed, so only the timeline moves it), and go there.
 */
function revealFocus(e: FocusEvent) {
  const el = e.target as HTMLElement;
  const chapter = el.closest<HTMLElement>("[data-chapter]");
  if (!chapter || el.closest("[role=dialog]")) return;
  requestAnimationFrame(() => {
    if (document.activeElement !== el) return;
    const st = ScrollTrigger.getAll().find((t) => t.trigger === chapter && t.pin && t.animation);
    if (!st || !st.animation) return;
    const fits = () => {
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= window.innerHeight;
    };
    if (shown(el) && fits()) return; // already readable where it is
    const tl = st.animation;
    const was = tl.progress();
    let at = -1;
    for (let i = 0; i <= 50 && at < 0; i++) {
      tl.progress(i / 50);
      if (shown(el)) at = Math.min(1, i / 50 + 0.02);
    }
    if (at < 0) {
      tl.progress(was);
      return;
    }
    // a chapter taller than the screen hides its lower part while pinned: read it just after the pin
    const offset = el.getBoundingClientRect().top - chapter.getBoundingClientRect().top;
    if (offset + el.offsetHeight > window.innerHeight - 24) {
      tl.progress(1);
      scrollToY(st.end + offset - window.innerHeight / 2, true);
    } else {
      tl.progress(at);
      scrollToY(st.start + at * (st.end - st.start), true);
    }
    ScrollTrigger.update();
  });
}

export function ScrollProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    registerGsap();
    const calm = isCalm();
    useStory.getState().set({ motion: calm ? "calm" : "full" });
    ScrollTrigger.config({ ignoreMobileResize: true });

    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (!calm && !touch) {
      lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true, syncTouch: false });
      lenis.on("scroll", ScrollTrigger.update);
    }

    let lastScroll = window.scrollY;
    const tick = (time: number, deltaMs: number) => {
      const t = time; // seconds
      if (lenis) lenis.raf(t * 1000);
      const s = lenis ? lenis.scroll : window.scrollY;
      const raw = lenis ? lenis.velocity : s - lastScroll;
      lastScroll = s;
      live.rawVelocity = raw;
      const target = calm ? 0 : Math.min(1, Math.abs(raw) / 60);
      live.velocity += (target - live.velocity) * 0.12;
      updateEnvironment(s);
      const dt = deltaMs / 1000;
      subscribers.forEach((fn) => fn(t, dt));
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onPointer = (e: PointerEvent) => {
      live.pointer.x = e.clientX;
      live.pointer.y = e.clientY;
      live.pointer.nx = (e.clientX / window.innerWidth) * 2 - 1;
      live.pointer.ny = -(e.clientY / window.innerHeight) * 2 + 1;
      live.pointer.moved = performance.now();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("focusin", revealFocus);

    const onRefresh = () => measureEnvs();
    ScrollTrigger.addEventListener("refresh", onRefresh);
    measureEnvs();
    // all chapters have mounted by now: put triggers in document order, then measure
    requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    let rt = 0;
    const onResize = () => {
      clearTimeout(rt);
      rt = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    window.addEventListener("resize", onResize);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("focusin", revealFocus);
      window.removeEventListener("resize", onResize);
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  return <>{children}</>;
}
