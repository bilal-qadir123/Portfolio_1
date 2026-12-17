"use client";

// Device tiering (blueprint §6.5). A local heuristic instead of detect-gpu's default,
// which would fetch benchmark data from a third-party CDN at runtime.
//   3 strong desktop · 2 laptops / recent phones · 1 weak · 0 no usable WebGL (DOM fallback)
// Override for testing: ?tier=0..3

export function detectTier(): number {
  const forced = new URLSearchParams(window.location.search).get("tier");
  if (forced !== null && /^[0-3]$/.test(forced)) return Number(forced);
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return 0;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (/swiftshader|llvmpipe|software|basic render|microsoft basic/.test(renderer)) return 0;

    const nav = navigator as Navigator & { deviceMemory?: number };
    const memory = nav.deviceMemory ?? 8;
    const cores = nav.hardwareConcurrency ?? 4;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch) return memory >= 6 && cores >= 6 ? 2 : 1;
    if (/nvidia|geforce|rtx|quadro|radeon rx|radeon pro|apple m\d|apple gpu/.test(renderer)) return 3;
    if (cores <= 2 || memory <= 2) return 1;
    return 2;
  } catch {
    return 0;
  }
}

export const DPR_CAP = [1, 1, 1.5, 1.75];
