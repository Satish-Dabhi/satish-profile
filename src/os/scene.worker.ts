/**
 * Draws the arches from Satish's portrait as a plaster relief, off the main thread so the page never waits for it.
 * One unit is one CSS pixel at the wall, so the sun you drag in the page is also the light in here.
 * It only draws when something changed, so a still home screen costs nothing.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { plaster, wear } from "./bike/textures";

export interface Look {
  w: number;
  h: number;
  ratio: number;
  phone: boolean;
  dark: boolean;
  /** Wall, then the four arches. */
  colors: string[];
}
export interface Change {
  look?: Look;
  sun?: [number, number];
  eye?: [number, number];
  /** Per arch: 0 is hidden below the screen, 1 is in place. */
  rise?: number[];
}

const RELIEF = [118, 88, 58, 28],
  EYE = 1500;

function createBackdrop(canvas: OffscreenCanvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.debug.checkShaderErrors = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(40, 1, 200, 3200),
    pm = new THREE.PMREMGenerator(renderer),
    env = pm.fromScene(new RoomEnvironment(), 0.035);
  pm.dispose();
  scene.environment = env.texture;
  const bump = plaster(),
    rough = wear();
  bump.repeat.setScalar(1 / 420);
  rough.repeat.setScalar(1 / 700);
  const plain = (roughness: number) => new THREE.MeshStandardMaterial({ roughness, bumpMap: bump, bumpScale: 1.5 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), plain(1));
  wall.receiveShadow = true;
  scene.add(wall);
  const arches = RELIEF.map((_, i) => {
    /* the accent arch is glazed, the others are bare plaster */
    const m = new THREE.Mesh(
      new THREE.BufferGeometry(),
      i === 1
        ? new THREE.MeshPhysicalMaterial({ roughness: 0.75, roughnessMap: rough, clearcoat: 0.5, clearcoatRoughness: 0.32, bumpMap: bump, bumpScale: 0.8 })
        : plain(0.95),
    );
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  });
  const key = new THREE.SpotLight(0xffffff, 1, 0, 1.25, 0.6, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -0.0012;
  key.shadow.normalBias = 2;
  key.shadow.camera.near = 100;
  key.shadow.camera.far = 3600;
  scene.add(key, key.target);
  let W = 0,
    H = 0,
    ratio = 1,
    /* picture detail while things move: lowered on graphics chips that cannot keep up */
    moving = 1,
    scale = 0,
    phone = false,
    px = 0,
    py = 0,
    up = [1, 1, 1, 1],
    light: [number, number] = [0, 0];

  function detail(k: number) {
    /* never more than about 3 million pixels, however big the screen */
    const s = Math.min(ratio, Math.sqrt(3e6 / (W * H))) * k;
    if (s === scale) return;
    scale = s;
    renderer.setPixelRatio(s);
    renderer.setSize(W, H, false);
  }
  function resize(l: Look) {
    if (W === l.w && H === l.h && phone === l.phone && ratio === l.ratio) return;
    W = l.w;
    H = l.h;
    phone = l.phone;
    ratio = l.ratio;
    scale = 0;
    detail(1);
    camera.aspect = W / H;
    camera.fov = 2 * Math.atan(H / 2 / EYE) * THREE.MathUtils.RAD2DEG;
    wall.scale.set(W * 2, H * 2, 1);
    const g = wall.geometry.attributes.uv as THREE.BufferAttribute;
    g.set([0, H * 2, W * 2, H * 2, 0, 0, W * 2, 0]);
    g.needsUpdate = true;
    const flat = H < 480,
      R = phone ? (flat ? H * 0.95 : W * 0.64) : Math.min(W * 0.37, H * 0.66),
      cx = phone ? (flat ? W * 0.12 : 0) : W * 0.17,
      cy = -H / 2 + (phone ? (flat ? H * 0.02 : H * 0.27) : H * 0.31),
      band = R / 4.15;
    arches.forEach((m, i) => {
      const bevel = Math.min(9, band * 0.09),
        ro = R - band * i - bevel,
        ri = R - band * (i + 1) + bevel,
        floor = -H - cy,
        s = new THREE.Shape();
      s.moveTo(-ro, floor);
      s.lineTo(-ro, 0);
      s.absarc(0, 0, ro, Math.PI, 0, true);
      s.lineTo(ro, floor);
      s.lineTo(ri, floor);
      s.lineTo(ri, 0);
      s.absarc(0, 0, ri, 0, Math.PI, false);
      s.lineTo(-ri, floor);
      m.geometry.dispose();
      m.geometry = new THREE.ExtrudeGeometry(s, {
        depth: RELIEF[i] * (phone ? 0.6 : 1),
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 5,
        curveSegments: 72,
      });
      m.position.set(cx, cy, 0);
      m.userData.y = cy;
    });
    key.target.position.set(cx * 0.6, cy * 0.5, 0);
    rise(up);
  }
  function paint({ colors, dark }: Look) {
    [wall, ...arches].forEach((m, i) => (m.material as THREE.MeshStandardMaterial).color.set(colors[i]));
    key.color.set(dark ? "#e2e8ff" : "#fff0d2");
    key.intensity = dark ? 1.7 : 2.3;
    scene.environmentIntensity = dark ? 0.55 : 0.68;
  }
  function rise(v: number[]) {
    up = v;
    arches.forEach((m, i) => (m.position.y = m.userData.y - (1 - v[i]) * H));
    renderer.shadowMap.needsUpdate = true;
  }
  function sun() {
    key.position.set(light[0] - W / 2, H / 2 - light[1], phone ? 330 : 520);
    renderer.shadowMap.needsUpdate = true;
  }
  function draw() {
    /* the eye moves but the wall stays put, so near things slide over far things */
    camera.position.set(px, -py, EYE);
    camera.setViewOffset(W, H, -px, -py, W, H);
    renderer.render(scene, camera);
  }

  /* changes pile up between frames and are applied once */
  let next: Change = {},
    queued = false,
    ready = false,
    last = 0,
    slow = 0,
    calm = 0;
  function frame(now: number) {
    queued = false;
    const c = next;
    next = {};
    if (c.look) {
      resize(c.look);
      paint(c.look);
    }
    if (c.rise) rise(c.rise);
    if (c.sun) light = c.sun;
    if (c.sun || c.look) sun();
    if (c.eye) [px, py] = c.eye;
    const gap = now - last;
    last = now;
    if (gap < 100 && !c.look) {
      slow = gap > 21 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 5 && moving > 0.5) {
        moving -= 0.2;
        slow = 0;
      }
      detail(moving);
    }
    draw();
    clearTimeout(calm);
    if (moving < 1)
      calm = self.setTimeout(() => {
        detail(1);
        draw();
      }, 160);
  }
  const ask = () => {
    if (queued || !ready) return;
    queued = true;
    requestAnimationFrame(frame);
  };
  return {
    change(c: Change) {
      Object.assign(next, c);
      ask();
    },
    async start() {
      await renderer.compileAsync(scene, camera).catch(() => null);
      ready = true;
      frame(0);
    },
  };
}

let wall: ReturnType<typeof createBackdrop> | null = null;
self.onmessage = async ({ data }: MessageEvent<{ canvas?: OffscreenCanvas; change: Change }>) => {
  try {
    if (data.canvas) {
      data.canvas.addEventListener("webglcontextlost", () => self.postMessage("lost"));
      wall = createBackdrop(data.canvas);
      wall.change(data.change);
      await wall.start();
      self.postMessage("ready");
    } else wall?.change(data.change);
  } catch {
    self.postMessage("lost");
  }
};
