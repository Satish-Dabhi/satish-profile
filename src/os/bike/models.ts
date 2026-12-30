/** The bike, its rider, the traffic and the street, all built from bevelled parts. Everything drives towards -z. */
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { ball, bendable, blob, box, cyl, Kit, type Materials, slab } from "./kit";
import { label, seeded } from "./textures";

const NAVY = "#1b2036",
  CREAM = "#f0dfc2",
  STEEL = "#c9ccd2",
  DARK = "#17181c",
  SKIN = "#9c5a30",
  DENIM = "#3d5a86",
  TAU = Math.PI * 2;

/* ---------- the bike ---------- */
function wheel(m: Materials) {
  const k = new Kit(),
    side: [number, number, number] = [0, Math.PI / 2, 0];
  k.add("matte", new THREE.TorusGeometry(0.29, 0.062, 14, 44), DARK, [0, 0, 0], side);
  /* tread blocks */
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    k.add("matte", box(0.085, 0.014, 0.024, 0.004, 1), "#0e0f12", [(i % 2 ? 1 : -1) * 0.012, Math.cos(a) * 0.35, Math.sin(a) * 0.35], [a, 0, 0]);
  }
  k.add("metal", new THREE.TorusGeometry(0.236, 0.02, 10, 44), STEEL, [0, 0, 0], side);
  k.add("metal", cyl(0.045, 0.045, 0.13), STEEL, [0, 0, 0], [0, 0, Math.PI / 2]);
  k.add("metal", new THREE.TorusGeometry(0.105, 0.016, 6, 30), "#8d9097", [0.075, 0, 0], side, [1, 1, 0.4]);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU,
      b = a + (i % 2 ? 0.35 : -0.35);
    k.rod("metal", [i % 2 ? 0.04 : -0.04, Math.cos(a) * 0.04, Math.sin(a) * 0.04], [0, Math.cos(b) * 0.232, Math.sin(b) * 0.232], 0.0035, "#e6e8ec");
  }
  return k.group(m);
}

