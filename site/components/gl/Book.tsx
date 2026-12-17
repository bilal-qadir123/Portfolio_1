"use client";

// Moonwalk (blueprint §3.2 / §6.2): the book is an object, so it is true 3D — a hardcover rig with
// a front board hinged at the spine, a page block and a back board. Rendered through its own
// perspective camera (drei Hud) placed so that 1 unit = 1 CSS px at the book's depth.
// A warm stage spotlight follows the pointer; the book leans toward it.

import "./colour";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Hud, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { book } from "@/lib/book";
import { live } from "@/lib/store";

const FOV = 35;
const ASPECT = 430 / 612;
const DEG = Math.PI / 180;

/** Page-edge texture: fine cream stripes, generated (no extra download). */
function pageEdges() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d")!;
  let seed = 11;
  for (let y = 0; y < 256; y++) {
    seed = (seed * 16807) % 2147483647;
    const v = 228 + Math.round((seed / 2147483647) * 18);
    g.fillStyle = `rgb(${v},${v - 8},${v - 26})`;
    g.fillRect(0, y, 4, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function Book({ tier }: { tier: number }) {
  const size = useThree((s) => s.size);
  const [tex, setTex] = useState<{ front: THREE.Texture; inner: THREE.Texture; back: THREE.Texture } | null>(null);
  const root = useRef<THREE.Group>(null);
  const hinge = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const tgt = useRef<THREE.Object3D>(null);
  const lean = useRef({ x: 0, z: 0, sx: 0, sy: 0 });
  // desktop, capable GPUs only — phones and tier 1 keep the CSS book (§3.2 mobile)
  const eligible = tier >= 2 && size.width > 900;

  useEffect(() => {
    if (!eligible) return;
    const loader = new THREE.TextureLoader();
    const load = (k: string) =>
      new Promise<THREE.Texture>((res, rej) =>
        loader.load(`/media/book/${k}-gl.webp`, (t) => {
          t.colorSpace = THREE.NoColorSpace;
          t.anisotropy = 8;
          res(t);
        }, undefined, rej),
      );
    let alive = true;
    let loaded: THREE.Texture[] = [];
    Promise.all([load("front"), load("inner"), load("back")])
      .then(([front, inner, back]) => {
        loaded = [front, inner, back];
        if (alive) setTex({ front, inner, back });
        else loaded.forEach((t) => t.dispose());
      })
      .catch(() => {}); // the CSS book simply stays
    return () => {
      alive = false;
      loaded.forEach((t) => t.dispose());
    };
  }, [eligible]);

  // the DOM book steps aside only once the GL one can actually be drawn
  useEffect(() => {
    const on = eligible && !!tex;
    document.documentElement.classList.toggle("gl-book", on);
    return () => document.documentElement.classList.remove("gl-book");
  }, [eligible, tex]);

  const edges = useMemo(() => (typeof document === "undefined" ? null : pageEdges()), []);
  useEffect(() => () => edges?.dispose(), [edges]);

  const H = size.height * 0.62;
  const W = H * ASPECT;
  const T = Math.max(18, H * 0.05); // thickness
  const B = 3; // board thickness
  const dist = size.height / 2 / Math.tan((FOV / 2) * DEG);

  const mats = useMemo(() => {
    if (!tex || !edges) return null;
    const board = new THREE.MeshLambertMaterial({ color: "#121a3a" });
    const paper = new THREE.MeshLambertMaterial({ color: "#efe6d2" });
    // endpaper: the cover's night navy, unlit so it never goes muddy as the board swings
    const endpaper = new THREE.MeshBasicMaterial({ color: "#1b2450" });
    const edgeSide = new THREE.MeshLambertMaterial({ map: edges });
    const edgeTop = new THREE.MeshLambertMaterial({ map: edges.clone() });
    edgeTop.map!.rotation = Math.PI / 2;
    const front = new THREE.MeshLambertMaterial({ map: tex.front });
    const inner = new THREE.MeshLambertMaterial({ map: tex.inner });
    const back = new THREE.MeshLambertMaterial({ map: tex.back });
    // BoxGeometry face order: +x, −x, +y, −y, +z, −z
    return {
      cover: [board, board, board, board, front, endpaper],
      pages: [edgeSide, board, edgeTop, edgeTop, inner, paper],
      back: [board, board, board, board, paper, back],
      spine: board,
      all: [board, paper, endpaper, edgeSide, edgeTop, front, inner, back],
    };
  }, [tex, edges]);
  useEffect(() => () => mats?.all.forEach((m) => m.dispose()), [mats]);

  // aim the spotlight at the moving target object
  useEffect(() => {
    if (spot.current && tgt.current) spot.current.target = tgt.current;
  });

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    g.visible = book.active > 0 && !!mats;
    if (!g.visible) return;
    const k = 1 - Math.pow(0.02, Math.min(dt, 0.05)); // smooth lean
    const l = lean.current;
    l.x += (live.pointer.ny * 10 - l.x) * k;
    l.z += (live.pointer.nx * 4 - l.z) * k;
    g.position.y = (-book.y / 100) * size.height;
    // as the cover opens, the book slides right so the open spread is centred
    // (a little further, and slightly smaller, so the swung cover clears the copy on the left)
    g.position.x = book.open * W * 0.86;
    g.scale.setScalar(1 - book.open * 0.1);
    g.rotation.x = (book.tilt + -l.x) * DEG;
    g.rotation.y = (book.turn * 180 + live.pointer.nx * 10) * DEG;
    g.rotation.z = -l.z * DEG;
    if (hinge.current) hinge.current.rotation.y = -book.open * 170 * DEG;
    // the stage spotlight follows the pointer across the book
    // the pool of light stays on the book: it leans toward the pointer rather than leaving with it
    l.sx += (g.position.x + live.pointer.nx * W * 0.45 - l.sx) * k;
    l.sy += (live.pointer.ny * H * 0.3 - l.sy) * k;
    if (tgt.current) tgt.current.position.set(l.sx, l.sy, 0);
  });

  if (!eligible) return null;
  return (
    <Hud renderPriority={1}>
      <PerspectiveCamera makeDefault fov={FOV} position={[0, 0, dist]} near={dist * 0.2} far={dist * 3} />
      <ambientLight intensity={0.95} color="#dfe2ff" />
      <directionalLight position={[-300, 400, 900]} intensity={0.35} color="#ffffff" />
      <object3D ref={tgt} />
      <spotLight
        ref={spot}
        position={[0, H * 0.9, dist * 0.55]}
        angle={0.32}
        penumbra={0.9}
        decay={0}
        intensity={1.5}
        color="#f1d08b"
      />
      {mats && (
        <group ref={root} visible={false}>
          {/* back board */}
          <mesh position={[0, 0, -T / 2 + B / 2]} material={mats.back}>
            <boxGeometry args={[W, H, B]} />
          </mesh>
          {/* page block, inset from the boards */}
          <mesh position={[2, 0, 0]} material={mats.pages}>
            <boxGeometry args={[W - 6, H - 8, T - B * 2]} />
          </mesh>
          {/* spine */}
          <mesh position={[-W / 2 + B / 2, 0, 0]} material={mats.spine}>
            <boxGeometry args={[B, H, T]} />
          </mesh>
          {/* front board, hinged at the spine */}
          <group ref={hinge} position={[-W / 2, 0, T / 2 - B / 2]}>
            <mesh position={[W / 2, 0, 0]} material={mats.cover}>
              <boxGeometry args={[W, H, B]} />
            </mesh>
          </group>
        </group>
      )}
    </Hud>
  );
}
