/** Satish, the bugs, and the pieces of ground, all built from bevelled parts. The game runs along x and is seen from +z. */
import * as THREE from "three";

import { ball, box, cyl, Kit, type Materials } from "../bike/kit";
import { label, seeded } from "../bike/textures";
import { PX, type Slab } from "./level";

const NAVY = "#1c2340",
  CREAM = "#f3e4cd",
  DENIM = "#45577f",
  SKIN = "#c07a48",
  HAIR = "#17120f",
  STEEL = "#c9ccd2",
  TAU = Math.PI * 2;
type V3 = [number, number, number];

/** Built facing +z, 1.76 tall, with joints at the hips, knees, shoulders and elbows. */
export function buildSatish(m: Materials) {
  const root = new THREE.Group(),
    turn = new THREE.Group(),
    body = new THREE.Group();
  root.add(turn);
  turn.add(body);
  const joint = (parent: THREE.Object3D, at: V3, fill: (k: Kit) => void) => {
    const g = new THREE.Group(),
      k = new Kit();
    g.position.set(...at);
    fill(k);
    g.add(k.group(m));
    parent.add(g);
    return g;
  };
  const torso = joint(body, [0, 0.74, 0], (k) => {
    k.add("cloth", new THREE.CapsuleGeometry(0.17, 0.27, 8, 24), NAVY, [0, 0.27, 0], [0, 0, 0], [1.16, 1, 0.84]);
    k.add("cloth", new THREE.CapsuleGeometry(0.165, 0.02, 6, 22), DENIM, [0, 0.03, 0], [0, 0, 0], [1.1, 0.72, 0.88]);
    for (const y of [0.17, 0.33]) k.add("cloth", new THREE.TorusGeometry(0.146, 0.036, 10, 30), CREAM, [0, y, 0], [Math.PI / 2, 0, 0], [1.13, 0.83, 1.25]);
    k.add("cloth", ball(0.155, 22, 14), NAVY, [0, 0.44, 0], [0, 0, 0], [1.4, 0.6, 0.88]);
    k.add("cloth", new THREE.TorusGeometry(0.083, 0.03, 10, 24), "#262c4b", [0, 0.535, 0.005], [Math.PI / 2, 0, 0]);
    k.add("cloth", new THREE.TorusGeometry(0.173, 0.024, 8, 28), "#262c4b", [0, 0.055, 0], [Math.PI / 2, 0, 0], [1.12, 0.86, 1]);
  });
  const head = joint(torso, [0, 0.55, 0.01], (k) => {
    k.add("matte", cyl(0.062, 0.07, 0.1, 16), "#a55c26", [0, 0.01, 0]);
    k.add("matte", ball(0.172, 28, 20), SKIN, [0, 0.21, 0], [0, 0, 0], [0.9, 1.08, 0.96]);
    /* beard, moustache, hair at the back */
    k.add("cloth", ball(0.16, 26, 16), HAIR, [0, 0.135, 0.018], [0.12, 0, 0], [0.95, 0.76, 1]);
    k.add("matte", ball(0.09, 20, 12), SKIN, [0, 0.2, 0.108], [0, 0, 0], [1.12, 0.66, 0.72]);
    k.add("cloth", new THREE.CapsuleGeometry(0.015, 0.075, 4, 10), HAIR, [0, 0.163, 0.176], [0, 0, Math.PI / 2]);
    k.add("matte", new THREE.CapsuleGeometry(0.009, 0.04, 4, 8), "#8a3f2c", [0, 0.136, 0.176], [0, 0, Math.PI / 2]);
    k.add("cloth", ball(0.165, 22, 14), HAIR, [0, 0.215, -0.022], [0, 0, 0], [0.96, 0.92, 0.94]);
    k.add("matte", ball(0.034, 14, 10), "#bd7034", [0, 0.205, 0.178], [0, 0, 0], [0.85, 0.95, 1]);
    k.pair((s) => {
      k.add("matte", ball(0.036, 12, 10), SKIN, [s * 0.158, 0.205, -0.005], [0, 0, 0], [0.5, 1.1, 0.8]);
      k.add("glass", ball(0.029, 16, 12), "#fffaf2", [s * 0.06, 0.244, 0.137], [0, 0, 0], [1, 1.1, 0.7]);
      k.add("glass", ball(0.02, 12, 10), "#17120f", [s * 0.058, 0.244, 0.151], [0, 0, 0], [1, 1.1, 0.7]);
      k.add("cloth", new THREE.CapsuleGeometry(0.011, 0.045, 4, 8), HAIR, [s * 0.064, 0.293, 0.145], [0, 0, Math.PI / 2 - s * 0.1]);
    });
    /* beanie with a folded, ribbed edge */
    k.add("cloth", new THREE.SphereGeometry(0.187, 30, 16, 0, TAU, 0, Math.PI * 0.56), NAVY, [0, 0.29, -0.018], [-0.16, 0, 0], [0.94, 1.02, 1]);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      k.add("cloth", new THREE.CapsuleGeometry(0.019, 0.052, 3, 8), i % 2 ? "#262c4b" : "#2b3152", [Math.cos(a) * 0.172, 0.298 + Math.sin(a) * 0.026, Math.sin(a) * 0.183 - 0.014]);
    }
  });
  const arm = (s: 1 | -1) => {
    const up = joint(torso, [s * 0.215, 0.44, 0], (k) => {
      k.rod("cloth", [0, 0, 0], [0, -0.21, 0], 0.062, NAVY, 0.058, true);
      k.add("cloth", cyl(0.067, 0.066, 0.06, 18), CREAM, [0, -0.1, 0]);
    });
    const low = joint(up, [0, -0.24, 0], (k) => {
      k.rod("cloth", [0, 0, 0], [0, -0.17, 0], 0.055, NAVY, 0.05, true);
      k.add("cloth", cyl(0.06, 0.059, 0.05, 18), CREAM, [0, -0.08, 0]);
      k.add("matte", ball(0.054, 16, 12), SKIN, [0, -0.245, 0.005], [0, 0, 0], [0.85, 1.15, 1]);
    });
    return { up, low };
  };
  const leg = (s: 1 | -1) => {
    const up = joint(body, [s * 0.095, 0.74, 0], (k) => k.rod("cloth", [0, 0, 0], [0, -0.3, 0], 0.088, DENIM, 0.074, true));
    const low = joint(up, [0, -0.35, 0], (k) => {
      k.rod("cloth", [0, 0, 0], [0, -0.24, 0], 0.07, DENIM, 0.062, true);
      k.add("cloth", new THREE.TorusGeometry(0.062, 0.018, 8, 20), "#5a6e9c", [0, -0.27, 0], [Math.PI / 2, 0, 0]);
      k.add("matte", box(0.125, 0.09, 0.27, 0.042, 4), "#f1ece2", [0, -0.335, 0.045]);
      k.add("matte", box(0.135, 0.035, 0.285, 0.015, 3), "#d0861f", [0, -0.373, 0.045]);
    });
    return { up, low };
  };
  const arms = [arm(-1), arm(1)],
    legs = [leg(-1), leg(1)];
  return { root, turn, body, torso, head, arms, legs };
}
export type Satish = ReturnType<typeof buildSatish>;