export function buildBike(m: Materials, accent: string) {
  const root = new THREE.Group(),
    lean = new THREE.Group(),
    k = new Kit(),
    X: [number, number, number] = [0, 0, Math.PI / 2];
  root.add(lean);
  /* frame */
  k.pair((s) => {
    k.rod("paint", [s * 0.09, 0.36, 0.68], [s * 0.1, 0.5, 0.12], 0.02, DARK);
    k.rod("paint", [s * 0.1, 0.28, -0.12], [s * 0.05, 0.82, -0.44], 0.018, DARK);
    k.rod("paint", [s * 0.1, 0.28, -0.12], [s * 0.1, 0.3, 0.26], 0.018, DARK);
    k.rod("paint", [s * 0.09, 0.72, 0.62], [s * 0.05, 0.78, -0.36], 0.018, DARK);
    k.rod("paint", [s * 0.1, 0.3, 0.26], [s * 0.09, 0.74, 0.2], 0.018, DARK);
    /* rear shocks with springs */
    k.rod("metal", [s * 0.13, 0.4, 0.66], [s * 0.12, 0.74, 0.44], 0.014, STEEL);
    for (let i = 0; i < 9; i++)
      k.add("metal", new THREE.TorusGeometry(0.033, 0.007, 6, 14), "#eceef1", [s * (0.13 - i * 0.001), 0.45 + i * 0.027, 0.628 - i * 0.0175], [Math.PI / 2 - 0.57, 0, 0]);
    k.rod("metal", [s * 0.17, 0.32, 0.12], [s * 0.3, 0.32, 0.12], 0.014, "#8d9097");
    k.add("matte", box(0.11, 0.03, 0.05, 0.012), DARK, [s * 0.27, 0.34, 0.12]);
    /* mufflers */
    k.rod("metal", [s * 0.17, 0.33, 0.05], [s * 0.2, 0.34, 0.86], 0.046, STEEL, 0.054);
    k.rod("metal", [s * 0.2, 0.34, 0.85], [s * 0.2, 0.341, 0.9], 0.036, "#2a2b30");
    k.rod("metal", [s * 0.07, 0.5, -0.26], [s * 0.15, 0.36, -0.22], 0.022, "#c7a68a");
    k.rod("metal", [s * 0.15, 0.36, -0.22], [s * 0.17, 0.33, 0.06], 0.024, STEEL);
  });
  /* engine: crankcase, finned cylinder, covers */
  k.add("metal", box(0.25, 0.22, 0.4, 0.07, 4), "#9a9da5", [0, 0.36, 0.04]);
  k.add("metal", cyl(0.115, 0.115, 0.3, 28), STEEL, [0, 0.36, 0.1], X);
  k.add("metal", cyl(0.075, 0.09, 0.33, 28), "#e2e4e8", [0, 0.36, 0.1], X);
  for (let i = 0; i < 8; i++) k.add("metal", box(0.23 - (i > 6 ? 0.04 : 0), 0.014, 0.24, 0.006, 1), i % 2 ? "#777a82" : "#a9acb3", [0, 0.48 + i * 0.028, -0.08], [0.12, 0, 0]);
  k.add("metal", box(0.15, 0.17, 0.17, 0.03), "#6d7078", [0, 0.57, -0.08], [0.12, 0, 0]);
  /* tank, seat, side covers, mudguard */
  k.add("paint", blob([[-0.12, 0.72], [-0.02, 0.9], [0.22, 0.965], [0.4, 0.93], [0.47, 0.82], [0.34, 0.73], [0.1, 0.7]], 0.31, 0.13, 8), accent);
  k.pair((s) => k.add("matte", ball(0.09), DARK, [s * 0.118, 0.81, -0.05], [0, 0, 0], [0.5, 0.75, 1.15]));
  k.add("paint", blob([[-0.06, 0.8], [0, 0.93], [0.22, 0.985], [0.4, 0.95], [0.44, 0.9], [0.22, 0.93], [0.03, 0.86]], 0.07, 0.025, 4), CREAM);
  k.add("metal", cyl(0.032, 0.036, 0.022), STEEL, [0, 0.975, -0.2], [-0.12, 0, 0]);
  k.add("cloth", blob([[-0.66, 0.8], [-0.62, 0.88], [-0.35, 0.86], [-0.1, 0.82], [0.02, 0.86], [0.06, 0.78], [-0.3, 0.74]], 0.27, 0.075, 6), "#5b3320");
  for (let i = 0; i < 5; i++) k.add("cloth", box(0.262, 0.012, 0.012, 0.005, 1), "#3d2114", [0, 0.866 - i * 0.005, 0.5 - i * 0.075], [0.06, 0, 0]);
  k.pair((s) => k.add("paint", box(0.05, 0.18, 0.24, 0.024, 3), accent, [s * 0.12, 0.6, 0.3], [0.1, 0, 0]));
  k.add("paint", new THREE.TorusGeometry(0.39, 0.075, 10, 30, 2.1), accent, [0, 0.35, 0.68], [0, -Math.PI / 2, 0], [1, 1, 0.95]);
  k.add("metal", box(0.12, 0.025, 0.2, 0.01), STEEL, [0, 0.77, 0.74], [0.5, 0, 0]);
  /* tail light, indicators, bags */
  k.add("metal", box(0.12, 0.085, 0.07, 0.025, 3), STEEL, [0, 0.72, 0.98], [0.35, 0, 0]);
  k.add("glow", box(0.098, 0.062, 0.03, 0.014, 3), "#ff2417", [0, 0.727, 1.017], [0.35, 0, 0]);
  k.pair((s) => {
    k.rod("metal", [0, 0.71, 0.95], [s * 0.15, 0.71, 0.97], 0.008, STEEL);
    k.add("paint", ball(0.03), "#ff9d2a", [s * 0.16, 0.71, 0.98]);
    k.add("cloth", box(0.15, 0.27, 0.36, 0.05, 4), "#6b3f25", [s * 0.235, 0.6, 0.62], [0, 0, s * 0.06]);
    k.add("cloth", box(0.162, 0.13, 0.372, 0.045, 4), "#55301b", [s * 0.236, 0.69, 0.62], [0, 0, s * 0.06]);
    k.add("metal", box(0.012, 0.035, 0.05, 0.005, 1), "#d9b36a", [s * 0.322, 0.63, 0.62], [0, 0, s * 0.06]);
  });
  lean.add(k.group(m));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.075), bendable(new THREE.MeshStandardMaterial({ map: label("GJ 01 MERN", { h: 160, bg: "#f3ead6", fg: "#17181c", max: 96 }), roughness: 0.5 })));
  plate.position.set(0, 0.52, 1.142);
  plate.rotation.x = -0.08;
  lean.add(plate);

  /* front end turns with the bars */
  const fork = new THREE.Group(),
    f = new Kit();
  fork.position.set(0, 0.84, -0.46);
  f.pair((s) => {
    f.rod("metal", [s * 0.085, 0.06, 0.02], [s * 0.085, -0.24, -0.14], 0.026, DARK);
    f.rod("metal", [s * 0.085, -0.2, -0.12], [s * 0.085, -0.5, -0.28], 0.019, "#e8eaee");
    f.rod("metal", [0, 0.1, 0.03], [s * 0.2, 0.17, 0.06], 0.013, STEEL);
    f.rod("metal", [s * 0.2, 0.17, 0.06], [s * 0.37, 0.14, 0.17], 0.013, STEEL);
    f.rod("matte", [s * 0.29, 0.153, 0.12], [s * 0.4, 0.136, 0.19], 0.02, DARK);
    f.rod("metal", [s * 0.27, 0.165, 0.07], [s * 0.37, 0.14, 0.09], 0.006, STEEL);
    f.rod("metal", [s * 0.27, 0.16, 0.1], [s * 0.35, 0.33, 0.05], 0.006, STEEL);
    f.add("metal", cyl(0.055, 0.055, 0.016, 24), STEEL, [s * 0.36, 0.36, 0.05], [Math.PI / 2 - 0.1, 0, 0]);
    f.add("glass", cyl(0.048, 0.048, 0.018, 24), "#aebfd2", [s * 0.36, 0.36, 0.055], [Math.PI / 2 - 0.1, 0, 0]);
    f.add("paint", ball(0.028), "#ff9d2a", [s * 0.17, 0, -0.1]);
  });
  f.add("paint", new THREE.TorusGeometry(0.38, 0.062, 10, 26, 1.7), accent, [0, -0.5, -0.28], [0, -Math.PI / 2, 0], [1, 1, 0.9]);
  f.add("metal", ball(0.105, 26, 18), STEEL, [0, 0.03, -0.12], [0, 0, 0], [1, 1, 1.1]);
  f.add("metal", new THREE.TorusGeometry(0.1, 0.012, 8, 30), "#f1f2f4", [0, 0.03, -0.18]);
  f.add("glow", ball(0.088, 20, 12), "#fff0c9", [0, 0.03, -0.17], [0, 0, 0], [1, 1, 0.5]);
  f.pair((s) => f.add("metal", cyl(0.044, 0.044, 0.04, 22), DARK, [s * 0.055, 0.13, -0.03], [0.9, 0, 0]));
  fork.add(f.group(m));
  const front = wheel(m),
    back = wheel(m);
  front.position.set(0, -0.49, -0.28);
  fork.add(front);
  back.position.set(0, 0.35, 0.68);
  lean.add(fork, back);

  /* ---------- Satish: striped sweater, jeans, helmet ---------- */
  const r = new Kit();
  r.add("cloth", new THREE.CapsuleGeometry(0.165, 0.26, 8, 22), NAVY, [0, 1.17, 0.2], [-0.24, 0, 0], [1.15, 1, 0.82]);
  r.add("cloth", new THREE.CapsuleGeometry(0.17, 0.02, 6, 22), DENIM, [0, 0.95, 0.27], [0, 0, 0], [1.08, 0.75, 1]);
  r.add("cloth", cyl(0.171, 0.171, 0.085, 26), CREAM, [0, 1.15, 0.205], [-0.24, 0, 0], [1.15, 1, 0.83]);
  r.add("cloth", ball(0.15, 22, 14), NAVY, [0, 1.33, 0.16], [0, 0, 0], [1.42, 0.62, 0.9]);
  r.pair((s) => {
    r.rod("cloth", [s * 0.2, 1.34, 0.15], [s * 0.35, 1.13, -0.03], 0.062, NAVY, 0.055, true);
    r.rod("cloth", [s * 0.255, 1.262, 0.085], [s * 0.3, 1.2, 0.03], 0.068, CREAM, 0.066);
    r.rod("cloth", [s * 0.35, 1.13, -0.03], [s * 0.35, 1.01, -0.26], 0.05, NAVY, 0.044, true);
    r.add("matte", box(0.085, 0.075, 0.12, 0.033, 3), "#4a2d1c", [s * 0.35, 0.995, -0.3], [0.3, s * 0.3, 0]);
    r.rod("cloth", [s * 0.1, 0.94, 0.2], [s * 0.2, 0.74, -0.16], 0.085, DENIM, 0.07, true);
    r.rod("cloth", [s * 0.2, 0.74, -0.16], [s * 0.24, 0.42, 0.1], 0.064, DENIM, 0.05, true);
    r.add("matte", blob([[-0.12, 0.33], [-0.11, 0.42], [0, 0.43], [0.13, 0.385], [0.15, 0.33]], 0.09, 0.035, 4), "#f1ece2", [s * 0.255, 0.01, 0.08]);
  });
  /* backpack with a laptop pocket */
  r.add("cloth", box(0.27, 0.36, 0.14, 0.055, 4), "#3a4058", [0, 1.18, 0.4], [-0.22, 0, 0]);
  r.add("cloth", box(0.2, 0.16, 0.06, 0.028, 3), "#2b3048", [0, 1.09, 0.475], [-0.22, 0, 0]);
  r.add("metal", box(0.12, 0.012, 0.01, 0.004, 1), "#d9b36a", [0, 1.17, 0.504], [-0.22, 0, 0]);
  lean.add(r.group(m));
  const head = new THREE.Group(),
    h = new Kit();
  head.position.set(0, 1.46, 0.1);
  h.add("matte", ball(0.125, 22, 16), SKIN, [0, 0.05, -0.03], [0, 0, 0], [0.92, 1.05, 1]);
  h.add("matte", ball(0.108, 20, 12), "#1c1411", [0, -0.008, -0.055], [0, 0, 0], [0.98, 0.72, 1]);
  h.add("paint", new THREE.SphereGeometry(0.168, 30, 18, 0, TAU, 0, Math.PI * 0.62), NAVY, [0, 0.085, 0], [0.16, 0, 0]);
  h.add("matte", new THREE.TorusGeometry(0.157, 0.012, 8, 34), DARK, [0, 0.026, 0.01], [Math.PI / 2 + 0.16, 0, 0]);
  h.add("paint", new THREE.TorusGeometry(0.166, 0.012, 6, 30, Math.PI * 1.12), CREAM, [0.028, 0.085, 0], [0.16, Math.PI / 2, 0], [1, 1, 0.8]);
  h.add("paint", new THREE.TorusGeometry(0.166, 0.012, 6, 30, Math.PI * 1.12), accent, [-0.028, 0.085, 0], [0.16, Math.PI / 2, 0], [1, 1, 0.8]);
  h.add("glass", new THREE.SphereGeometry(0.173, 24, 10, Math.PI * 1.18, Math.PI * 0.64, Math.PI * 0.4, Math.PI * 0.24), "#171b28", [0, 0.085, 0]);
  head.add(h.group(m));
  lean.add(head);
  /* scarf that streams in the wind */
  const N = 12,
    sg = new THREE.PlaneGeometry(1, 1, 1, N),
    scarf = new THREE.Mesh(sg, bendable(new THREE.MeshStandardMaterial({ color: accent, roughness: 1, side: THREE.DoubleSide, bumpMap: m.bump })));
  scarf.castShadow = true;
  scarf.frustumCulled = false;
  lean.add(scarf);
  const knot = new Kit().add("cloth", new THREE.TorusGeometry(0.115, 0.04, 10, 24), accent, [0, 1.42, 0.12], [Math.PI / 2 - 0.2, 0, 0]).group(m);
  lean.add(knot);
  const flutter = (t: number, speed: number, side: number) => {
    const p = sg.attributes.position,
      lift = Math.min(1, speed / 24);
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        w = Math.sin(t * (5 + speed * 0.45) - u * 6.5) * 0.09 * u * (0.4 + lift),
        x = -0.06 + side * u * 0.3 + w,
        y = 1.44 - u * 0.5 * (1 - lift) + Math.sin(t * 7 - u * 5) * 0.035 * u + lift * u * 0.03,
        z = 0.22 + u * (0.2 + lift * 0.58);
      p.setXYZ(i * 2, x, y + 0.05, z);
      p.setXYZ(i * 2 + 1, x + 0.015, y - 0.055, z);
    }
    p.needsUpdate = true;
    sg.computeVertexNormals();
  };
  return { root, lean, fork, front, back, head, flutter };
}

