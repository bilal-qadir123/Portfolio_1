"use client";

// Decides whether the WebGL layer exists at all. Tier 0 (no WebGL, software rendering,
// context lost) keeps the complete DOM story — the GL chunk is never even downloaded.

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useStory } from "@/lib/store";
import { detectTier } from "@/lib/gpu";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

export function GLRoot() {
  const tier = useStory((s) => s.gpuTier);
  useEffect(() => {
    const t = detectTier();
    useStory.getState().set({ gpuTier: t });
    document.documentElement.dataset.gl = t > 0 ? "on" : "off";
    document.documentElement.dataset.tier = String(t);
  }, []);
  useEffect(() => {
    if (tier === 0) document.documentElement.dataset.gl = "off";
  }, [tier]);
  return tier > 0 ? <Scene tier={tier} /> : null;
}