/** A shiny beetle walking towards +x. The flying kind has wings that beat. */
export function buildBug(m: Materials, fly: boolean) {
  const g = new THREE.Group(),
    k = new Kit(),
    shell = fly ? "#2b6b8f" : "#b3301f";
  k.add("paint", ball(0.4, 28, 18), shell, [0, 0.34, 0], [0, 0, 0], [1.12, 0.78, 0.86]);
  k.add("matte", ball(0.38, 22, 12), "#1b1a1f", [0, 0.27, 0], [0, 0, 0], [1.1, 0.6, 0.84]);
  k.add("matte", box(0.86, 0.03, 0.026, 0.01), "#1b1a1f", [-0.04, 0.647, 0], [0, 0, 0.02]);
  k.add("paint", ball(0.2, 20, 14), "#1f1d24", [0.42, 0.33, 0]);
  k.pair((s) => {
    for (const [x, y, r] of [[-0.2, 0.5, 0.085], [0.12, 0.54, 0.08], [-0.02, 0.36, 0.075]]) k.add("paint", ball(r, 12, 8), "#1b1a1f", [x, y, s * (0.2 + (0.56 - y) * 0.55)], [s * 0.7, 0, 0], [1, 0.5, 1]);
    k.add("glass", ball(0.065, 14, 10), "#fffaf2", [0.55, 0.41, s * 0.095]);
    k.add("glass", ball(0.034, 10, 8), "#17120f", [0.602, 0.415, s * 0.105]);
    k.rod("matte", [0.46, 0.48, s * 0.07], [0.62, 0.72, s * 0.15], 0.013, "#1b1a1f");
    k.add("matte", ball(0.03, 10, 8), "#1b1a1f", [0.625, 0.73, s * 0.153]);
  });
  g.add(k.group(m));
  const legs = [-1, 1].map((s) => {
    const q = new Kit();
    for (let i = 0; i < 3; i++) {
      const x = -0.24 + i * 0.24;
      q.rod("matte", [x, 0.24, s * 0.2], [x + 0.03, 0.2, s * 0.4], 0.024, "#1b1a1f");
      q.rod("matte", [x + 0.03, 0.2, s * 0.4], [x + 0.05, 0, s * 0.46], 0.02, "#1b1a1f");
    }
    const p = q.group(m);
    g.add(p);
    return p;
  });
  const wings = fly
    ? [-1, 1].map((s) => {
        const p = new Kit().add("glass", ball(0.3, 18, 10), "#cfe2ef", [-0.12, 0, s * 0.32], [0, s * 0.4, 0], [1, 0.05, 1.25]).group(m);
        p.position.set(-0.02, 0.6, s * 0.05);
        g.add(p);
        return p;
      })
    : [];
  return { g, legs, wings };
}