/* ---------- traffic ---------- */
const tyre = (k: Kit, x: number, y: number, z: number, r: number, w: number) => {
  k.add("matte", new THREE.TorusGeometry(r * 0.76, r * 0.27, 10, 22), DARK, [x, y, z], [0, Math.PI / 2, 0], [1, 1, w / (r * 0.54)]);
  k.add("metal", cyl(r * 0.6, r * 0.6, w * 0.7, 18), "#a5a8af", [x, y, z], [0, 0, Math.PI / 2]);
};
function rickshaw(body: string) {
  const k = new Kit();
  k.add("paint", slab([[-1.2, 0.35], [-1.25, 0.95], [0.5, 0.95], [1.05, 0.9], [1.3, 0.55], [1.25, 0.32]], 1.36, 0.08), body);
  k.add("cloth", slab([[-1.24, 1.72], [-1.16, 1.86], [0.2, 1.9], [0.55, 1.74], [0.5, 1.68], [-1.24, 1.66]], 1.42, 0.05), "#e6b23a");
  k.add("cloth", box(1.38, 0.8, 0.09, 0.04, 3), "#e6b23a", [0, 1.34, 1.2]);
  k.add("glass", box(0.72, 0.3, 0.06, 0.03, 3), "#232a35", [0, 1.45, 1.24]);
  k.add("paint", slab([[0.5, 0.9], [0.56, 1.72], [0.62, 1.72], [1.02, 0.9]], 1.24, 0.03), body);
  k.add("glass", box(1.06, 0.62, 0.03, 0.02), "#8fa2b4", [0, 1.32, -0.83], [-0.45, 0, 0]);
  k.pair((s) => {
    k.rod("metal", [s * 0.64, 0.92, 0.2], [s * 0.64, 1.7, 0.2], 0.025, DARK);
    k.add("metal", box(0.16, 0.11, 0.04, 0.02, 3), STEEL, [s * 0.52, 0.72, 1.26]);
    k.add("glow", box(0.12, 0.075, 0.02, 0.01), "#ff2a1a", [s * 0.52, 0.72, 1.285]);
    k.add("glow", ball(0.075), "#ffe6b0", [s * 0.36, 0.78, -1.2]);
    tyre(k, s * 0.56, 0.24, 0.78, 0.24, 0.15);
  });
  k.add("metal", box(1.3, 0.07, 0.07, 0.03), STEEL, [0, 0.42, 1.3]);
  k.add("cloth", box(1.1, 0.42, 0.2, 0.08, 3), "#7b2c2c", [0, 1.05, 0.95]);
  tyre(k, 0, 0.24, -1.02, 0.24, 0.13);
  return k;
}
function truck(cab: string) {
  const k = new Kit();
  k.add("paint", box(2.3, 1.75, 1.7, 0.16, 4), cab, [0, 1.55, -2.55]);
  k.add("paint", box(2.34, 0.42, 1.66, 0.14, 3), "#f0dfc2", [0, 2.6, -2.42]);
  k.add("glass", box(2, 0.74, 0.06, 0.05, 3), "#232a35", [0, 1.86, -3.4]);
  k.add("matte", box(2, 0.18, 5.8, 0.05), DARK, [0, 0.72, 0]);
  k.add("paint", box(2.45, 0.12, 4.35, 0.04), "#2b5d50", [0, 0.94, 0.95]);
  /* wooden sides with painted planks and steel ribs */
  for (let i = 0; i < 4; i++) {
    const c = ["#a63d2a", "#e0a13a", "#2b5d50", "#a63d2a"][i];
    k.pair((s) => k.add("wall", box(0.09, 0.38, 4.3, 0.025), c, [s * 1.18, 1.22 + i * 0.4, 0.95]));
    k.add("wall", box(2.36, 0.38, 0.09, 0.025), c, [0, 1.22 + i * 0.4, 3.08]);
  }
  for (let i = 0; i < 6; i++) k.pair((s) => k.add("metal", box(0.05, 1.68, 0.09, 0.015), "#6d7078", [s * 1.24, 1.82, -1 + i * 0.8]));
  k.add("cloth", ball(1, 22, 12), "#c9ad7c", [0, 2.55, 0.95], [0, 0, 0], [1.08, 0.55, 2.05]);
  k.pair((s) => {
    k.add("metal", box(0.2, 0.12, 0.05, 0.02), STEEL, [s * 0.9, 0.82, 3.12]);
    k.add("glow", box(0.16, 0.08, 0.03, 0.015), "#ff2a1a", [s * 0.9, 0.82, 3.15]);
    k.add("glow", ball(0.11), "#ffe6b0", [s * 0.8, 1, -3.4]);
    for (const z of [-2.3, 1.4, 2.45]) tyre(k, s * 0.98, 0.46, z, 0.46, 0.3);
    k.add("matte", box(0.5, 0.4, 0.03, 0.01), "#1d1e23", [s * 0.86, 0.5, 3.02]);
  });
  k.add("metal", box(2.3, 0.14, 0.1, 0.04), "#8d9097", [0, 0.62, 3.16]);
  return k;
}
function car(paint: string) {
  const k = new Kit();
  k.add("paint", slab([[-1.85, 0.36], [-1.92, 0.82], [-1.72, 0.94], [0.7, 0.96], [1.72, 0.8], [1.92, 0.58], [1.86, 0.34]], 1.66, 0.13, 5), paint);
  k.add("glass", slab([[-1.62, 0.9], [-1.32, 1.4], [-0.1, 1.47], [0.42, 1.36], [1, 0.9]], 1.44, 0.1, 4), "#1c222d");
  k.add("paint", slab([[-1.36, 1.38], [-1.2, 1.47], [-0.1, 1.51], [0.34, 1.42], [0.3, 1.37]], 1.34, 0.045), paint);
  k.pair((s) => {
    k.rod("paint", [s * 0.7, 0.93, 1.64], [s * 0.62, 1.42, 1.3], 0.035, paint);
    k.add("glow", box(0.3, 0.1, 0.05, 0.025, 3), "#ff2a1a", [s * 0.6, 0.76, 1.91]);
    k.add("glow", box(0.32, 0.1, 0.06, 0.03, 3), "#ffe6b0", [s * 0.58, 0.64, -1.9]);
    k.add("paint", box(0.2, 0.13, 0.12, 0.05, 3), paint, [s * 0.92, 1, -0.62]);
    for (const z of [-1.18, 1.16]) tyre(k, s * 0.76, 0.32, z, 0.32, 0.2);
  });
  k.add("matte", box(1.6, 0.14, 0.1, 0.04), "#2a2c33", [0, 0.44, 1.9]);
  k.add("paint", box(0.46, 0.12, 0.03, 0.01), "#efe9dc", [0, 0.62, 1.93]);
  return k;
}
function cow(coat: string) {
  const k = new Kit(),
    far = "#3a2a22";
  k.add("cloth", new THREE.CapsuleGeometry(0.34, 0.85, 8, 20), coat, [0, 1.02, 0], [Math.PI / 2, 0, 0], [0.95, 1, 1.12]);
  k.add("cloth", ball(0.26), coat, [0, 1.38, -0.42], [0, 0, 0], [0.75, 0.8, 1]);
  k.rod("cloth", [0, 1.15, -0.62], [0, 1.45, -0.95], 0.19, coat, 0.15, true);
  k.add("cloth", box(0.24, 0.26, 0.46, 0.1, 5), coat, [0, 1.5, -1.12], [0.45, 0, 0]);
  k.add("cloth", box(0.19, 0.17, 0.16, 0.07, 4), "#c99a84", [0, 1.39, -1.31], [0.45, 0, 0]);
  k.pair((s) => {
    k.rod("matte", [s * 0.1, 1.62, -0.98], [s * 0.2, 1.82, -1.02], 0.035, "#e9dcc0", 0.022, true);
    k.rod("matte", [s * 0.2, 1.82, -1.02], [s * 0.15, 1.98, -1.06], 0.022, far, 0.008, true);
    k.add("cloth", ball(0.1), coat, [s * 0.22, 1.54, -0.98], [0, 0, s * 0.5], [1.4, 0.45, 0.8]);
    k.add("glass", ball(0.024), "#0c0a0a", [s * 0.122, 1.55, -1.13]);
    for (const z of [-0.5, 0.52]) {
      k.rod("cloth", [s * 0.2, 0.85, z], [s * 0.19, 0.12, z + 0.03], 0.1, coat, 0.06, true);
      k.add("matte", cyl(0.062, 0.078, 0.11), far, [s * 0.19, 0.055, z + 0.03]);
    }
  });
  k.rod("cloth", [0, 1.22, 0.76], [0.05, 0.6, 0.86], 0.026, coat, 0.016, true);
  k.add("cloth", ball(0.06), far, [0.05, 0.54, 0.87], [0, 0, 0], [0.8, 1.6, 0.8]);
  k.add("metal", ball(0.055), "#d9a441", [0, 1.02, -0.92]);
  return k;
}
export interface TrafficKind {
  name: string;
  half: [number, number];
  height: number;
  speed: number;
  make: () => THREE.Group;
}
export function buildTraffic(m: Materials): TrafficKind[] {
  const back = label("HORN OK PLEASE", { w: 512, h: 200, bg: "#23483f", fg: "#ffe2a0", max: 92, line: "#e0a13a" }),
    sign = bendable(new THREE.MeshStandardMaterial({ map: back, roughness: 0.75, bumpMap: m.bump })),
    /* build each variation once, then reuse its geometry */
    from = (kits: Kit[], extra?: (g: THREE.Group) => void) => {
      const all = kits.map((k) => k.group(m));
      if (extra) all.forEach(extra);
      let i = 0;
      return () => all[i++ % all.length].clone();
    };
  return [
    { name: "rickshaw", half: [0.72, 1.35], height: 1.9, speed: 9, make: from([rickshaw("#23694f"), rickshaw("#1f5a4c")]) },
    {
      name: "truck", half: [1.25, 3.4], height: 3.2, speed: 8,
      make: from([truck("#c2541e"), truck("#2f5f86")], (g) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.74), sign);
        p.position.set(0, 1.62, 3.14);
        g.add(p);
      }),
    },
    { name: "car", half: [0.88, 1.95], height: 1.5, speed: 13, make: from(["#e9e4da", "#8a2a2e", "#33507c", "#5c6068"].map(car)) },
    { name: "cow", half: [0.45, 1.05], height: 1.5, speed: 0, make: from([cow("#e6dccb"), cow("#a8714a")]) },
  ];
}

