"use client";

import { create } from "zustand";

export type PillState = "loader" | "sticker" | "nav" | "moon" | "email";
export type Theme = "default" | "alter";
export type MotionMode = "full" | "calm";

type StoryState = {
  ready: boolean; // loader finished
  progress: number; // asset loading 0..1
  chapter: string; // id of chapter in view
  chapterLabel: string;
  journey: number; // 0..1 overall scroll progress
  pill: PillState;
  theme: Theme;
  motion: MotionMode;
  gpuTier: number; // -1 = unknown, 0 = no WebGL
  gridOpen: boolean;
  viewer: string | null; // open project slug
  set: (p: Partial<Omit<StoryState, "set">>) => void;
};

export const useStory = create<StoryState>((set) => ({
  ready: false,
  progress: 0,
  chapter: "hero",
  chapterLabel: "Made you stop",
  journey: 0,
  pill: "loader",
  theme: "default",
  motion: "full",
  gpuTier: -1,
  gridOpen: false,
  viewer: null,
  set: (p) => set(p),
}));

/** Per-frame values that must never trigger React renders (blueprint §5.3). */
export const live = {
  velocity: 0, // normalised 0..1, smoothed
  rawVelocity: 0,
  scroll: 0,
  pointer: { x: 0, y: 0, nx: 0, ny: 0, moved: 0 },
};