/** Ground colours per district: top, soil, stone. */
export const LANDS = [
  ["#6f8f3a", "#7d5031", "#a98a63"],
  ["#c06a48", "#8c5a44", "#d8b48f"],
  ["#cf9c52", "#9a6334", "#dcb478"],
  ["#5e6f92", "#3f4a66", "#8792ad"],
] as const;

export function buildSlab(m: Materials, s: Slab, seed: number, joined: [boolean, boolean]) {
  const k = new Kit(),
    r = seeded(seed * 131 + 7),
    w = s.w * PX,
    [top, soil, stone] = LANDS[s.zone],
    Z = -1.3;
  /* slabs that touch share a face, so their ends are not bevelled apart */
  const l = joined[0] ? 0.06 : 0,
    e = joined[1] ? 0.06 : 0;
  k.add("wall", box(w + l + e, 5, 5, 0.1), soil, [(e - l) / 2, -2.72, Z]);
  k.add(s.zone === 3 ? "wall" : "cloth", box(w + 0.14, 0.34, 5.3, 0.13, 4), top, [0, -0.17, Z]);
  if (s.zone === 3) {
    /* keep: courses of cut stone */
    for (let y = 0; y < 4; y++)
      for (let x = -w / 2 + 0.55 + (y % 2) * 0.5; x < w / 2 - 0.4; x += 1.08) k.add("wall", box(1.02, 0.56, 0.16, 0.05), r() < 0.3 ? stone : r() < 0.5 ? "#4c5877" : "#56638a", [x, -0.68 - y * 0.62, 1.2]);
  } else {
    /* ragged turf over the edge, stones and roots in the cut */
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.42) k.add("cloth", ball(0.2 + r() * 0.12, 10, 7), top, [x, -0.3 - r() * 0.1, 1.24], [0, 0, r()], [1.15, 0.75 + r() * 0.7, 0.5]);
    for (let i = 0; i < w * 1.1; i++) k.add("wall", ball(0.1 + r() * 0.2, 9, 7), r() < 0.5 ? stone : "#6b5442", [(r() - 0.5) * (w - 0.6), -0.8 - r() * 2, 1.17], [r(), r(), r()], [1.3, 0.8, 0.5]);
  }
  /* blades, flowers and pebbles, front and back of the path */
  for (let i = 0; i < w * (s.zone === 0 ? 9 : s.zone === 3 ? 0.8 : 3.4); i++) {
    const x = (r() - 0.5) * (w - 0.3),
      z = r() < 0.4 ? 0.62 + r() * 0.5 : -0.9 - r() * 2.7,
      h = 0.16 + r() * 0.26;
    k.add("cloth", new THREE.ConeGeometry(0.028, h, 4), s.zone === 1 ? "#8d8a45" : s.zone === 2 ? "#a88b45" : s.zone === 3 ? "#5b6e58" : r() < 0.5 ? "#86a546" : "#5b7a30", [x, h / 2 - 0.02, z], [(r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7]);
    if (r() < 0.07 && s.zone < 2) k.add("paint", ball(0.055, 8, 6), ["#d8902a", "#f3e4cd", "#b3401f"][i % 3], [x, h, z]);
  }
  const g = k.group(m);
  g.position.set((s.x + s.w / 2) * PX, 0, 0);
  return g;
}