/* ---------- the street ---------- */
/** Shop with a home above it. Front faces +x (the road is to its right); mirrored for the other side. */
function shophouse(o: { wall: string; trim: string; awning: string; floors: number; w: number; modern?: boolean; seed: number }) {
  const k = new Kit(),
    r = seeded(o.seed),
    { w, floors } = o,
    D = 6.4,
    F = 3.1,
    H = F * floors;
  k.add("wall", box(D, H, w, 0.12), o.wall, [-D / 2, H / 2, 0]);
  k.add("wall", box(D + 0.35, 0.34, w + 0.24, 0.1), o.trim, [-D / 2 + 0.05, H + 0.1, 0]);
  k.add("wall", box(0.24, 0.85, w, 0.07), o.wall, [-0.1, H + 0.6, 0]);
  /* shop front */
  k.add("matte", box(0.12, 2.35, w - 1.1, 0.04), "#241a17", [0.02, 1.4, 0]);
  k.add("lamp", box(0.05, 1.5, w - 1.6, 0.02), "#8a5a2c", [0.07, 1.75, 0]);
  k.add("wall", box(0.75, 0.24, w - 0.2, 0.06), o.trim, [0.32, 0.12, 0]);
  /* goods: sacks, crates, pots */
  for (let i = 0; i < 6; i++) {
    const z = -w / 2 + 0.9 + (i * (w - 1.8)) / 5,
      t = r();
    if (t < 0.36) k.add("cloth", ball(0.26, 14, 10), "#b99a68", [0.5, 0.46, z], [0, 0, 0], [0.9, 1.05, 0.95]);
    else if (t < 0.72) {
      k.add("wall", box(0.5, 0.34, 0.6, 0.03), "#8b5e34", [0.48, 0.41, z]);
      for (let j = 0; j < 5; j++) k.add("paint", ball(0.09, 10, 8), ["#d8902a", "#a63327", "#6f8d34"][i % 3], [0.36 + (j % 3) * 0.12, 0.62, z - 0.18 + (j % 2) * 0.17 + j * 0.05]);
    } else k.add("matte", new THREE.LatheGeometry([[0, 0], [0.16, 0], [0.26, 0.2], [0.2, 0.4], [0.12, 0.46], [0.16, 0.54]].map(([a, b]) => new THREE.Vector2(a, b)), 18), "#a4532f", [0.5, 0.24, z]);
  }
  if (o.modern) k.add("paint", box(0.32, 0.72, w - 0.7, 0.08, 3), o.awning, [0.2, 2.86, 0]);
  else {
    /* scalloped awning on two poles */
    const n = Math.round(w / 0.62),
      s = (w - 0.4) / n;
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? "#efe2c8" : o.awning,
        z = -w / 2 + 0.2 + s * (i + 0.5);
      k.add("cloth", box(1.65, 0.05, s, 0.02, 1), c, [0.82, 2.72, z], [0, 0, -0.32]);
      k.add("cloth", cyl(s / 2, s / 2, 0.045, 14), c, [1.6, 2.44, z], [0, 0, Math.PI / 2], [1, 1, 1]);
    }
    k.pair((q) => k.rod("metal", [1.52, 0, q * (w / 2 - 0.35)], [1.52, 2.5, q * (w / 2 - 0.35)], 0.03, "#5c4633"));
    k.add("paint", box(0.12, 0.62, w - 1, 0.05, 3), o.trim, [0.1, 3.22, 0]);
  }
  /* upper floors: framed windows, shutters, balcony */
  for (let f = 1; f < floors; f++) {
    const n = Math.max(2, Math.round(w / 2.1)),
      y = F * f + 1.72;
    for (let i = 0; i < n; i++) {
      const z = -w / 2 + ((i + 0.5) * w) / n,
        lit = r() < 0.62;
      k.add("wall", box(0.16, 1.62, 1.16, 0.05), o.trim, [0.04, y, z]);
      k.add(lit ? "lamp" : "glass", box(0.1, 1.32, 0.86, 0.03), lit ? "#a8743a" : "#28303c", [0.09, y, z]);
      k.add("wall", box(0.12, 0.05, 0.86, 0.015, 1), o.trim, [0.1, y + 0.1, z]);
      k.add("wall", box(0.4, 0.09, 1.34, 0.035), o.trim, [0.16, y - 0.86, z]);
      if (!o.modern) k.pair((q) => k.add("wall", box(0.05, 1.3, 0.42, 0.02), o.awning, [0.24, y, z + q * 0.68], [0, q * 0.55, 0]));
      else if (i % 2 === 0) k.add("matte", box(0.34, 0.42, 0.8, 0.05), "#d9d6cd", [0.24, y - 1.12, z]);
    }
    if (f === 1 && !o.modern) {
      k.add("wall", box(0.95, 0.13, w * 0.8, 0.05), o.trim, [0.46, F + 0.42, 0]);
      k.rod("metal", [0.88, F + 1.2, -w * 0.39], [0.88, F + 1.2, w * 0.39], 0.03, "#4a3a2e");
      for (let i = 0; i < 13; i++) k.rod("metal", [0.88, F + 0.46, -w * 0.39 + (i * w * 0.78) / 12], [0.88, F + 1.2, -w * 0.39 + (i * w * 0.78) / 12], 0.014, "#4a3a2e");
    }
  }
  /* roof clutter */
  k.add("matte", cyl(0.62, 0.66, 1.2, 22), "#23242a", [-2.4, H + 0.95, w * 0.18]);
  k.add("matte", cyl(0.2, 0.62, 0.2, 22), "#23242a", [-2.4, H + 1.62, w * 0.18]);
  k.rod("metal", [-1.2, H, -w * 0.3], [-1.2, H + 2.4, -w * 0.3], 0.025, "#8d9097");
  k.add("metal", new THREE.SphereGeometry(0.42, 16, 6, 0, TAU, 0, 0.9), "#b9bcc2", [-1, H + 1.9, -w * 0.3], [0.4, 0, -0.9]);
  return k;
}
const tree = (seed: number) => {
  const k = new Kit(),
    r = seeded(seed);
  k.rod("wall", [0, 0, 0], [0.12, 2.1, 0.05], 0.26, "#6b4a32", 0.17);
  k.rod("wall", [0.12, 2, 0.05], [0.9, 3.4, 0.3], 0.13, "#6b4a32", 0.07);
  k.rod("wall", [0.12, 2, 0.05], [-0.7, 3.5, -0.3], 0.12, "#6b4a32", 0.06);
  for (let i = 0; i < 13; i++) {
    const a = r() * TAU,
      d = r() * 1.7,
      g = mergeVertices(new THREE.IcosahedronGeometry(0.75 + r() * 0.7, 2).deleteAttribute("normal").deleteAttribute("uv")),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      /* ragged edges, so leaves catch light in clumps */
      const n = 0.86 + 0.3 * Math.abs(Math.sin(p.getX(j) * 9.1 + p.getY(j) * 7.3 + i) * Math.cos(p.getZ(j) * 8.7));
      p.setXYZ(j, p.getX(j) * n, p.getY(j) * n * 0.85, p.getZ(j) * n);
    }
    g.computeVertexNormals();
    k.add("cloth", g, ["#4e6b2c", "#5d7a33", "#435e28"][i % 3], [Math.cos(a) * d, 3.5 + r() * 1.7, Math.sin(a) * d]);
  }
  return k;
};
const palm = () => {
  const k = new Kit();
  let px = 0,
    py = 0;
  for (let i = 0; i < 9; i++) {
    const nx = 0.02 * i * i,
      ny = py + 0.72;
    k.rod("wall", [px, py, 0], [nx, ny, 0], 0.2 - i * 0.009, "#7d6148", 0.17 - i * 0.009);
    k.add("wall", new THREE.TorusGeometry(0.17 - i * 0.008, 0.03, 6, 14), "#5e4632", [nx, ny, 0], [Math.PI / 2, 0, 0]);
    [px, py] = [nx, ny];
  }
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU,
      droop = i % 2 ? 1 : 0.5;
    for (let j = 0; j < 6; j++) {
      const d = 0.3 + j * 0.44,
        y = py + 0.35 + Math.sin(j * 0.55) * 0.5 - droop * j * j * 0.055;
      k.add("cloth", box(0.56, 0.02, 0.62 * Math.sin(((j + 1) / 7.5) * Math.PI) + 0.1, 0.008, 1), i % 3 ? "#5f7a35" : "#728a3c", [px + Math.cos(a) * d, y, Math.sin(a) * d], [0, -a, 0.35 - j * 0.17 * droop]);
    }
  }
  k.pair((s) => k.add("matte", ball(0.15, 12, 10), "#6d7a2f", [px + s * 0.17, py + 0.1, s * 0.12]));
  return k;
};
export interface Prop {
  kit: () => Kit;
  shadow: boolean;
}
/** Everything that repeats along the road. */
export const PROPS: Record<string, Prop> = {
  haveli: { shadow: true, kit: () => shophouse({ wall: "#e0c9a4", trim: "#a8673c", awning: "#b1532f", floors: 3, w: 8.4, seed: 3 }) },
  pink: { shadow: true, kit: () => shophouse({ wall: "#cf8f78", trim: "#efe0c6", awning: "#2f6a63", floors: 2, w: 7.2, seed: 8 }) },
  blue: { shadow: true, kit: () => shophouse({ wall: "#8fa6bd", trim: "#e9e2d2", awning: "#a8562c", floors: 3, w: 6.6, seed: 15 }) },
  studio: { shadow: true, kit: () => shophouse({ wall: "#d9d5cb", trim: "#3b4252", awning: "#27539b", floors: 4, w: 9, modern: true, seed: 21 }) },
  office: { shadow: true, kit: () => shophouse({ wall: "#a9b0b5", trim: "#f0ece2", awning: "#23694f", floors: 3, w: 10, modern: true, seed: 34 }) },
  tree: { shadow: true, kit: () => tree(5) },
  neem: { shadow: true, kit: () => tree(12) },
  palm: { shadow: true, kit: palm },
  bush: {
    shadow: false,
    kit: () => {
      const k = new Kit(),
        r = seeded(4);
      for (let i = 0; i < 22; i++) {
        const a = r() * TAU;
        k.add("cloth", new THREE.ConeGeometry(0.035, 0.5 + r() * 0.5, 4), i % 3 ? "#8a8a45" : "#b59a58", [Math.cos(a) * r() * 0.5, 0.3, Math.sin(a) * r() * 0.5], [(r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9]);
      }
      k.add("matte", ball(0.2, 10, 8), "#8b7a66", [0.4, 0.08, 0.2], [0, 1, 0], [1.3, 0.7, 1]);
      return k;
    },
  },
  /* street lamp leaning over the road, for the left side */
  lamp: {
    shadow: true,
    kit: () => {
      const k = new Kit();
      k.add("metal", cyl(0.12, 0.17, 0.5, 14), "#4a4f58", [0, 0.25, 0]);
      k.rod("metal", [0, 0.4, 0], [0, 6, 0], 0.075, "#5b616b", 0.05);
      k.rod("metal", [0, 6, 0], [1.6, 6.5, 0], 0.045, "#5b616b", 0.035);
      k.add("metal", box(0.85, 0.13, 0.3, 0.06, 3), "#5b616b", [1.95, 6.5, 0]);
      k.add("lamp", box(0.62, 0.05, 0.2, 0.02), "#ffd79a", [1.97, 6.42, 0]);
      return k;
    },
  },
  /* pole plus the wires to the next one, 30 m on */
  pole: {
    shadow: false,
    kit: () => {
      const k = new Kit();
      k.rod("wall", [0, 0, 0], [0, 8, 0], 0.15, "#8c8377", 0.1);
      k.add("wall", box(2, 0.14, 0.14, 0.03), "#6f665b", [0, 7.4, 0]);
      [-0.85, 0, 0.85].forEach((x, j) => {
        k.add("matte", cyl(0.05, 0.07, 0.18, 10), "#d9d3c5", [x, 7.56, 0]);
        const pts = Array.from({ length: 11 }, (_, i) => new THREE.Vector3(x, 7.62 - Math.sin((i / 10) * Math.PI) * (0.9 + j * 0.15), -i * 3));
        k.add("matte", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.014, 4), "#1c1c20");
      });
      return k;
    },
  },
  /* festival flags across the street */
  flags: {
    shadow: false,
    kit: () => {
      const k = new Kit(),
        n = 21;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1),
          x = (u - 0.5) * 15,
          y = 6.9 - Math.sin(u * Math.PI) * 1.5;
        k.add("cloth", new THREE.CylinderGeometry(0.3, 0.02, 0.52, 3, 1), ["#d0861f", "#f0dfc2", "#a63d2a", "#2b5d50"][i % 4], [x, y - 0.27, 0], [0, 0, 0], [1, 1, 0.06]);
        if (i) k.rod("matte", [x - 15 / (n - 1), 6.9 - Math.sin((i - 1) / (n - 1) * Math.PI) * 1.5, 0], [x, y, 0], 0.012, "#2a2320");
      }
      return k;
    },
  },
  stone: {
    shadow: true,
    kit: () => {
      const k = new Kit();
      k.add("wall", box(0.36, 0.55, 0.2, 0.05), "#efe9dc", [0, 0.27, 0]);
      k.add("wall", cyl(0.18, 0.18, 0.2, 20), "#e0a02c", [0, 0.56, 0], [Math.PI / 2, 0, 0]);
      return k;
    },
  },
  kerb: {
    shadow: false,
    kit: () => {
      const k = new Kit();
      for (let i = 0; i < 4; i++) k.add("wall", box(0.34, 0.26, 1.97, 0.05), i % 2 ? "#e9e3d6" : "#2b2c31", [0, 0.08, 3 - i * 2]);
      return k;
    },
  },
  chai: {
    shadow: true,
    kit: () => {
      const k = new Kit();
      k.add("wall", box(1.1, 0.9, 2.1, 0.06), "#2f6a63", [0, 0.62, 0]);
      k.add("wall", box(1.3, 0.08, 2.3, 0.03), "#8b5e34", [0, 1.1, 0]);
      k.pair((s) => k.rod("wall", [-0.45, 1.1, s * 0.95], [-0.45, 2.4, s * 0.95], 0.035, "#6b4a32"));
      k.add("cloth", box(1.9, 0.07, 2.6, 0.03), "#d0861f", [0, 2.42, 0], [0, 0, -0.14]);
      k.add("metal", cyl(0.2, 0.16, 0.24, 20), STEEL, [0.1, 1.27, -0.4]);
      for (let i = 0; i < 6; i++) k.add("glass", cyl(0.045, 0.035, 0.11, 10), "#a8632c", [0.3, 1.2, 0.05 + i * 0.13]);
      k.add("lamp", ball(0.08, 12, 8), "#ffcf87", [0.2, 2.18, 0.3]);
      for (const z of [-0.7, 0.7]) tyre(k, 0.56, 0.3, z, 0.3, 0.05);
      return k;
    },
  },
};

