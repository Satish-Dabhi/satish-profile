/** Building blocks: one set of physical materials, and a kit that merges bevelled parts into a few meshes. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { plaster, stains, wear } from "./textures";

/** Bends the far road left/right and up/down on screen. Shadows and light still use the straight world. */
export const bend = { value: new THREE.Vector2() };
export const BEND = `float bz = max(0., -mvPosition.z - 9.); mvPosition.xy += uBend*bz*bz; gl_Position = projectionMatrix*mvPosition;`;
export function bendable<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (s) => {
    s.uniforms.uBend = bend;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec2 uBend;")
      .replace("#include <project_vertex>", `#include <project_vertex>\n${BEND}`);
  };
  return m;
}

export type Surface = "paint" | "metal" | "matte" | "wall" | "cloth" | "glass" | "glow" | "lamp";

export function createMaterials() {
  const rough = wear(),
    bump = plaster(),
    stain = stains();
  /** How bright lamps and windows are: 0 by day, 1 at night. */
  const night = { value: 0 };
  const lamp = bendable(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }));
  const compile = lamp.onBeforeCompile;
  lamp.onBeforeCompile = (s, r) => {
    compile.call(lamp, s, r);
    s.uniforms.uNight = night;
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uNight;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb*uNight*3.2;");
  };
  const std = (o: THREE.MeshStandardMaterialParameters) =>
      bendable(new THREE.MeshStandardMaterial({ vertexColors: true, ...o })),
    mats: Record<Surface, THREE.Material> = {
      /* lacquer over colour, with fingerprints and dust breaking up the shine */
      paint: bendable(
        new THREE.MeshPhysicalMaterial({
          vertexColors: true, roughness: 0.62, roughnessMap: rough, metalness: 0.15,
          clearcoat: 1, clearcoatRoughness: 0.34, clearcoatRoughnessMap: rough, bumpMap: rough, bumpScale: 0.12,
        }),
      ),
      metal: std({ metalness: 1, roughness: 0.52, roughnessMap: rough, bumpMap: rough, bumpScale: 0.25 }),
      matte: std({ roughness: 0.9, bumpMap: bump, bumpScale: 0.8 }),
      wall: std({ roughness: 0.96, map: stain, bumpMap: bump, bumpScale: 2.2 }),
      cloth: std({ roughness: 1, bumpMap: bump, bumpScale: 1.4 }),
      glass: std({ roughness: 0.16, roughnessMap: rough, metalness: 0.25 }),
      glow: bendable(new THREE.MeshBasicMaterial({ vertexColors: true })),
      lamp,
    };
  (mats.glow as THREE.MeshBasicMaterial).color.setScalar(2.6);
  return {
    ...mats,
    night,
    rough,
    bump,
    stain,
    dispose() {
      Object.values(mats).forEach((m) => m.dispose());
      [rough, bump, stain].forEach((t) => t.dispose());
    },
  };
}
export type Materials = ReturnType<typeof createMaterials>;

type V3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);
/**
 * A box with bevelled edges in 44 triangles. Every corner has one vertex per side, keeping that side's
 * normal, so the bevel shades as a smooth round edge without the cost of a rounded one.
 */
function chamfer(w: number, h: number, d: number, r: number) {
  const half = [w / 2, h / 2, d / 2],
    pos: number[] = [],
    nor: number[] = [],
    index: number[] = [];
  /* vertex id: 3 per corner, corner bits are x, y, z */
  for (let i = 0; i < 8; i++)
    for (let own = 0; own < 3; own++)
      for (let a = 0; a < 3; a++) {
        const s = (i >> a) & 1 ? 1 : -1;
        pos.push(s * (half[a] - (a === own ? 0 : r)));
        nor.push(a === own ? s : 0);
      }
  const at = (v: number) => pos.slice(v * 3, v * 3 + 3);
  /* wind each triangle so it faces away from the middle */
  const tri = (i: number, j: number, k: number) => {
    const [a, b, c] = [at(i), at(j), at(k)],
      u = b.map((q, n) => q - a[n]),
      t = c.map((q, n) => q - a[n]),
      out =
        (u[1] * t[2] - u[2] * t[1]) * (a[0] + b[0] + c[0]) +
        (u[2] * t[0] - u[0] * t[2]) * (a[1] + b[1] + c[1]) +
        (u[0] * t[1] - u[1] * t[0]) * (a[2] + b[2] + c[2]);
    index.push(...(out > 0 ? [i, j, k] : [i, k, j]));
  };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3,
      c = (a + 2) % 3,
      id = (sa: number, sb: number, sc: number, own: number) => ((sa << a) | (sb << b) | (sc << c)) * 3 + own;
    for (const s of [0, 1]) {
      tri(id(s, 0, 0, a), id(s, 1, 0, a), id(s, 1, 1, a));
      tri(id(s, 0, 0, a), id(s, 1, 1, a), id(s, 0, 1, a));
      /* the edge shared by side a and side b */
      for (const e of [0, 1]) {
        tri(id(s, e, 0, a), id(s, e, 0, b), id(s, e, 1, b));
        tri(id(s, e, 0, a), id(s, e, 1, b), id(s, e, 1, a));
      }
    }
  }
  for (let i = 0; i < 8; i++) tri(i * 3, i * 3 + 1, i * 3 + 2);
  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
