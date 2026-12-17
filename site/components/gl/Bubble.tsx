"use client";

// Before Birth (blueprint §3.2): a glass sphere that echoes the amniotic sphere in her poster.
// Real-looking refraction without a transmission pass: the DOM stays the source of truth for
// where the bubble and the posters are; each frame the shader re-projects what lies behind the
// sphere (poster textures + the chapter's own gradient) through a lens with chromatic dispersion.

import "./colour";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { media } from "@/content/projects";
import { getProject } from "@/content/projects";
import { bubble } from "@/lib/bubble";


const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const frag = /* glsl */ `
precision highp float;
uniform vec2 uView;
uniform vec2 uCenter;
uniform float uR;
uniform float uOpacity;
uniform float uTime;
uniform vec3 uBgTop;
uniform vec3 uBgBottom;
uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform sampler2D uTex2;
uniform vec4 uRect0;
uniform vec4 uRect1;
uniform vec4 uRect2;
uniform vec3 uAlpha;
varying vec2 vUv;

vec4 post(sampler2D t, vec4 r, vec2 p) {
  vec2 uv = (p - r.xy) / r.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  return vec4(texture2D(t, vec2(uv.x, 1.0 - uv.y)).rgb, 1.0);
}

// what the page looks like at screen point p (y down), without the bubble
vec3 behind(vec2 p) {
  vec3 c = mix(uBgTop, uBgBottom, clamp(p.y / uView.y, 0.0, 1.0));
  vec4 a = post(uTex0, uRect0, p); c = mix(c, a.rgb, a.a * uAlpha.x);
  vec4 b = post(uTex1, uRect1, p); c = mix(c, b.rgb, b.a * uAlpha.y);
  vec4 d = post(uTex2, uRect2, p); c = mix(c, d.rgb, d.a * uAlpha.z);
  return c;
}

void main() {
  vec2 p = vec2(vUv.x * uView.x, (1.0 - vUv.y) * uView.y);
  vec2 q = (p - uCenter) / uR;
  float ang = atan(q.y, q.x);
  float edge = 1.0 + 0.008 * sin(ang * 3.0 + uTime * 1.1) + 0.005 * sin(ang * 5.0 - uTime * 1.7); // slow undulation
  float r = length(q) / edge;
  if (r > 1.0) discard;
  float alpha = 1.0 - smoothstep(1.0 - 1.5 / uR, 1.0, r);

  float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 n = normalize(vec3(q / edge, z));

  // lens: magnify toward the centre, bend strongly near the rim, split colour slightly
  vec2 off = -n.xy * uR * 0.38 * (1.0 - z);
  vec2 base = (p - uCenter) * 0.7 + off;
  vec3 col;
  col.r = behind(uCenter + base * 0.975).r;
  col.g = behind(uCenter + base).g;
  col.b = behind(uCenter + base * 1.025).b;

  // glass: fresnel tint toward the rim, key highlight, soft bounce highlight, rim line
  float fres = pow(1.0 - z, 2.6);
  col = mix(col, vec3(0.86, 0.9, 1.0), fres * 0.38);
  vec3 L = normalize(vec3(-0.5, -0.62, 0.6));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 70.0);
  vec3 L2 = normalize(vec3(0.55, 0.6, 0.6));
  float spec2 = pow(max(dot(reflect(-L2, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
  col += vec3(1.0) * spec * 0.95 + vec3(0.75, 0.82, 1.0) * spec2 * 0.18;
  col = mix(col, vec3(0.13, 0.22, 0.6), smoothstep(0.93, 1.0, r) * 0.32);
  gl_FragColor = vec4(col, alpha * uOpacity);
}
`;

const hex = (s: string) => new THREE.Color(s);