export function buildPlank(m: Materials, w: number, moves: boolean, accent: string) {
  const k = new Kit(),
    W = w * PX,
    n = Math.max(3, Math.round(W / 0.42));
  for (let i = 0; i < n; i++) k.add("wall", box(W / n - 0.02, 0.17, 1.5, 0.035), i % 2 ? "#a87945" : "#93673a", [-W / 2 + (W / n) * (i + 0.5), -0.09, 0]);
  k.pair((s) => {
    k.add("wall", box(W + 0.04, 0.13, 0.13, 0.03), "#6b4a2c", [0, -0.24, s * 0.5]);
    k.add("metal", box(0.09, 0.24, 1.56, 0.025), STEEL, [s * (W / 2 - 0.06), -0.1, 0]);
  });
  if (moves) {
    /* the carrying kind has a painted edge and little rotors */
    k.add("paint", box(W + 0.06, 0.12, 0.06, 0.025, 3), accent, [0, -0.1, 0.78]);
    k.pair((s) => k.add("glow", ball(0.05, 10, 8), "#ffb65a", [s * (W / 2 - 0.2), -0.33, 0.5]));
    k.pair((s) => k.add("metal", cyl(0.2, 0.12, 0.13, 20), "#5b616b", [s * W * 0.28, -0.36, 0]));
  }
  return k.group(m);
}

export function buildSpring(m: Materials, accent: string) {
  const g = new THREE.Group(),
    base = new Kit().add("metal", box(1.15, 0.1, 0.9, 0.04, 3), "#5b616b", [0, 0.05, 0]).group(m),
    coil = new Kit(),
    lid = new Kit().add("paint", box(1.2, 0.12, 0.95, 0.055, 4), accent).add("matte", box(0.8, 0.03, 0.6, 0.012), NAVY, [0, 0.065, 0]).group(m);
  for (let i = 0; i < 5; i++) coil.add("metal", new THREE.TorusGeometry(0.24, 0.035, 8, 24), "#e6e8ec", [0, i * 0.055, 0], [Math.PI / 2 + 0.08, 0, 0]);
  const c = coil.group(m);
  c.position.y = 0.1;
  g.add(base, c, lid);
  /** 1 is fully squeezed. */
  const squeeze = (v: number) => {
    c.scale.y = 1 - v * 0.75;
    lid.position.y = 0.4 - v * 0.21;
  };
  squeeze(0);
  return { g, squeeze };
}

