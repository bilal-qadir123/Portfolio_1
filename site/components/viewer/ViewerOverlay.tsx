"use client";

import { useEffect, useRef } from "react";
import { getProject } from "@/content/projects";
import { useStory } from "@/lib/store";
import { getLenis, scrollToChapter } from "@/lib/scroll";
import { gsap, isCalm, ScrollTrigger } from "@/lib/motion";
import { OpenPost } from "./OpenPost";

/**
 * Opens a project over the story without leaving it. The URL becomes /work/<slug>/
 * (pre-rendered for direct visits); back / Esc / close return to the exact spot (§7.2).
 * Static export can't use intercepting routes, so this is done with the History API:
 * the page underneath never scrolls while the viewer is open, so its position is kept as is.
 */

/** the image the viewer was opened from: the shared element of the entry / exit Flip */
let origin: { slug: string; el: HTMLElement } | null = null;

const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
};

/** the work image to Flip from: the clicked image, or the first one on screen in the same chapter */
function findOrigin(from?: Element | null): HTMLElement | null {
  if (!from) return null;
  const own = from.matches("img") ? from : from.querySelector("img");
  if (own && visible(own)) return own as HTMLElement;
  const chapter = from.closest("[data-chapter]");
  const imgs = chapter ? Array.from(chapter.querySelectorAll<HTMLElement>(".worklink img, picture img")) : [];
  return imgs.find(visible) ?? null;
}

export function openProject(slug: string, from?: Element | null) {
  const s = useStory.getState();
  if (s.viewer === slug) return;
  const url = `/work/${slug}/`;
  if (s.viewer) {
    history.replaceState({ viewer: slug }, "", url);
    origin = null; // moving between projects: there is no image in the story to return to
  } else {
    history.pushState({ viewer: slug, scroll: window.scrollY }, "", url);
    const el = findOrigin(from);
    origin = el ? { slug, el } : null;
  }
  s.set({ viewer: slug });
}
export function closeProject() {
  if (useStory.getState().viewer) history.back();
}

/** a fixed-position stand-in for the shared element, drawn above everything during the Flip */
function ghost(src: string, r: DOMRect) {
  const g = document.createElement("img");
  g.src = src;
  g.alt = "";
  g.className = "viewer-ghost";
  Object.assign(g.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.appendChild(g);
  return g;
}
/** the image's drawn box inside its element (object-fit: contain) */
function contentRect(img: HTMLImageElement) {
  const r = img.getBoundingClientRect();
  const iw = img.naturalWidth || Number(img.getAttribute("width")) || r.width;
  const ih = img.naturalHeight || Number(img.getAttribute("height")) || r.height;
  const s = Math.min(r.width / iw, r.height / ih);
  const w = iw * s;
  const h = ih * s;
  return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
}

const firstMedia = (root: HTMLElement) => root.querySelector<HTMLImageElement>(".op__stage img");

export function ViewerOverlay() {
  const viewer = useStory((s) => s.viewer);
  const ready = useStory((s) => s.ready);
  const set = useStory((s) => s.set);
  const ref = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const closing = useRef(false);

  // back / Esc / close: reverse Flip to the exact origin, then unmount
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const slug = (e.state && e.state.viewer) || null;
      const el = ref.current;
      const cur = useStory.getState().viewer;
      if (slug || !cur || !el || closing.current) return set({ viewer: slug });
      const target = firstMedia(el);
      const o = origin && origin.slug === cur && origin.el.isConnected ? origin.el : null;
      if (isCalm() || !o || !target || !visible(target)) {
        if (isCalm()) return set({ viewer: null });
        closing.current = true;
        gsap.to(el, { opacity: 0, duration: 0.3, ease: "power2.in", onComplete: () => { closing.current = false; set({ viewer: null }); } });
        return;
      }
      closing.current = true;
      const g = ghost(target.currentSrc || target.src, contentRect(target));
      target.style.visibility = "hidden";
      const to = contentRect(o as HTMLImageElement);
      o.style.visibility = "hidden";
      gsap.timeline({
        onComplete: () => {
          g.remove();
          o.style.visibility = "";
          closing.current = false;
          set({ viewer: null });
        },
      })
        .to(el, { opacity: 0, duration: 0.45, ease: "power2.inOut" }, 0)
        .to(g, { left: to.left, top: to.top, width: to.width, height: to.height, duration: 0.6, ease: "expo.inOut" }, 0);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [set]);

  // opening: shared-element Flip from the story into the viewer's first media
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const lenis = getLenis();
    if (!viewer) {
      lenis?.start();
      document.documentElement.classList.remove("viewer-open");
      gsap.set(el, { clearProps: "opacity,clipPath" });
      lastFocus.current?.focus?.({ preventScroll: true });
      return;
    }
    if (!document.documentElement.classList.contains("viewer-open")) lastFocus.current = document.activeElement as HTMLElement;
    lenis?.stop();
    document.documentElement.classList.add("viewer-open");
    el.scrollTop = 0;
    el.querySelector<HTMLElement>(".viewer__close")?.focus({ preventScroll: true });
    if (isCalm()) return;

    const rail = el.querySelectorAll<HTMLElement>(".op__rail > *");
    const o = origin && origin.slug === viewer ? origin.el : null;
    const target = firstMedia(el);
    const tl = gsap.timeline();
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0)
      .fromTo(rail, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: "expo.out", clearProps: "transform,opacity" }, 0.15);
    if (o && target && visible(o)) {
      const from = contentRect(o as HTMLImageElement);
      const g = ghost((o as HTMLImageElement).currentSrc || (o as HTMLImageElement).src, from);
      target.style.visibility = "hidden";
      const to = contentRect(target);
      tl.to(g, { left: to.left, top: to.top, width: to.width, height: to.height, duration: 0.7, ease: "expo.out" }, 0)
        .add(() => {
          target.style.visibility = "";
          g.remove();
        });
    } else if (!o) {
      tl.fromTo(el, { clipPath: "inset(12% 20% 12% 20% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 0.7, ease: "expo.out" }, 0);
    }
    return () => {
      tl.progress(1).kill();
      document.querySelectorAll(".viewer-ghost").forEach((g) => g.remove());
    };
  }, [viewer]);

  // "Enter the story" from a deep link lands on that project's chapter (/#<chapter>)
  useEffect(() => {
    if (!ready || !location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    if (!document.querySelector(`[data-chapter="${CSS.escape(id)}"]`)) return;
    ScrollTrigger.refresh();
    requestAnimationFrame(() => scrollToChapter(id, true));
  }, [ready]);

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
      onKeyDown={(e) => {
        if (e.key === "Escape") closeProject();
        // keep keyboard focus inside the dialog
        if (e.key === "Tab" && ref.current) {
          const f = Array.from(ref.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]')).filter((n) => n.offsetParent !== null);
          if (!f.length) return;
          const first = f[0];
          const last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }}
    >
      {project ? (
        <>
          <button className="pill viewer__close" onClick={closeProject}>
            Close
          </button>
          <OpenPost
            key={project.slug}
            project={project}
            scroller={() => ref.current}
            onNext={(s) => {
              openProject(s);
              ref.current?.scrollTo({ top: 0 });
            }}
          />
        </>
      ) : null}
    </div>
  );
}