export function Bubble({ tier }: { tier: number }) {
  const size = useThree((s) => s.size);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const [tex, setTex] = useState<THREE.Texture[] | null>(null);
  const eligible = tier >= 2 && size.width > 900;
  const dom = useRef<{ bubble: HTMLElement | null; posts: HTMLElement[] }>({ bubble: null, posts: [] });

  useEffect(() => {
    if (!eligible) return;
    const keys = getProject("pregnancy-education")!.groups[0].assets.map((a) => a.key);
    const loader = new THREE.TextureLoader();
    let alive = true;
    let got: THREE.Texture[] = [];
    Promise.all(
      keys.slice(0, 3).map(
        (k) =>
          new Promise<THREE.Texture>((res, rej) =>
            loader.load(`${media[k].src}-gl.webp`, (t) => {
              t.colorSpace = THREE.NoColorSpace;
              res(t);
            }, undefined, rej),
          ),
      ),
    )
      .then((t) => {
        got = t;
        if (alive) setTex(t);
        else t.forEach((x) => x.dispose());
      })
      .catch(() => {});
    return () => {
      alive = false;
      got.forEach((x) => x.dispose());
    };
  }, [eligible]);

  useEffect(() => {
    const on = eligible && !!tex;
    document.documentElement.classList.toggle("gl-bubble", on);
    if (on) {
      dom.current.bubble = document.querySelector<HTMLElement>(".bb__bubble");
      dom.current.posts = Array.from(document.querySelectorAll<HTMLElement>(".bb__post"));
    }
    return () => document.documentElement.classList.remove("gl-bubble");
  }, [eligible, tex]);

  const uniforms = useMemo(() => {
    const chapter = typeof document !== "undefined" ? document.querySelector<HTMLElement>('[data-chapter="birth"]') : null;
    return {
      uView: { value: new THREE.Vector2(1, 1) },
      uCenter: { value: new THREE.Vector2() },
      uR: { value: 100 },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
      uBgTop: { value: hex(chapter?.dataset.bg ?? "#EEF3FF") },
      uBgBottom: { value: hex(chapter?.dataset.bg2 ?? "#DCE6FA") },
      uTex0: { value: null as THREE.Texture | null },
      uTex1: { value: null as THREE.Texture | null },
      uTex2: { value: null as THREE.Texture | null },
      uRect0: { value: new THREE.Vector4() },
      uRect1: { value: new THREE.Vector4() },
      uRect2: { value: new THREE.Vector4() },
      uAlpha: { value: new THREE.Vector3() },
    };
  }, []);

  useFrame((_, dt) => {
    const m = mesh.current;
    const u = mat.current?.uniforms;
    const b = dom.current.bubble;
    if (!m || !u) return;
    m.visible = bubble.active > 0 && !!tex && !!b;
    if (!m.visible || !b || !tex) return;
    u.uTex0.value = tex[0];
    u.uTex1.value = tex[1];
    u.uTex2.value = tex[2];
    u.uView.value.set(size.width, size.height);
    u.uTime.value += Math.min(dt, 0.05);
    // the DOM bubble (spring, scale, rise) is the source of truth for where the glass is
    const r = b.getBoundingClientRect();
    u.uCenter.value.set(r.left + r.width / 2, r.top + r.height / 2);
    u.uR.value = Math.max(1, r.width / 2);
    u.uOpacity.value = Number(b.style.opacity || 1) * (r.width > 4 ? 1 : 0);
    const rects = [u.uRect0.value, u.uRect1.value, u.uRect2.value];
    const alpha = [0, 0, 0];
    dom.current.posts.slice(0, 3).forEach((el, i) => {
      const pr = el.getBoundingClientRect();
      rects[i].set(pr.left, pr.top, Math.max(1, pr.width), Math.max(1, pr.height));
      alpha[i] = Number(el.style.opacity === "" ? 1 : el.style.opacity);
    });
    u.uAlpha.value.set(alpha[0], alpha[1], alpha[2]);
  });

  if (!eligible) return null;
  return (
    <mesh ref={mesh} position={[0, 0, 6]} frustumCulled={false} renderOrder={3} visible={false}>
      <planeGeometry args={[size.width, size.height]} />
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthTest={false} depthWrite={false} />
    </mesh>
  );
}
