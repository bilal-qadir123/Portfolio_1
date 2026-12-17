import { media } from "@/content/projects";
import type { CSSProperties } from "react";

type Props = {
  k: string; // manifest key "<group>/<slug>"
  alt: string;
  sizes?: string;
  className?: string;
  style?: CSSProperties;
  priority?: boolean;
  /** register this image with the WebGL layer (data attribute read by GLImageLayer) */
  gl?: boolean;
};

/** Responsive AVIF/WebP picture with intrinsic ratio (no layout shift). */
export function Picture({ k, alt, sizes = "(min-width: 1024px) 40vw, 90vw", className, style, priority, gl }: Props) {
  const m = media[k];
  if (!m) {
    if (process.env.NODE_ENV !== "production") console.warn(`Missing media key ${k}`);
    return null;
  }
  const set = (ext: string) => m.variants.map((w) => `${m.src}-${w}.${ext} ${w}w`).join(", ");
  const largest = m.variants[m.variants.length - 1];
  return (
    <picture className={className} style={{ aspectRatio: `${m.width} / ${m.height}`, ...style }}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src={`${m.src}-${largest}.webp`}
        alt={alt}
        width={m.width}
        height={m.height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : undefined}
        data-gl={gl ? k : undefined}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </picture>
  );
}

export const ratioOf = (k: string) => {
  const m = media[k];
  return m ? m.width / m.height : 1;
};
