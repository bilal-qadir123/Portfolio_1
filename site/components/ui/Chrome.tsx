"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { site } from "@/content/site";
import { useStory } from "@/lib/store";
import { scrollToChapter, scrollToY } from "@/lib/scroll";
import { NavPill } from "./NavPill";
import { GridIndex } from "./GridIndex";
import { chapters } from "@/content/chapters";
import { setCalm, systemCalm, useClientFlag } from "@/lib/motion";

const calmClass = () => document.documentElement.classList.contains("calm");

/** Persistent UI: wordmark, email shortcut, nav pill, grid index, keyboard shortcuts (§8). */
export function Chrome() {
  const [copied, setCopied] = useState(false);
  const gridOpen = useStory((s) => s.gridOpen);
  const viewer = useStory((s) => s.viewer);
  const set = useStory((s) => s.set);
  const calm = useClientFlag(calmClass);
  const system = useClientFlag(systemCalm);

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(site.contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${site.contact.email}`;
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement;
      if (tgt.closest("input, textarea, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const s = useStory.getState();
      if (e.key === "Escape" && s.gridOpen) return s.set({ gridOpen: false });
      if (s.gridOpen || s.viewer) return;
      const k = e.key.toLowerCase();
      if (k === "g") s.set({ gridOpen: true });
      if (k === "a") {
        const theme = s.theme === "alter" ? "default" : "alter";
        s.set({ theme });
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("thumbstop-theme", theme);
      }
      if (k === "j" || k === "k") {
        const order = chapters.map((c) => c.id);
        const i = order.indexOf(s.chapter);
        const next = order[Math.max(0, Math.min(order.length - 1, i + (k === "j" ? 1 : -1)))];
        scrollToChapter(next);
      }
    };
    window.addEventListener("keydown", onKey);
    // hidden tab (§10.2): the feed pauses while you're away
    let title = document.title;
    const onVis = () => {
      if (document.hidden) {
        title = document.title;
        document.title = "The feed’s paused.";
      } else document.title = title;
    };
    document.addEventListener("visibilitychange", onVis);
    const saved = localStorage.getItem("thumbstop-theme");
    if (saved === "alter") {
      document.documentElement.dataset.theme = "alter";
      set({ theme: "alter" });
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [set]);

  return (
    <>
      <a href="#work-index" className="skip-link pill" onClick={(e) => { e.preventDefault(); set({ gridOpen: true }); }}>
        Skip to work index
      </a>
      <header className="chrome" aria-label="Site" data-hidden={viewer ? "" : undefined}>
        <Link href="/" className="chrome__mark" onClick={(e) => { if (location.pathname === "/") { e.preventDefault(); scrollToY(0); } }}>
          {site.name}
        </Link>
        <div className="chrome__end">
          <button
            className="chrome__calm link"
            aria-pressed={calm || system}
            disabled={system}
            title={system ? "Your device asks for reduced motion" : calm ? "Turn the motion back on" : "Reduce motion across the site"}
            onClick={() => setCalm(!calm, useStory.getState().chapter)}
          >
            <span className="chrome__calm-dot" aria-hidden="true" />
            Calm
          </button>
          <button className="chrome__email link" onClick={copyEmail}>
            {copied ? "Copied ✓" : "Email"}
          </button>
          <span className="sr-only" role="status">{copied ? `Email address copied: ${site.contact.email}` : ""}</span>
        </div>
      </header>
      <NavPill onOpen={() => set({ gridOpen: true })} />
      <GridIndex open={gridOpen} onClose={() => set({ gridOpen: false })} />
    </>
  );
}
