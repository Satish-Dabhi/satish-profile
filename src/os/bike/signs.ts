/**
 * Satish's work along the road: projects on the shops, skills on street lamps and trees, banners overhead.
 * Every sign is a piece of one big picture, so all of them together cost two draw calls.
 */
import * as THREE from "three";

import { bendable, box, type Materials } from "./kit";
import { canvas, fitText, FONT, texture } from "./textures";

const W = 2048,
  NAVY = "#1b2036",
  CREAM = "#f3ead6";
type Rect = [u: number, v: number, w: number, h: number];
interface Sign {
  s: number;
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
  rect: Rect;
  frame: boolean;
}

export function createSigns(scene: THREE.Scene, m: Materials, o: { projects: { title: string; img: HTMLImageElement }[]; tech: string[]; accent: string; small: boolean }) {
  /* ---------- the picture sheet ---------- */
  const P = { w: 512, h: 512, n: 4 },
    K = { w: 336, h: 384, n: 6 },
    B = { w: 1024, h: 144, n: 2 },
    trios = Array.from({ length: Math.ceil(o.tech.length / 3) }, (_, i) => o.tech.slice(i * 3, i * 3 + 3).join(", ")),
    lines = [...o.projects.map((p) => p.title), ...trios],
    y1 = Math.ceil(o.projects.length / P.n) * P.h,
    y2 = y1 + Math.ceil(o.tech.length / K.n) * K.h,
    H = y2 + Math.ceil(lines.length / B.n) * B.h,
    k = Math.min(o.small ? 0.5 : 1, 4096 / H),
    [c, g] = canvas(W * k, Math.ceil(H * k));
  g.scale(k, k);
  const write = (text: string, x: number, y: number, w: number, h: number, max: number, color: string) => {
    const f = fitText(g, text, w, h, max);
    g.font = `700 ${f.size}px ${FONT}`;
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    f.lines.forEach((l, i) => g.fillText(l, x, y + (i - (f.lines.length - 1) / 2) * f.size * 1.06));
  };
  const at = (q: { w: number; h: number; n: number }, i: number, top: number) => [(i % q.n) * q.w, top + ((i / q.n) | 0) * q.h] as const,
    rect = (x: number, y: number, w: number, h: number): Rect => [(x + 2) / W, 1 - (y + h - 2) / H, (w - 4) / W, (h - 4) / H];
  const projects = o.projects.map((p, i) => {
    const [x, y] = at(P, i, 0),
      ih = 352,
      s = Math.max(P.w / (p.img.width || 1), ih / (p.img.height || 1));
    g.fillStyle = NAVY;
    g.fillRect(x, y, P.w, P.h);
    if (p.img.width) {
      g.save();
      g.beginPath();
      g.rect(x, y, P.w, ih);
      g.clip();
      g.drawImage(p.img, x + (P.w - p.img.width * s) / 2, y + (ih - p.img.height * s) / 2, p.img.width * s, p.img.height * s);
      g.restore();
    }
    g.fillStyle = CREAM;
    g.fillRect(x, y + ih, P.w, P.h - ih);
    write(p.title, x + P.w / 2, y + ih + 82, P.w - 40, 140, 66, NAVY);
    return { full: rect(x, y, P.w, P.h), photo: rect(x, y, P.w, ih) };
  });
  const skills = o.tech.map((t, i) => {
    const [x, y] = at(K, i, y1),
      dark = i % 2 > 0;
    g.fillStyle = dark ? NAVY : o.accent;
    g.fillRect(x, y, K.w, K.h);
    g.fillStyle = dark ? o.accent : NAVY;
    g.fillRect(x, y, K.w, 26);
    g.fillRect(x, y + K.h - 26, K.w, 26);
    write(t, x + K.w / 2, y + K.h / 2 + 4, K.w - 34, K.h - 90, 104, dark ? CREAM : NAVY);
    return rect(x, y, K.w, K.h);
  });
  const names = lines.map((t, i) => {
    const [x, y] = at(B, i, y2),
      list = i >= o.projects.length;
    g.fillStyle = list ? o.accent : NAVY;
    g.fillRect(x, y, B.w, B.h);
    write(t, x + B.w / 2, y + B.h / 2 + 4, B.w - 60, 124, 84, list ? NAVY : "#ffe9c4");
    return rect(x, y, B.w, B.h);
  });

  const sheet = texture(c, true, false),
    face = bendable(new THREE.MeshStandardMaterial({ map: sheet, emissiveMap: sheet, emissive: "#fff", emissiveIntensity: 0.32, roughness: 0.6 })),
    compile = face.onBeforeCompile;
  face.onBeforeCompile = (s, r) => {
    compile.call(face, s, r);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aRect;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = vEmissiveMapUv = aRect.xy + uv*aRect.zw;");
  };

  /* ---------- where they hang ---------- */
  const list: Sign[] = [];
  const shopN = [0, projects.length >> 1];
  let roadN = 0,
    skillN = 0,
    lineN = 0;
  const add = (s: number, x: number, y: number, w: number, h: number, rect: Rect, turn = 0, frame = true) => void list.push({ s, x, y, w, h, turn, rect, frame });
  const skill = () => skills[skillN++ % skills.length];

  let faces: THREE.InstancedMesh | null = null,
    frames: THREE.InstancedMesh | null = null,
    last = -1e9;
  const dummy = new THREE.Object3D(),
    out = new THREE.Vector3();
  return {
    /** A shop shows one project three ways: a sign facing the rider, its name over the door, and posters in the window. */
    shop(mid: number, side: number, width: number, modern: boolean) {
      const i = shopN[side < 0 ? 0 : 1]++ % projects.length,
        p = projects[i],
        turn = side < 0 ? Math.PI / 2 : -Math.PI / 2,
        front = (out: number) => side * (9.7 - out);
      add(mid - width / 2 + 0.35, side * 8.25, 5.5, 2.7, 2.7, p.full);
      if (modern) add(mid, front(0.44), 2.88, 4.7, 0.66, names[i], turn, false);
      else add(mid, front(0.24), 3.27, 4.4, 0.62, names[i], turn, false);
      for (const q of [-1, 1]) add(mid + q * 1.35, front(0.13), 1.72, 2, 1.375, p.photo, turn, false);
    },
    lamp: (s: number, x: number) => add(s - 0.12, x - Math.sign(x) * 0.98, 4, 1.6, 1.83, skill()),
    tree: (s: number, x: number, size: number) => add(s - 0.42 * size, x, 1.75, 1.6, 1.83, skill()),
    /** A project on two posts, for the open road. */
    hoarding(s: number, x: number) {
      const i = roadN++ % projects.length;
      add(s, x, 3.5, 3.4, 3.4, projects[i].full);
      for (const q of [-1.2, 1.2]) add(s - 0.1, x + q, 0.9, 0.04, 1.8, projects[i].full);
    },
    /** Hangs between the two sides of the street. */
    banner(s: number) {
      /* names and skills take turns */
      const n = lineN++,
        i = n % 2 ? o.projects.length + ((n >> 1) % trios.length) : (n >> 1) % o.projects.length;
      add(s, 0, 6.75, 9.8, 1.38, names[i]);
      add(s, 0, 7.44, 18.6, 0.02, names[i]);
    },
    /** Call once everything is placed. */
    hang() {
      list.sort((a, b) => a.s - b.s);
      const quad = new THREE.PlaneGeometry(1, 1);
      quad.setAttribute("aRect", new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4));
      faces = new THREE.InstancedMesh(quad, face, list.length);
      const back = box(1, 1, 1, 0.03);
      back.setAttribute("color", new THREE.BufferAttribute(new Float32Array(back.attributes.position.count * 3).fill(0.045), 3));
      back.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(back.attributes.position.count * 2), 2));
      frames = new THREE.InstancedMesh(back, m.matte, list.length);
      frames.castShadow = true;
      for (const q of [faces, frames]) {
        q.frustumCulled = false;
        q.receiveShadow = true;
        scene.add(q);
      }
    },
    update(d: number, night: number, reach: number) {
      face.emissiveIntensity = 0.32 + night * 0.45;
      if (!faces || !frames || Math.abs(d - last) < 8) return;
      last = d;
      const rects = faces.geometry.attributes.aRect as THREE.InstancedBufferAttribute;
      let n = 0,
        f = 0;
      for (const q of list) {
        if (q.s < d - 14 || q.s > d + reach) continue;
        dummy.rotation.y = q.turn;
        out.set(Math.sin(q.turn), 0, Math.cos(q.turn));
        dummy.position.set(q.x, q.y, -q.s);
        dummy.scale.set(q.w, q.h, 1);
        dummy.updateMatrix();
        rects.setXYZW(n, ...q.rect);
        faces.setMatrixAt(n++, dummy.matrix);
        if (!q.frame) continue;
        dummy.position.addScaledVector(out, -0.055);
        dummy.scale.set(q.w + 0.12, q.h + 0.12 * Math.min(1, q.h * 3), 0.09);
        dummy.updateMatrix();
        frames.setMatrixAt(f++, dummy.matrix);
      }
      faces.count = n;
      frames.count = f;
      rects.needsUpdate = faces.instanceMatrix.needsUpdate = frames.instanceMatrix.needsUpdate = true;
    },
    count: () => list.length,
    dispose: () => sheet.dispose(),
  };
}
