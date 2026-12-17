// Shared control surface for the Pour's liquid (no React). The Pour timeline tweens these;
// the GL Liquid reads them every frame, and the DOM curtain fallback mirrors them.

/** each poster's own liquid, then the cooling into velvet */
export const LIQUID_COLORS = ["#582F16", "#C8754E", "#C58A55", "#C9D8B6", "#F4C9CF", "#5D0B14"];

export const liquid = {
  /** 1 while the Pour chapter is pinned */
  active: 0,
  /** curtain position in the DOM curtain's yPercent: -110 above · 0 covering · 110 drained below */
  y: -110,
  /** first pour: pool level rising from the bottom (0..1.1) */
  rise: 0,
  /** first pour: the falling stream (0..1) */
  stream: 0,
  /** index into LIQUID_COLORS */
  ci: 0,
};
