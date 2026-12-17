"use client";

// Velvet (blueprint §3.2 / §6.2): a fabric surface of slow folds with velvet sheen — brighter where
// the cloth turns away from you — lit by one warm key light that follows the pointer. Drawn behind
// the DOM; its base colour is the page's own light arc (the --from/--to/--t variables), so it is
// always the same red → green the rest of the chapter uses.

import "./colour";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { velvet } from "@/lib/velvet";
import { live } from "@/lib/store";

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const frag = /* glsl */ `
precision highp float;
uniform vec2 uView;
uniform float uTime;
uniform float uAmount;
uniform float uWarm;
uniform vec3 uBase;
uniform vec2 uLight;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); // quintic: no curvature seam at cell edges
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

// two octaves of folds + a little crumple, breathing very slowly
float height(vec2 uv) {
  float t = uTime;
  // rotated domains, drifting along different axes, so cell edges never line up
  float n1 = noise(mat2(0.8, -0.6, 0.6, 0.8) * uv * 1.3 + vec2(t * 0.03, t * 0.011));
  float n2 = noise(mat2(0.6, 0.8, -0.8, 0.6) * uv * 2.1 + vec2(7.0 - t * 0.008, 3.0 + t * 0.02));
  float h = 0.55 * sin(uv.x * 3.1 + uv.y * 1.3 + n1 * 2.6 + t * 0.12)
          + 0.30 * sin(-uv.x * 1.7 + uv.y * 4.1 + n2 * 2.0 + t * 0.09)
          + 0.06 * noise(mat2(0.96, 0.28, -0.28, 0.96) * uv * 7.0 + vec2(t * 0.04, -t * 0.013));
  return h * uAmount;
}

void main() {
  vec2 p = vec2(vUv.x * uView.x, (1.0 - vUv.y) * uView.y);
  vec2 uv = p / uView.y;
  float e = 1.5 / uView.y;
  float h = height(uv);
  float hx = height(uv + vec2(e, 0.0)) - h;
  float hy = height(uv + vec2(0.0, e)) - h;
  vec3 n = normalize(vec3(-hx / e * 0.32, -hy / e * 0.32, 1.0));

  // key light hovering above the pointer
  vec3 lp = vec3(uLight / uView.y, 0.55);
  vec3 L = normalize(lp - vec3(uv, h * 0.05));
  float diff = max(dot(n, L), 0.0);
  float falloff = 1.0 / (1.0 + 2.2 * dot(lp.xy - uv, lp.xy - uv));

  vec3 base = mix(uBase, vec3(0.91, 0.72, 0.63), uWarm * 0.35);
  // velvet: grazing angles catch the light (sheen), valleys fall into shade
  float sheen = pow(1.0 - n.z, 1.6) * 3.2;
  float ao = 0.72 + 0.28 * (h / max(uAmount, 0.001) * 0.5 + 0.5);
  vec3 sheenCol = mix(base, vec3(1.0, 0.86, 0.78), 0.45) * 1.25;
  vec3 col = base * (0.5 + 0.75 * diff * falloff) * ao + sheenCol * sheen * (0.35 + 0.65 * falloff) * 0.5;
  gl_FragColor = vec4(col, uAmount);
}
`;

const from = new THREE.Color();
const to = new THREE.Color();

export function Velvet() {
  const size = useThree((s) => s.size);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const st = useRef({ lx: 0, ly: 0, time: 0, key: "" });

  // desktop only: ≤900px keeps the stacked layout and the CSS folds
  const eligible = size.width > 900;
  useEffect(() => {
    document.documentElement.classList.toggle("gl-velvet", eligible);
    return () => document.documentElement.classList.remove("gl-velvet");
  }, [eligible]);

  const uniforms = useMemo(
    () => ({
      uView: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uAmount: { value: 0 },
      uWarm: { value: 0 },
      uBase: { value: new THREE.Color("#5D0B14") },
      uLight: { value: new THREE.Vector2() },
    }),
    [],
  );

  useFrame((_, dt) => {
    const m = mesh.current;
    const u = mat.current?.uniforms;
    if (!m || !u) return;
    m.visible = velvet.active > 0 && velvet.amount > 0.002;
    if (!m.visible) return;
    const s = st.current;
    s.time += Math.min(dt, 0.05);
    u.uTime.value = s.time;
    u.uView.value.set(size.width, size.height);
    u.uAmount.value = velvet.amount;
    u.uWarm.value = velvet.warm;
    // the page's light arc is the cloth's colour
    const rs = document.documentElement.style;
    const key = rs.getPropertyValue("--from") + rs.getPropertyValue("--to") + rs.getPropertyValue("--t");
    if (key !== s.key) {
      s.key = key;
      try {
        from.set(rs.getPropertyValue("--from").trim() || "#5D0B14");
        to.set(rs.getPropertyValue("--to").trim() || "#173A28");
        u.uBase.value.copy(from).lerp(to, Number(rs.getPropertyValue("--t")) || 0);
      } catch {
        /* keep the last colour */
      }
    }
    // the light drifts after the pointer
    const k = 1 - Math.pow(0.04, Math.min(dt, 0.05));
    const tx = live.pointer.moved ? live.pointer.x : size.width * 0.5;
    const ty = live.pointer.moved ? live.pointer.y : size.height * 0.35;
    s.lx += (tx - s.lx) * k;
    s.ly += (ty - s.ly) * k;
    u.uLight.value.set(s.lx, s.ly);
  });

  if (!eligible) return null;
  return (
    <mesh ref={mesh} position={[0, 0, -2]} frustumCulled={false} renderOrder={-2} visible={false}>
      <planeGeometry args={[size.width, size.height]} />
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthTest={false} depthWrite={false} />
    </mesh>
  );
}