/** A bevelled rainbow arch over the road, the same shape as the wallpaper. */
export function buildGate(m: Materials, title: string, accent: string, final = false) {
  const k = new Kit(),
    g = new THREE.Group();
  [["#dfe6ee", 9.2, 8.35], [accent, 8.3, 7.5], ["#f0dfc2", 7.45, 6.95]].forEach(([c, ro, ri], i) => {
    const s = new THREE.Shape(),
      a = +ro - 0.07,
      b = +ri + 0.07;
    s.moveTo(-a, -1);
    s.lineTo(-a, 1.4);
    s.absarc(0, 1.4, a, Math.PI, 0, true);
    s.lineTo(a, -1);
    s.lineTo(b, -1);
    s.lineTo(b, 1.4);
    s.absarc(0, 1.4, b, 0, Math.PI, false);
    s.lineTo(-b, -1);
    const d = 1.5 - i * 0.35;
    k.add(i === 1 ? "paint" : "wall", new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 40 }), c, [0, 0, -d / 2]);
  });
  k.add("paint", box(8.6, 1.5, 0.4, 0.16, 5), NAVY, [0, 7.1, 0.75]);
  for (let i = 0; i < 15; i++) k.pair((s) => k.add("lamp", ball(0.07, 10, 8), "#ffd48a", [-4 + (i * 8) / 14, 7.1 + s * 0.6, 0.98]));
  g.add(k.group(m));
  const t = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 1.1),
    bendable(new THREE.MeshBasicMaterial({ map: label(title, { w: 1024, h: 144, fg: "#fff0d2", max: final ? 104 : 96, pad: 10 }), transparent: true, color: new THREE.Color(1.7, 1.7, 1.7) })),
  );
  t.position.set(0, 7.1, 0.97);
  t.frustumCulled = false;
  g.add(t);
  return g;
}

