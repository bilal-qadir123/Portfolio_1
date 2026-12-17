"use client";

import { openProject } from "@/components/viewer/ViewerOverlay";

export function OpenSet({ slug, label = "Open the full set", className = "" }: { slug: string; label?: string; className?: string }) {
  return (
    <a
      href={`/work/${slug}/`}
      className={`pill openset ${className}`}
      onClick={(e) => {
        e.preventDefault();
        openProject(slug);
      }}
    >
      {label}
      <span aria-hidden="true">↗</span>
    </a>
  );
}

/** Wrap a work image so clicking it opens the viewer (keyboard accessible). */
export function WorkLink({ slug, children, label, className = "" }: { slug: string; children: React.ReactNode; label: string; className?: string }) {
  return (
    <a
      href={`/work/${slug}/`}
      className={`worklink ${className}`}
      aria-label={label}
      onClick={(e) => {
        e.preventDefault();
        openProject(slug);
      }}
    >
      {children}
    </a>
  );
}