/** A lacquered crate with a question mark that turns into the project's picture. */
export function buildBlock(m: Materials, accent: string, image: HTMLImageElement) {
  const g = new THREE.Group(),
    W = 76 * PX,
    H = 60 * PX,
    k = new Kit();
  k.add("paint", box(W, H, W * 0.92, 0.11, 5), accent, [0, 0, 0]);
  k.pair((s) => {
    k.add("metal", box(W + 0.05, 0.1, W * 0.92 + 0.05, 0.035, 3), "#e2ab45", [0, s * (H / 2 - 0.12), 0]);
    k.pair((q) => k.add("metal", ball(0.05, 10, 8), "#f3c768", [s * (W / 2 - 0.13), q * (H / 2 - 0.12), W * 0.46 + 0.025]));
  });
  g.add(k.group(m));
  const quiz = label("?", { w: 256, h: 192, bg: "#1c2340", fg: "#ffd48a", max: 170, pad: 10 }),
    c = Object.assign(document.createElement("canvas"), { width: 384, height: 256 }),
    x = c.getContext("2d")!,
    s = Math.max(384 / (image.width || 1), 256 / (image.height || 1));
  if (image.width) x.drawImage(image, (384 - image.width * s) / 2, (256 - image.height * s) / 2, image.width * s, image.height * s);
  const pic = new THREE.CanvasTexture(c);
  pic.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: quiz, emissive: "#fff", emissiveMap: quiz, emissiveIntensity: 0.9, roughness: 0.35 }),
    face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.26, H - 0.36), mat);
  face.position.z = W * 0.46 + 0.012;
  g.add(face);
  const open = (yes: boolean) => {
    mat.map = mat.emissiveMap = yes ? pic : quiz;
    mat.emissiveIntensity = yes ? 0.45 : 0.9;
  };
  return { g, open, dispose: () => [quiz, pic].forEach((t) => t.dispose()) };
}

export function buildSign(m: Materials, text: string) {
  const g = new THREE.Group(),
    k = new Kit();
  k.rod("wall", [-1.5, 0, 0], [-1.5, 2.2, 0], 0.09, "#6b4a32", 0.075);
  k.rod("wall", [1.5, 0, 0], [1.5, 2.2, 0], 0.09, "#6b4a32", 0.075);
  k.add("paint", box(4.1, 1, 0.2, 0.08, 4), NAVY, [0, 2.15, 0.06]);
  k.add("metal", box(4.2, 0.07, 0.25, 0.03, 3), "#e2ab45", [0, 2.64, 0.06]);
  g.add(k.group(m));
  const map = label(text, { w: 768, h: 160, fg: "#fff0d2", max: 108, pad: 20 }),
    t = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.8), new THREE.MeshBasicMaterial({ map, transparent: true, color: new THREE.Color(1.3, 1.3, 1.3) }));
  t.position.set(0, 2.13, 0.17);
  g.add(t);
  return g;
}

/** The last stop: a pole with a cloth banner that waves. */
export function buildFlag(m: Materials, accent: string) {
  const g = new Kit()
      .add("wall", box(1.1, 0.4, 1.1, 0.09, 4), "#e9e3d6", [0, 0.2, 0])
      .rod("metal", [0, 0.3, 0], [0, 6.4, 0], 0.07, STEEL, 0.05)
      .add("metal", ball(0.13, 18, 12), "#f3c768", [0, 6.5, 0])
      .group(m),
    N = 16,
    geo = new THREE.PlaneGeometry(3.4, 1.5, N, 2),
    map = label("Hire Satish", { w: 768, h: 336, bg: accent, fg: "#1c2340", max: 130, pad: 50 }),
    cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 1, bumpMap: m.bump, emissive: "#fff", emissiveMap: map, emissiveIntensity: 0.18 })),
    rest = geo.attributes.position.clone();
  cloth.position.set(1.76, 5.5, 0);
  cloth.castShadow = true;
  g.add(cloth);
  const wave = (t: number) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (rest.getX(i) + 1.7) / 3.4;
      p.setZ(i, Math.sin(t * 4 - u * 7) * 0.24 * u);
      p.setY(i, rest.getY(i) - u * u * 0.2 + Math.sin(t * 3 - u * 5) * 0.06 * u);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { g, wave };
}
