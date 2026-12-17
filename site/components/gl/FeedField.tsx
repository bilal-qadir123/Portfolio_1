"use client";

// FeedField (blueprint §6.2): the nameless, still-loading feed.
// One InstancedBufferGeometry → one draw call for every card. Per instance: column, depth,
// base position in its column's loop, size (the work's own aspect), atlas slot and a seed.
// The cursor is a "load lens": inside it the grey skeletons resolve into her real work.

import "./colour";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { atlas, media } from "@/content/projects";
import { feed, feedOpacity, STACK_SELECTOR } from "@/lib/feed";
import { live } from "@/lib/store";
import { isCalm } from "@/lib/motion";

const vert = /* glsl */ `
attribute float aCol;
attribute float aDepth;
attribute float aBaseY;
attribute float aLoop;
attribute vec2 aSize;
attribute float aSlot;
attribute float aSeed;

uniform float uOffset;
uniform float uVel;
uniform float uRush;
uniform float uCols;
uniform float uPitch;
uniform vec2 uParallax;
uniform float uConverge;
uniform vec4 uTarget;   // stack centre (x, y, y-up) and card width, height

varying vec2 vUv;
varying float vT;
varying vec2 vSize;
varying vec2 vBase;
varying vec2 vScreen;
varying float vSlot;
varying float vSeed;
varying float vDepth;

void main() {
  float f = 1.0 - aDepth * 0.16;                       // far columns drift slower
  float x = (aCol - (uCols - 1.0) * 0.5) * uPitch;
  float y = mod(aBaseY + uOffset * f, aLoop) - aLoop * 0.5;
  float stretch = 1.0 + 0.35 * uVel + 0.9 * uRush;     // velocity streak
  vec2 size = aSize * vec2(1.0, stretch);
  vec2 centre = vec2(x, y) - uParallax * (4.0 + aDepth * 4.0);

  // convergence: each card leaves the feed at its own moment and arcs onto the stack
  // only the columns on the stack's side take part, so no card ever crosses the copy
  float joins = step(uCols - 2.5, aCol) * step(4.5, uCols); // desktop: mobile stacks the copy above the stack
  float t = clamp((uConverge - aSeed * 0.6) / 0.4, 0.0, 1.0) * joins;
  float e = t * t * (3.0 - 2.0 * t);
  vec2 dest = uTarget.xy;
  vec2 arc = vec2(0.0, sin(e * 3.14159) * (50.0 + aSeed * 90.0));
  centre = mix(centre, dest, e) + arc * step(0.0001, uConverge);
  float fit = min(uTarget.z / aSize.x, uTarget.w / aSize.y);
  // shrink early, so a card in flight is small by the time it crosses the text
  size = mix(size, aSize * fit, smoothstep(0.0, 0.4, t));
  float ang = e * (aSeed - 0.5) * 0.16;
  vec2 q = position.xy * size;
  q = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * q;
  vec2 p = q + centre;
  vT = t;
  vUv = uv;
  vSize = size;
  vBase = aSize;
  vScreen = p;
  vSlot = aSlot;
  vSeed = aSeed;
  vDepth = aDepth;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, -aDepth, 1.0);
}
`;

