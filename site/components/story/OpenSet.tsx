"use client";

import { openProject } from "@/components/viewer/ViewerOverlay";
import { projects } from "@/content/projects";

export function OpenSet({ slug, label = "Open the full set", className = "" }: { slug: string; label?: string; className?: string }) {
  return (
    <a
      href={`/work/${slug}/`}
      className={`pill openset ${className}`}
      onClick={(e) => {
        e.preventDefault();
        openProject(slug, e.currentTarget);
      }}
    >
      {label}
      {/* several "Open the full set" links share a page: name the project for screen readers */}
      <span className="sr-only"> of {projects.find((p) => p.slug === slug)?.title ?? "this project"}</span>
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
      onClick={(e) => {
        e.preventDefault();
        openProject(slug, e.currentTarget);
      }}
    >
      {/* the name reads "Open <project>: <alt text>", so the design itself is described */}
      <span className="sr-only">{label}: </span>
      {children}
    </a>
  );
}
