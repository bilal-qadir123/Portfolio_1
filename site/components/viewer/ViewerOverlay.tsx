"use client";

import { useEffect, useRef } from "react";
import { getProject } from "@/content/projects";
import { useStory } from "@/lib/store";
import { getLenis } from "@/lib/scroll";
import { gsap, isCalm } from "@/lib/motion";
import { OpenPost } from "./OpenPost";

/**
 * Opens a project over the story without leaving it. The URL becomes /work/<slug>/
 * (pre-rendered for direct visits); back / Esc / close return to the exact spot (§7.2).
 * Static export can't use intercepting routes, so this is done with the History API.
 */
export function openProject(slug: string) {
  const s = useStory.getState();
  if (s.viewer === slug) return;
  const url = `/work/${slug}/`;
  if (s.viewer) history.replaceState({ viewer: slug }, "", url);
  else history.pushState({ viewer: slug, scroll: window.scrollY }, "", url);
  s.set({ viewer: slug });
}
export function closeProject() {
  if (useStory.getState().viewer) history.back();
}

export function ViewerOverlay() {
  const viewer = useStory((s) => s.viewer);
  const set = useStory((s) => s.set);
  const ref = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const slug = (e.state && e.state.viewer) || null;
      set({ viewer: slug });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [set]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const lenis = getLenis();
    if (viewer) {
      lastFocus.current = document.activeElement as HTMLElement;
      lenis?.stop();
      document.documentElement.classList.add("viewer-open");
      el.scrollTop = 0;
      if (!isCalm()) gsap.fromTo(el, { clipPath: "inset(12% 20% 12% 20% round 24px)", opacity: 0 }, { clipPath: "inset(0% 0% 0% 0% round 0px)", opacity: 1, duration: 0.7, ease: "expo.out" });
      el.querySelector<HTMLElement>(".viewer__close")?.focus();
    } else {
      lenis?.start();
      document.documentElement.classList.remove("viewer-open");
      lastFocus.current?.focus?.();
    }
  }, [viewer]);

  const project = viewer ? getProject(viewer) : null;
  return (
    <div
      ref={ref}
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label={project?.title ?? "Project"}
      hidden={!project}
      data-lenis-prevent
      onKeyDown={(e) => e.key === "Escape" && closeProject()}
    >
      {project ? (
        <>
          <button className="pill viewer__close" onClick={closeProject}>
            Close
          </button>
          <OpenPost key={project.slug} project={project} onNext={(s) => { openProject(s); ref.current?.scrollTo({ top: 0 }); }} />
        </>
      ) : null}
    </div>
  );
}