/** Bevelled box. Only close-up parts ask for more than two segments and get a truly round edge. */
export const box = (w: number, h: number, d: number, r = 0.04, seg = 2) => {
  const k = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  return seg > 2 ? new RoundedBoxGeometry(w, h, d, seg, k) : chamfer(w, h, d, k);
};
export const cyl = (r1: number, r2: number, h: number, seg = 18) => new THREE.CylinderGeometry(r1, r2, h, seg);
export const ball = (r: number, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
/** A side profile (x forward, y up) given thickness and a rounded edge. */
export function slab(points: [number, number][], width: number, bevel = 0.04, seg = 3) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))),
    g = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.01, width - bevel * 2), bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, bevelOffset: -bevel, curveSegments: 10,
    });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(Math.PI / 2); // profile x now points along -z, the way everything drives
  return g;
}
/** Like slab, but the outline is smoothed through the points. */
export function blob(points: [number, number][], width: number, bevel: number, seg = 5) {
  const c = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y)), true, "catmullrom", 0.5);
  return slab(c.getPoints(points.length * 6).slice(0, -1).map((p) => [p.x, p.y]), width, bevel, seg);
}

export class Kit {
  private parts = new Map<Surface, THREE.BufferGeometry[]>();
  add(surface: Surface, geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
    const g = geo.clone();
    g.applyMatrix4(
      new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)),
    );
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = new Float32Array(p.count * 2),
      col = new Float32Array(p.count * 3),
      c = new THREE.Color(color),
      own = g.index && (g.attributes.uv as THREE.BufferAttribute | undefined);
    if (own) g.computeBoundingSphere();
    const wrap = own ? Math.max(1, Math.round(g.boundingSphere!.radius * 4)) : 1;
    for (let i = 0; i < p.count; i++) {
      /* box-mapped, so wear has the same scale on every part; one axis per face avoids seams */
      const f = g.index ? i : i - (i % 3),
        nx = Math.abs(n.getX(f)),
        ny = Math.abs(n.getY(f)),
        nz = Math.abs(n.getZ(f)),
        S = surface === "wall" ? 0.16 : 0.7;
      uv[i * 2] = (nx > ny && nx > nz ? p.getZ(i) : p.getX(i)) * S;
      uv[i * 2 + 1] = (ny > nx && ny > nz ? p.getZ(i) : p.getY(i)) * S;
      /* balls, tubes and rings keep their own wrapping, which has no seams to split */
      if (own) {
        uv[i * 2] = own.getX(i) * wrap;
        uv[i * 2 + 1] = own.getY(i) * wrap;
      }
      c.toArray(col, i * 3);
    }
    if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i));
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.clearGroups();
    if (!this.parts.has(surface)) this.parts.set(surface, []);
    this.parts.get(surface)!.push(g);
    geo.dispose();
    return this;
  }
  /** A tube between two points. */
  rod(surface: Surface, a: V3, b: V3, r: number, color: THREE.ColorRepresentation, r2 = r, caps = false) {
    const A = new THREE.Vector3(...a),
      d = new THREE.Vector3(...b).sub(A),
      len = d.length(),
      g = caps ? new THREE.CapsuleGeometry(r, len, 6, 14) : cyl(r2, r, len, 12);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    const m = A.addScaledVector(d, len / 2);
    return this.add(surface, g, color, [m.x, m.y, m.z]);
  }
  /** The same on the left and on the right. */
  pair(fn: (side: 1 | -1) => void) {
    fn(-1);
    fn(1);
    return this;
  }
  geometries(): [Surface, THREE.BufferGeometry][] {
    const out = [...this.parts].map(([s, list]): [Surface, THREE.BufferGeometry] => {
      const g = mergeGeometries(list)!;
      list.forEach((x) => x.dispose());
      return [s, g];
    });
    this.parts.clear();
    return out;
  }
  group(m: Materials, shadow = true) {
    const g = new THREE.Group();
    for (const [s, geo] of this.geometries()) {
      const mesh = new THREE.Mesh(geo, m[s]);
      mesh.castShadow = shadow && s !== "glow";
      mesh.receiveShadow = s !== "glow";
      mesh.frustumCulled = false;
      g.add(mesh);
    }
    return g;
  }
}
