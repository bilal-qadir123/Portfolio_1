"use client";

import { useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { CustomEase } from "gsap/CustomEase";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { useGSAP } from "@gsap/react";

let registered = false;
export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase, Draggable, InertiaPlugin, useGSAP);
  // Ease tokens (blueprint §5.2)
  CustomEase.create("settle", "M0,0 C0.14,0.7 0.3,1.04 0.55,1.03 0.75,1.02 0.9,1 1,1");
  CustomEase.create("brake", "M0,0 C0.2,0.7 0.35,0.98 0.55,1.015 0.75,1.01 0.9,1 1,1");
  gsap.defaults({ ease: "expo.out", duration: 0.6 });
  registered = true;
}

// Register at module load: child components' useGSAP layout effects run before any
// provider effect, so plugins must exist before the first chapter mounts.
registerGsap();
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as unknown as { ScrollTrigger: typeof ScrollTrigger }).ScrollTrigger = ScrollTrigger;
}

export const EASE = {
  flick: "expo.out",
  slap: "back.out(2.2)",
  settle: "settle",
  brake: "brake",
  hush: "sine.inOut",
  pour: "power2.in",
} as const;

export const SCRUB = { normal: 0.6, quiet: 1.2, kinetic: 0.4 } as const;

/**
 * A pinned chapter's scroll length, in % of the viewport. Phones (<768px) get about 40% less,
 * so the feed never feels stuck under a thumb (§11). Read when the timeline is built.
 */
export function pinLen(pct: number) {
  const phone = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  return `+=${phone ? Math.round(pct * 0.6) : pct}%`;
}

/** true when the visitor asked for calm motion (OS setting or in-site toggle). */
export function isCalm() {
  if (typeof window === "undefined") return false;
  return (
    document.documentElement.classList.contains("calm") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export const CALM_KEY = "thumbstop-calm";
/** the visitor's OS asks for reduced motion (the in-site toggle can't override it) */
export const systemCalm = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Flip the in-site Calm toggle (§5.6). Motion is set up once per mount across the story, so the
 * page reloads at the current chapter, the class already in place before first paint.
 */
export function setCalm(on: boolean, chapter?: string) {
  try {
    localStorage.setItem(CALM_KEY, on ? "on" : "off");
  } catch {}
  document.documentElement.classList.toggle("calm", on);
  if (chapter && location.pathname === "/") history.replaceState(history.state, "", `#${chapter}`);
  location.reload();
}

export const isFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export { gsap, ScrollTrigger, SplitText, Flip, Draggable, useGSAP };

const noSubscribe = () => () => {};
/** Read a client-only value without a hydration mismatch: false on the server and during hydration. */
export function useClientFlag(read: () => boolean) {
  return useSyncExternalStore(noSubscribe, read, () => false);
}
