"use client";

// The Pour (blueprint §3.2 / §6.2): an art-directed 2D SDF liquid — not a fluid simulation.
// A stream that fills a rising pool, then curtains that fall with drips and drain off each poster.
// Surface normals come from the distance field itself → glossy, viscous highlights.

import "./colour";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { liquid, LIQUID_COLORS } from "@/lib/liquid";
import { live } from "@/lib/store";

const vert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const frag = /* glsl */ `
precision highp float;
uniform vec2 uView;
uniform float uTime;
uniform float uTop;
uniform float uBottom;
uniform float uRise;
uniform float uStream;
uniform vec3 uColor;
uniform vec2 uPointer;
uniform float uPVel;
varying vec2 vUv;

float hash(float n) { return fract(sin(n) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }

// edges bend away from a moving pointer (the wake)
float wake(float x, float edgeY) {
  float dx = x - uPointer.x;
  float dy = edgeY - uPointer.y;
  return uPVel * 46.0 * exp(-(dx * dx) / (2.0 * 90.0 * 90.0)) * exp(-(dy * dy) / (2.0 * 160.0 * 160.0));
}

// drips hanging under a falling curtain: long, round-tipped, slowly stretching
float drips(float x) {
  float cw = 74.0;
  float id = floor(x / cw);
  float u = (fract(x / cw) - 0.5) * 2.0;
  float len = pow(hash(id * 7.13 + 1.0), 2.2) * uView.y * 0.16 * (0.8 + 0.2 * sin(uTime * 0.7 + id * 1.7));
  float w = 0.18 + 0.22 * hash(id * 3.1 + 2.0);
  float prof = pow(max(0.0, 1.0 - (u * u) / (w * w)), 0.32);
  return len * prof + 12.0 * (1.0 - abs(u)) * hash(id * 1.3);
}

float bottomEdge(float x) { return uBottom + drips(x) + wake(x, uBottom); }
float topEdge(float x) { return uTop + 9.0 * sin(x * 0.011 + uTime * 1.2) + 6.0 * noise(x * 0.02 + uTime) - wake(x, uTop); }
float poolEdge(float x) {
  float base = uView.y * (1.0 - uRise);
  // the stream lands in the middle: a small mound where it hits
  float mound = uStream * 26.0 * exp(-pow((x - uView.x * 0.5) / 70.0, 2.0));
  return base - mound + 10.0 * sin(x * 0.01 - uTime * 2.0) + 6.0 * noise(x * 0.03 + uTime * 1.5) - wake(x, base);
}

// signed "inside" distance at a point (positive = liquid)
float field(vec2 p) {
  float dCurtain = min(p.y - topEdge(p.x), bottomEdge(p.x) - p.y);
  float dPool = uRise > 0.0 ? p.y - poolEdge(p.x) : -1e4;
  float cx = uView.x * 0.5 + 14.0 * sin(p.y * 0.008 - uTime * 3.0);
  float r = uStream * (26.0 + 8.0 * noise(p.y * 0.02 - uTime * 5.0)) * (0.8 + 0.2 * p.y / uView.y);
  float dStream = uStream > 0.001 ? r - abs(p.x - cx) : -1e4;
  return max(dCurtain, max(dPool, dStream));
}

void main() {
  vec2 p = vec2(vUv.x * uView.x, (1.0 - vUv.y) * uView.y); // px, y down
  float d = field(p);
  // soft contact shadow cast down-right onto the wall: definition even on a same-colour page
  float ds = field(p - vec2(10.0, 18.0));
  float shadow = smoothstep(-26.0, 6.0, ds) * 0.32;
  float aa = fwidth(d) + 0.0001;
  float alpha = smoothstep(-aa, aa, d);
  if (alpha <= 0.0 && shadow <= 0.002) discard;

  // rounded, viscous edge: height rises within ~22px of the edge → normal from the field's gradient
  vec2 g = vec2(dFdx(d), dFdy(d));
  float glen = length(g);
  g = glen > 0.0 ? g / glen : vec2(0.0);
  float k = exp(-max(d, 0.0) / 22.0);
  vec3 n = normalize(vec3(-g * k * 1.6, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.65, 0.62));   // key light from the upper left (y down)
  vec3 V = vec3(0.0, 0.0, 1.0);
  float diff = 0.86 + 0.14 * dot(n, L);
  float spec = pow(max(dot(reflect(-L, n), V), 0.0), 36.0);
  // a broad, slow sheen travelling across the body
  float sheen = 0.05 * smoothstep(0.35, 0.5, sin((p.x * 0.6 + p.y) / uView.x * 3.0 - uTime * 0.6) * 0.5 + 0.5);
  float lum = dot(uColor, vec3(0.299, 0.587, 0.114));
  vec3 col = uColor * diff + (spec * (0.55 - 0.25 * lum) + sheen) * vec3(1.0, 0.96, 0.9);
  // darker core away from the edge gives the liquid thickness; a bright meniscus rides the edge
  col *= mix(0.9, 1.04, k);
  col += vec3(1.0, 0.95, 0.88) * smoothstep(5.0, 1.0, d) * 0.16;
  // composite liquid over its own shadow (straight alpha)
  float a = alpha + shadow * (1.0 - alpha);
  vec3 c = (col * alpha) / max(a, 1e-4);
  gl_FragColor = vec4(c, a);
}
`;

const tmp = new THREE.Color();

export function Liquid() {
  const size = useThree((s) => s.size);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const st = useRef({ lx: 0, ly: 0, pvel: 0, time: 0 });

  const uniforms = useMemo(
    () => ({
      uView: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uTop: { value: 0 },
      uBottom: { value: 0 },
      uRise: { value: 0 },
      uStream: { value: 0 },
      uColor: { value: new THREE.Color(LIQUID_COLORS[0]) },
      uPointer: { value: new THREE.Vector2(-1e5, -1e5) },
      uPVel: { value: 0 },
    }),
    [],
  );

  useFrame((_, dt) => {
    const m = mesh.current;
    const u = mat.current?.uniforms;
    if (!m || !u) return;
    m.visible = liquid.active > 0;
    if (!m.visible) return;
    const s = st.current;
    const w = size.width;
    const h = size.height;
    s.time += Math.min(dt, 0.05);
    u.uTime.value = s.time;
    u.uView.value.set(w, h);
    // same geometry as the DOM curtain: 110% tall, translated by y% of its own height
    const ch = h * 1.1;
    // above the screen the curtain is lifted further, so its longest drips never peek in at rest
    const top = (liquid.y / 100) * ch - (liquid.y < 0 ? 0.25 * h * (-liquid.y / 110) : 0);
    u.uTop.value = top;
    u.uBottom.value = top + ch;
    u.uRise.value = liquid.rise;
    u.uStream.value = liquid.stream;
    tmp.set(LIQUID_COLORS[Math.max(0, Math.min(LIQUID_COLORS.length - 1, Math.round(liquid.ci)))]);
    u.uColor.value.copy(tmp);
    // pointer wake: speed of the pointer, decaying
    const { x, y } = live.pointer;
    const v = Math.min(1, Math.hypot(x - s.lx, y - s.ly) / 30);
    s.lx = x;
    s.ly = y;
    s.pvel = Math.max(v, s.pvel * 0.92);
    u.uPVel.value = s.pvel;
    u.uPointer.value.set(x, y);
  });

  return (
    <mesh ref={mesh} position={[0, 0, 5]} frustumCulled={false} renderOrder={2} visible={false}>
      <planeGeometry args={[size.width, size.height]} />
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthTest={false} depthWrite={false} />
    </mesh>
  );
}