/** Roadside hoarding with a project's picture and name. */
export function buildBoard(m: Materials, title: string, image: HTMLImageElement) {
  const g = new THREE.Group(),
    k = new Kit(),
    c = Object.assign(document.createElement("canvas"), { width: 768, height: 512 }),
    x = c.getContext("2d")!,
    s = Math.max(768 / (image.width || 1), 384 / (image.height || 1));
  k.add("paint", box(6.9, 4.7, 0.3, 0.1, 3), NAVY, [0, 4.6, 0]);
  k.pair((q) => {
    k.rod("metal", [q * 2.4, 0, -0.3], [q * 2.4, 6.6, -0.3], 0.12, "#5b616b");
    k.rod("metal", [q * 2.4, 0, -1.9], [q * 2.4, 4.6, -0.3], 0.07, "#5b616b");
    k.rod("metal", [q * 1.6, 7, 0.1], [q * 1.6, 7.3, 0.9], 0.03, "#5b616b");
    k.add("lamp", box(0.7, 0.1, 0.2, 0.04), "#ffdca0", [q * 1.6, 7.26, 0.9], [0.5, 0, 0]);
  });
  g.add(k.group(m));
  x.fillStyle = "#1b2036";
  x.fillRect(0, 0, 768, 512);
  if (image.width) {
    x.save();
    x.beginPath();
    x.rect(0, 0, 768, 384);
    x.clip();
    x.drawImage(image, (768 - image.width * s) / 2, (384 - image.height * s) / 2, image.width * s, image.height * s);
    x.restore();
  }
  const cap = label(title, { w: 768, h: 128, bg: "#f3ead6", fg: "#1b2036", max: 56, pad: 22 });
  x.drawImage(cap.image as HTMLCanvasElement, 0, 384);
  cap.dispose();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(6.55, 4.37),
    bendable(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, roughnessMap: m.rough, emissive: "#fff", emissiveMap: t, emissiveIntensity: 0.16 })),
  );
  face.position.set(0, 4.6, 0.17);
  face.frustumCulled = false;
  g.add(face);
  return g;
}