const frag = /* glsl */ `
precision highp float;
uniform sampler2D uAtlas;
uniform float uAtlasReady;
uniform float uGrid;
uniform float uTime;
uniform float uOpacity;
uniform float uLensR;
uniform float uLensAmt;
uniform vec2 uPointer;
uniform vec2 uView;
uniform vec3 uTintA;
uniform vec3 uTintB;

varying vec2 vUv;
varying vec2 vSize;
varying vec2 vBase;
varying vec2 vScreen;
varying float vSlot;
varying float vSeed;
varying float vDepth;
varying float vT;
uniform float uConvergeOn;

float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = (vUv - 0.5) * vSize;
  float d = sdRound(p, vSize * 0.5, 6.0);
  float a = 1.0 - smoothstep(-1.0, 0.5, d);
  if (a <= 0.001) discard;

  // the classic left→right skeleton shimmer, travelling across the whole screen
  float band = fract((vScreen.x + vScreen.y * 0.3) / (uView.x * 1.4) - uTime * 0.5);
  float sh = smoothstep(0.0, 0.16, band) * (1.0 - smoothstep(0.16, 0.34, band));
  vec3 skel = mix(uTintA, uTintB, sh);

  // where you look, the feed loads
  float dist = length(vScreen - uPointer);
  float lens = (1.0 - smoothstep(uLensR * 0.45, uLensR, dist)) * uLensAmt * uAtlasReady;

  // cover-fit the card's own aspect into the square atlas cell
  float aspect = vBase.x / vBase.y;
  vec2 uc = vUv - 0.5;
  if (aspect > 1.0) uc.y /= aspect; else uc.x *= aspect;
  uc += 0.5;
  vec2 cell = vec2(mod(vSlot, uGrid), floor(vSlot / uGrid));
  vec2 tuv = vec2((cell.x + uc.x) / uGrid, 1.0 - (cell.y + 1.0 - uc.y) / uGrid);
  vec3 img = texture2D(uAtlas, tuv).rgb;

  // a converging card loads as it flies, then melts into the stack's own card
  float load = max(lens, smoothstep(0.15, 0.55, vT) * uAtlasReady);
  vec3 col = mix(skel, img, load);
  float flying = uConvergeOn * smoothstep(0.0, 0.12, vT) * (1.0 - smoothstep(0.82, 1.0, vT)) * 0.92;
  float alpha = a * max(uOpacity * (1.0 - vDepth * 0.2) * mix(1.0, 2.6, lens) * (1.0 - step(0.999, vT)), flying);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

// skeleton tints: morning mint and the cocoa of the Breath rush
const MINT_A = new THREE.Color("#c9d6d1");
const MINT_B = new THREE.Color("#e8f1ee");
const COCOA_A = new THREE.Color("#5a3622");
const COCOA_B = new THREE.Color("#7a5038");

/** Deterministic PRNG so the feed is the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function layout(width: number, height: number) {
  const mobile = width < 768;
  const cols = mobile ? 3 : 5;
  const gap = mobile ? 10 : 18;
  // R3F reports 0×0 before the first measure: never let a card size reach ≤ 0 (the loop below would never end)
  const colW = Math.max(60, Math.min(mobile ? 150 : 300, (width - gap * (cols + 1)) / cols));
  const ratios = atlas.slots.map((k: string) => {
    const m = media[k];
    return m ? Math.min(16 / 9, Math.max(9 / 16, m.width / m.height)) : 4 / 5;
  });
  const rand = rng(7);
  const target = Math.min(Math.max(height, 400) * 2 + 600, 6000); // each column loop is taller than two viewports
  const rows: { col: number; depth: number; y: number; w: number; h: number; slot: number; seed: number }[] = [];
  const loops: number[] = [];
  const centre = (cols - 1) / 2;
  for (let c = 0; c < cols; c++) {
    const depth = Math.min(2, Math.abs(c - centre)); // centre column in front
    let y = rand() * 200;
    const start = rows.length;
    while (y < target) {
      const slot = Math.floor(rand() * atlas.count);
      const h = Math.max(40, colW / (ratios[slot] || 0.8));
      rows.push({ col: c, depth, y: y + h / 2, w: colW, h, slot, seed: rand() });
      y += h + gap;
    }
    for (let i = start; i < rows.length; i++) loops[i] = y;
  }
  return { rows, loops, cols, pitch: colW + gap, mobile };
}

export function FeedField({ tier }: { tier: number }) {
  const size = useThree((s) => s.size);
  const mat = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const { rows, loops } = layout(size.width, size.height);
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    g.index = base.index;
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("uv", base.getAttribute("uv"));
    const n = rows.length;
    const f = (k: number) => new Float32Array(n * k);
    const aCol = f(1), aDepth = f(1), aBaseY = f(1), aLoop = f(1), aSize = f(2), aSlot = f(1), aSeed = f(1);
    rows.forEach((r, i) => {
      aCol[i] = r.col;
      aDepth[i] = r.depth;
      aBaseY[i] = r.y;
      aLoop[i] = loops[i];
      aSize[i * 2] = r.w;
      aSize[i * 2 + 1] = r.h;
      aSlot[i] = r.slot;
      aSeed[i] = r.seed;
    });
    const set = (name: string, arr: Float32Array, k: number) => g.setAttribute(name, new THREE.InstancedBufferAttribute(arr, k));
    set("aCol", aCol, 1);
    set("aDepth", aDepth, 1);
    set("aBaseY", aBaseY, 1);
    set("aLoop", aLoop, 1);
    set("aSize", aSize, 2);
    set("aSlot", aSlot, 1);
    set("aSeed", aSeed, 1);
    g.instanceCount = n;
    return g;
  }, [size.width, size.height]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const { cols, pitch, mobile } = useMemo(() => layout(size.width, size.height), [size.width, size.height]);

  const uniforms = useMemo(
    () => ({
      uAtlas: { value: null as THREE.Texture | null },
      uAtlasReady: { value: 0 },
      uGrid: { value: atlas.grid as number },
      uTime: { value: 0 },
      uOffset: { value: 0 },
      uVel: { value: 0 },
      uRush: { value: 0 },
      uCols: { value: 5 },
      uPitch: { value: 300 },
      uParallax: { value: new THREE.Vector2() },
      uOpacity: { value: 0 },
      uLensR: { value: 220 },
      uLensAmt: { value: 0 },
      uPointer: { value: new THREE.Vector2(-1e5, -1e5) },
      uView: { value: new THREE.Vector2(1, 1) },
      uTintA: { value: MINT_A.clone() },
      uTintB: { value: MINT_B.clone() },
      uConverge: { value: 0 },
      uConvergeOn: { value: 0 },
      uTarget: { value: new THREE.Vector4(0, 0, 200, 250) },
    }),
    [],
  );

  // the atlas: full size on strong GPUs, half size elsewhere (texture memory budget §13.1)
  useEffect(() => {
    let tex: THREE.Texture | null = null;
    let cancelled = false;
    new THREE.TextureLoader().load(tier >= 3 ? "/media/feed-atlas.webp" : "/media/feed-atlas-2048.webp", (t) => {
      if (cancelled) return t.dispose();
      t.colorSpace = THREE.NoColorSpace; // shader works in display values, like the CSS around it
      t.anisotropy = 4;
      tex = t;
      const m = mat.current;
      if (m) {
        m.uniforms.uAtlas.value = t;
        m.uniforms.uAtlasReady.value = 1;
      }
    });
    return () => {
      cancelled = true;
      tex?.dispose();
    };
  }, [tier]);

  const state = useRef({ offset: 0, lastScroll: -1, lensAmt: 0, px: 0, py: 0, wave: 0 });
  const calm = useMemo(() => isCalm(), []);

  useFrame((_, dt) => {
    if (!mat.current) return;
    const u = mat.current.uniforms;
    const s = state.current;
    const w = size.width;
    const h = size.height;
    const step = Math.min(dt, 0.05);

    // drift: slow auto-scroll + the page's own scroll + rush
    const scroll = live.scroll;
    const dScroll = s.lastScroll < 0 ? 0 : scroll - s.lastScroll;
    s.lastScroll = scroll;
    // tier 1 keeps a static field: it still drifts with the page, but never rushes or stretches (§6.5)
    const rush = tier >= 2 ? feed.rush : 0;
    if (!calm) s.offset += (40 + rush * 3200) * step + dScroll * 0.6;
    u.uOffset.value = s.offset;
    u.uVel.value = calm ? 0 : live.velocity;
    u.uRush.value = calm ? 0 : rush;
    u.uTime.value += calm ? 0 : step;
    u.uCols.value = cols;
    u.uPitch.value = pitch;
    u.uView.value.set(w, h);

    // tint follows whichever channel dominates
    const cocoa = feed.breath > feed.hero * feed.ready ? 1 : 0;
    u.uTintA.value.copy(MINT_A).lerp(COCOA_A, cocoa);
    u.uTintB.value.copy(MINT_B).lerp(COCOA_B, cocoa);
    u.uOpacity.value = feedOpacity();

    // convergence target: the DOM stack (read only while converging)
    const conv = calm ? 0 : feed.converge;
    u.uConverge.value = conv;
    u.uConvergeOn.value = conv > 0.001 && conv < 0.999 ? 1 : 0;
    if (u.uConvergeOn.value) {
      const el = document.querySelector<HTMLElement>(STACK_SELECTOR);
      if (el) {
        const r = el.getBoundingClientRect();
        u.uTarget.value.set(r.left + r.width / 2 - w / 2, h / 2 - (r.top + r.height / 2), r.width, r.height);
      }
    }

    // pointer → centred pixel space (y up)
    const pointerKnown = live.pointer.moved > 0 && !mobile;
    let tx = live.pointer.x - w / 2;
    let ty = h / 2 - live.pointer.y;
    if (mobile) {
      // touch: an automatic diagonal "loading wave" every 6 s
      s.wave = (s.wave + step) % 6;
      const k = s.wave / 2.4; // 2.4 s sweep, then rest
      tx = k <= 1 ? -w / 2 + k * w : -1e5;
      ty = k <= 1 ? h / 2 - k * h : -1e5;
    }
    s.px += (tx - s.px) * 0.25;
    s.py += (ty - s.py) * 0.25;
    u.uPointer.value.set(mobile ? tx : s.px, mobile ? ty : s.py);
    const lensTarget = (pointerKnown || mobile) && cocoa === 0 ? feed.lens : 0;
    // 180 ms in, 400 ms out
    s.lensAmt += (lensTarget - s.lensAmt) * Math.min(1, step / (lensTarget > s.lensAmt ? 0.18 : 0.4));
    u.uLensAmt.value = s.lensAmt;
    u.uLensR.value = mobile ? 160 : 220;
    u.uParallax.value.set(calm || mobile ? 0 : live.pointer.nx, calm || mobile ? 0 : live.pointer.ny);
  });

  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={-1}>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

