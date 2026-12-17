// Shared control surface for the Moonwalk book (no React). The Moonwalk timeline tweens these
// in step with the DOM book; the GL book reads them every frame.

export const book = {
  /** 1 while the Moonwalk chapter is pinned */
  active: 0,
  /** vertical offset in vh (DOM semantics: + is down) */
  y: -105,
  /** forward tilt, degrees */
  tilt: 30,
  /** front cover: 0 closed → 1 open (−170°) */
  open: 0,
  /** 0 front → 1 back (rotateY 180°) */
  turn: 0,
};
