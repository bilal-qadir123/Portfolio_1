"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { site } from "@/content/site";
import { useStory } from "@/lib/store";
import { scrollToChapter, scrollToY } from "@/lib/scroll";
import { NavPill } from "./NavPill";
import { GridIndex } from "./GridIndex";
import { chapters } from "@/content/chapters";

/** Persistent UI: wordmark, email shortcut, nav pill, grid index, keyboard shortcuts (§8). */
export function Chrome() {
  const [copied, setCopied] = useState(false);
  const gridOpen = useStory((s) => s.gridOpen);
  const viewer = useStory((s) => s.viewer);
  const set = useStory((s) => s.set);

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
    const saved = localStorage.getItem("thumbstop-theme");
    if (saved === "alter") {
      document.documentElement.dataset.theme = "alter";
      set({ theme: "alter" });
    }
    return () => window.removeEventListener("keydown", onKey);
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
        <button className="chrome__email link" onClick={copyEmail} aria-live="polite">
          {copied ? "Copied ✓" : "Email"}
        </button>
      </header>
      <NavPill onOpen={() => set({ gridOpen: true })} />
      <GridIndex open={gridOpen} onClose={() => set({ gridOpen: false })} />
    </>
  );
}
