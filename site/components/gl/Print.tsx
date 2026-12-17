"use client";

// Halftone → stars (blueprint §3.2, Alter Ego exit): one shader, one seeded dot grid.
// The riso print's screen of night-ink dots grows over the collage until the page is ink; then
// ~2% of the dots — the same cells, same seed — brighten and shrink to points of light and
// twinkle, while every other dot lifts away. The night sky is made out of the print.

import "./colour";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { print, printVisible } from "@/lib/print";

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const frag = /* glsl */ `
precision highp float;
uniform vec2 uView;
uniform float uTime;
uniform float uHalftone;
uniform float uStars;
uniform float uFade;
varying vec2 vUv;

const float CELL = 22.0;
const vec3 INK = vec3(0.055, 0.082, 0.188);   // #0E1530 night ink
const vec3 STAR = vec3(1.0, 0.965, 0.855);    // #FFF6DA, the DOM starfield's colour

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 p = vec2(vUv.x * uView.x, (1.0 - vUv.y) * uView.y);
  // print screens are angled: a 45° grid
  vec2 r = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p / CELL;
  vec2 id = floor(r);
  vec2 f = fract(r) - 0.5;
  float seed = hash(id);
  float d = length(f) * CELL;                    // distance to the dot centre, px
  float aa = 0.75;

  // dots grow unevenly, like ink spreading from the lower left, until they overlap into a solid
  float lag = clamp(1.0 - (vUv.x * 0.5 + (1.0 - vUv.y) * 0.5), 0.0, 1.0) * 0.35 + seed * 0.08;
  float grow = clamp((uHalftone * 1.45 - lag) / 1.0, 0.0, 1.0);
  float rad = grow * CELL * 0.74;                // 0.74·cell covers the cell's corners
  float dot = 1.0 - smoothstep(rad - aa, rad + aa, d);

  bool isStar = seed < 0.022;
  float lift = smoothstep(0.7, 1.0, uStars);    // the ink lifts away
  float ink = dot * (1.0 - lift);

  vec3 col = INK;
  float a = ink;
  if (isStar) {
    // the star cell keeps its dot, which brightens and condenses into a point
    float s = smoothstep(0.0, 0.3, uStars);
    float tw = 0.6 + 0.4 * sin(uTime * (0.7 + seed * 40.0) + seed * 300.0);
    float core = mix(rad, 1.1 + seed * 40.0, s);   // 1.1–2px points
    float star = (1.0 - smoothstep(core - aa, core + aa, d)) * s;
    float glow = exp(-d / (1.5 + core)) * 0.28 * s;
    float light = clamp(star + glow, 0.0, 1.0) * mix(1.0, tw, s) * (1.0 - uFade);
    col = mix(INK, STAR, light);
    a = max(ink, light);
  }
  gl_FragColor = vec4(col, a);
}
`;

export function Print() {
  const size = useThree((s) => s.size);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uView: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uHalftone: { value: 0 },
      uStars: { value: 0 },
      uFade: { value: 0 },
    }),
    [],
  );

  useFrame((_, dt) => {
    const m = mesh.current;
    const u = mat.current?.uniforms;
    if (!m || !u) return;
    m.visible = printVisible();
    if (!m.visible) return;
    u.uView.value.set(size.width, size.height);
    u.uTime.value += Math.min(dt, 0.05);
    u.uHalftone.value = print.halftone;
    u.uStars.value = print.stars;
    u.uFade.value = print.fade;
  });

  return (
    <mesh ref={mesh} position={[0, 0, 8]} frustumCulled={false} renderOrder={8} visible={false}>
      <planeGeometry args={[size.width, size.height]} />
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthTest={false} depthWrite={false} />
    </mesh>
  );
}
