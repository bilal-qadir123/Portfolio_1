// Shared, mutable control surface for the FeedField (no React).
// Chapters tween these numbers from their GSAP timelines; the GL layer reads them each frame.
// Visibility is a max over "channels" so independent chapters never fight over one value.

export const feed = {
  /** 0..1 — set once the loader has braked */
  ready: 0,
  /** hero channel: background field opacity (scrubbed out as the hero leaves) */
  hero: 0,
  /** breath channel: cocoa-tinted rush between "Selected work" and REMAX */
  breath: 0,
  /** extra speed + stretch, 0..1 (rush moments) */
  rush: 0,
  /** cursor load-lens strength, 0..1 */
  lens: 1,
  /** Hello: the feed's cards fly into the "500+ designs" stack, 0..1 (staggered per card) */
  converge: 0,
};

/** where the cards converge to: the stack's viewport rect, read from the DOM while converging */
export const STACK_SELECTOR = ".hello .stack";

export function feedOpacity() {
  // while converging, the feed is faintly present so the flying cards come out of something
  const conv = feed.converge > 0.001 && feed.converge < 0.999 ? 0.04 + 0.12 * Math.sin(Math.PI * feed.converge) : 0;
  return Math.max(feed.hero * feed.ready, feed.breath, conv);
}