export function buildCoin(m: Materials, text: string, accent: string) {
  const g = new Kit()
    .add("metal", cyl(0.5, 0.5, 0.07, 44), "#e2ab45", [0, 0, 0], [Math.PI / 2, 0, 0])
    .add("metal", new THREE.TorusGeometry(0.5, 0.055, 12, 44), "#f3c768")
    .group(m);
  const map = label(text, { w: 256, h: 256, bg: accent, fg: "#fff6e2", max: 78, pad: 38 }),
    face = bendable(new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.3, emissive: "#fff", emissiveMap: map, emissiveIntensity: 0.35 }));
  for (const s of [0, Math.PI]) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.455, 36), face);
    d.rotation.y = s;
    d.position.z = s ? -0.039 : 0.039;
    d.frustumCulled = false;
    g.add(d);
  }
  return g;
}
/** The parcel that unlocks a project. */
export function buildParcel(m: Materials, accent: string) {
  const k = new Kit();
  k.add("paint", box(0.95, 0.7, 0.8, 0.09, 4), accent);
  k.add("cloth", box(0.16, 0.72, 0.82, 0.05, 2), CREAM);
  k.add("cloth", box(0.97, 0.72, 0.16, 0.05, 2), CREAM);
  k.pair((s) => k.add("cloth", new THREE.TorusGeometry(0.14, 0.045, 8, 18), CREAM, [s * 0.14, 0.42, 0], [0, 0, s * 0.5], [1.2, 0.8, 1]));
  return k.group(m);
}
export function buildRamp(m: Materials) {
  const k = new Kit();
  k.add("wall", slab([[-3, 0], [3, 1.15], [3, 0]], 2.8, 0.03), "#6b4a32");
  for (let i = 0; i < 12; i++) k.add("wall", box(2.9, 0.07, 0.46, 0.02), i % 2 ? "#a87945" : "#94683a", [0, 0.1 + i * 0.0965, 2.76 - i * 0.505], [0.19, 0, 0]);
  k.pair((s) => k.add("paint", box(0.1, 0.09, 6.05, 0.03), "#e9ab35", [s * 1.4, 0.64, 0], [0.19, 0, 0]));
  return k.group(m);
}
