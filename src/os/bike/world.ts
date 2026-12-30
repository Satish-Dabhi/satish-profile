/** The road from afternoon to night: what stands where, the sky, the sun, and light bounced from the surroundings. */
import * as THREE from "three";

import { BEND, bend, bendable, type Kit, type Materials } from "./kit";
import { buildBoard, buildCoin, buildGate, buildParcel, buildRamp, PROPS } from "./models";
import { createSigns } from "./signs";
import { ground, road, seeded } from "./textures";

export const ROAD = 6.4;
const TILE = 20,
  AHEAD = 300;

export interface Item {
  s: number;
  x: number;
  y: number;
  mesh: THREE.Object3D;
  got: boolean;
  /** Index of the project or technology. */
  i: number;
}
interface Zone {
  name: string;
  from: number;
  to: number;
}
type Place = [s: number, x: number, turn: number, scale: number];

/** One model repeated along the road. Only the stretch in view is sent to the graphics card. */
class Stream {
  private meshes: THREE.InstancedMesh[];
  private last = -1e9;
  private near = 0;
  private full = 0;
  /** True while the small light probe picture is taken; it only needs what is close. */
  static brief = false;
  constructor(scene: THREE.Scene, m: Materials, kit: Kit, shadow: boolean, private places: Place[], private reach: number) {
    places.sort((a, b) => a[0] - b[0]);
    let cap = 1;
    for (let i = 0, j = 0; i < places.length; i++) {
      while (places[i][0] - places[j][0] > reach + 60) j++;
      cap = Math.max(cap, i - j + 1);
    }
    this.meshes = kit.geometries().map(([s, g]) => {
      const mesh = new THREE.InstancedMesh(g, m[s], cap);
      mesh.castShadow = shadow && s !== "lamp" && s !== "glow";
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      /* places are in order, so drawing fewer copies means drawing only the nearest ones */
      const less = () => (mesh.count = this.near),
        all = () => (mesh.count = this.full);
      mesh.onBeforeShadow = less;
      mesh.onAfterShadow = all;
      mesh.onBeforeRender = () => void (Stream.brief && less());
      mesh.onAfterRender = all;
      scene.add(mesh);
      return mesh;
    });
  }
  update(d: number) {
    if (Math.abs(d - this.last) < 10) return;
    this.last = d;
    const o = new THREE.Object3D();
    let n = 0;
    this.near = 0;
    for (const [s, x, turn, k] of this.places) {
      if (s < d - 34 || s > d + this.reach) continue;
      o.position.set(x, 0, -s);
      o.rotation.y = turn;
      o.scale.setScalar(k);
      o.updateMatrix();
      for (const m of this.meshes) m.setMatrixAt(n, o.matrix);
      n++;
      if (s < d + 62) this.near = n;
    }
    this.full = n;
    for (const m of this.meshes) {
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    }
  }
}

/* sky, light and haze at five moments of the ride */
export interface Mood {
  at: number;
  top: string;
  low: string;
  sun: string;
  power: number;
  height: number;
  fog: string;
  glow: string;
  density: number;
  night: number;
  expo: number;
  rays: number;
}
const MOODS: Mood[] = [
  { at: 0, top: "#2f74c4", low: "#f7d9a4", sun: "#ffd18c", power: 7.4, height: 0.36, fog: "#dcc39a", glow: "#ffcf7d", density: 0.0024, night: 0.05, expo: 0.98, rays: 0.6 },
  { at: 0.36, top: "#3a69b0", low: "#ffb469", sun: "#ffab52", power: 7, height: 0.2, fog: "#e0a56a", glow: "#ffb354", density: 0.0029, night: 0.2, expo: 0.95, rays: 1 },
  { at: 0.6, top: "#34437c", low: "#f59a62", sun: "#ff9350", power: 5.2, height: 0.085, fog: "#a87676", glow: "#ff9a58", density: 0.0034, night: 0.65, expo: 1.05, rays: 1.1 },
  { at: 0.78, top: "#1b2450", low: "#7d4a6c", sun: "#8795d8", power: 1.3, height: 0.28, fog: "#43406a", glow: "#7f6d9c", density: 0.0036, night: 1, expo: 1.3, rays: 0.25 },
  { at: 1, top: "#0a1030", low: "#2a3a6c", sun: "#9db4f2", power: 1.5, height: 0.42, fog: "#1f2a52", glow: "#6377b4", density: 0.004, night: 1, expo: 1.35, rays: 0.3 },
];

export const SKY_FRAG = `varying vec3 vDir; uniform vec3 top, low, sunCol, sunDir; uniform float disk, night, time;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*n(p); p = p*2.03+7.1; a *= .5; } return s; }
void main(){
  vec3 d = normalize(vDir); float y = max(d.y, 0.), c = max(dot(d, sunDir), 0.);
  vec3 col = mix(low, top, pow(y, .5));
  col += sunCol*(pow(c, 7.)*.28 + pow(c, 60.)*.55)*(1.-night*.7);
  vec2 q = d.xz/(y+.14); float cl = smoothstep(.5, .86, fbm(q*vec2(.8,1.5) + time*.008))*smoothstep(.02, .22, y);
  float thin = fbm(q*1.7 - sunDir.xz*.35);
  col = mix(col, mix(sunCol*(.75 + pow(c, 5.)*1.6), low, .35)*(1.15 - thin*.6)*mix(1., .22, night), cl*.72);
  vec2 g = floor(d.xz/(y+.3)*210.); col += step(.9975, h(g))*night*smoothstep(.16,.4,y)*(1.-cl)*(.4+.8*h(g+3.));
  col += sunCol*smoothstep(mix(.9992,.9995,night), mix(.9996,.9998,night), c)*disk*mix(16., 3.2, night);
  gl_FragColor = vec4(col, 1.);
}`;

export const CONE_FRAG = `varying vec2 vUv; varying float vZ; uniform vec3 color; uniform float power;
void main(){ float edge = sin(vUv.x*3.14159*2.)*.5+.5; gl_FragColor = vec4(color*power*pow(max(vUv.y, 0.), 1.6)*smoothstep(1.5, 7., vZ), 1.); }`;

export function createWorld(scene: THREE.Scene, m: Materials, o: { projects: { title: string; category: string; img: HTMLImageElement }[]; tech: string[]; accent: string; high: boolean; small: boolean }) {
  const rnd = seeded(41),
    own: { dispose(): void }[] = [],
    bends: { from: number; to: number; x: number; y: number }[] = [];

  /* ---------- plan the route ---------- */
  const zones: Zone[] = [],
    places: Record<string, Place[]> = Object.fromEntries(Object.keys(PROPS).map((k) => [k, []])),
    boards: { s: number; x: number; i: number }[] = [],
    gates: { s: number; title: string; final?: boolean }[] = [],
    ramps: number[] = [],
    signs = createSigns(scene, m, o);
  let at = 70;
  const country = (len: number, name: string) => {
    zones.push({ name, from: at, to: at + len });
    for (let s = at; s < at + len; s += 7)
      for (const q of [-1, 1]) {
        const far = 11 + rnd() * 24,
          kind = ["palm", "tree", "neem", "bush", "bush"][(rnd() * 5) | 0],
          spot: Place = [s + rnd() * 6, q * far, rnd() * 6.28, 0.8 + rnd() * 0.5];
        places[kind].push(spot);
        /* the trees nearest the road carry a skill each */
        if (kind !== "bush" && far < 19) signs.tree(spot[0], spot[1], spot[3]);
        places.bush.push([s + rnd() * 7, q * (8.4 + rnd() * 5), rnd() * 6.28, 0.7 + rnd() * 0.8]);
      }
    if (name !== "Finish") for (let s = at + 22, q = 1; s < at + len - 12; s += 30, q = -q) signs.hoarding(s, q * 9.4);
    at += len;
  };
  const street = (len: number, name: string, title: string, kinds: string[], ids: number[]) => {
    gates.push({ s: at, title });
    zones.push({ name, from: at, to: at + len });
    const width: Record<string, number> = { haveli: 8.4, pink: 7.2, blue: 6.6, studio: 9, office: 10 },
      gap = len / ids.length;
    ids.forEach((i, n) => boards.push({ s: at + gap * (n + 0.62), x: (n % 2 ? 1 : -1) * 10.6, i }));
    for (const q of [-1, 1])
      for (let s = at + 8; s < at + len; ) {
        const k = kinds[(rnd() * kinds.length) | 0],
          w = width[k],
          mid = s + w / 2,
          board = boards.some((b) => Math.sign(b.x) === q && Math.abs(b.s - mid) < 9);
        if (!board) {
          places[k].push([mid, q * 9.7, q < 0 ? 0 : Math.PI, 1]);
          signs.shop(mid, q, w, k === "studio" || k === "office");
        } else places.neem.push([mid, q * 14, rnd() * 6, 1]);
        s += w + (rnd() < 0.22 ? 3.4 : 0.35);
      }
    for (let s = at + 14; s < at + len; s += 34) {
      places.lamp.push([s, -7.4, 0, 1], [s + 17, 7.4, Math.PI, 1]);
      signs.lamp(s, -7.4);
      signs.lamp(s + 17, 7.4);
      if (rnd() < 0.7) places.flags.push([s + 6, 0, 0, 1]);
      signs.banner(s + 23);
      if (rnd() < 0.6) places.chai.push([s + 9, rnd() < 0.5 ? -8.2 : 8.2, rnd() < 0.5 ? 0 : Math.PI, 0.95]);
    }
    for (let s = at; s < at + len; s += 8) places.kerb.push([s, -6.75, 0, 1], [s, 6.75, 0, 1]);
    at += len;
  };
  const by = (c: string) => o.projects.flatMap((p, i) => (p.category === c ? [i] : [])),
    rest = o.projects.flatMap((p, i) => (["Full Stack", "Frontend", "Mobile", "CMS"].includes(p.category) ? [] : [i]));
  const plan: [string, string, string[], number[]][] = [
    ["Full stack bazaar", "Full Stack Bazaar", ["haveli", "pink", "blue"], [...by("Full Stack"), ...rest]],
    ["Frontend street", "Frontend Street", ["studio", "blue", "office"], by("Frontend")],
    ["Mobile market", "Mobile Market", ["pink", "haveli", "studio"], by("Mobile")],
    ["Liferay lane", "Liferay Lane", ["office", "haveli", "studio"], by("CMS")],
  ];
  plan.forEach(([name, title, kinds, ids], i) => {
    country(i ? 115 : 95, i ? "Open road" : "Start");
    ramps.push(at - 55);
    if (ids.length) street(Math.max(170, ids.length * 92), name, title, kinds, ids);
  });
  country(120, "Last stretch");
  const END = at;
  gates.push({ s: END, title: "Last stop. Let's talk.", final: true });
  country(330, "Finish");
  for (let s = 0; s < at; s += 30) places.pole.push([s, 11.4, 0, 1]);
  for (let s = 50; s < END; s += 100) places.stone.push([s, -7.6, 0, 1]);
  for (let s = 90, i = 0; s < END - 40; i++) {
    const len = 90 + rnd() * 90;
    bends.push({ from: s, to: s + len, x: (i % 2 ? 1 : -1) * (0.0007 + rnd() * 0.0013), y: (rnd() - 0.62) * 0.0008 });
    s += len + 30;
  }

  signs.hang();

  const streams = Object.entries(PROPS)
    .filter(([k]) => places[k].length)
    .map(([k, p]) => new Stream(scene, m, p.kit(), p.shadow, places[k], k === "bush" || k === "stone" ? 90 : k === "kerb" ? 130 : k === "chai" ? 150 : o.high ? AHEAD : 215));

  /* ---------- road and ground, as tiles that leapfrog ---------- */
  const tex = road(),
    land = ground(),
    geo = new THREE.PlaneGeometry(ROAD * 2, TILE, 4, 10).rotateX(-Math.PI / 2),
    wide = new THREE.PlaneGeometry(260, TILE, 40, 5).rotateX(-Math.PI / 2),
    tar = bendable(new THREE.MeshStandardMaterial({ map: tex.map, roughnessMap: tex.rough, bumpMap: tex.bump, bumpScale: 0.7, roughness: 1, metalness: 0 })),
    soil = bendable(new THREE.MeshStandardMaterial({ map: land, bumpMap: m.bump, bumpScale: 3, roughness: 1 })),
    tiles = Array.from({ length: 19 }, () => {
      const g = new THREE.Group(),
        a = new THREE.Mesh(geo, tar),
        b = new THREE.Mesh(wide, soil);
      a.receiveShadow = b.receiveShadow = true;
      a.frustumCulled = b.frustumCulled = false;
      a.position.y = 0.012;
      b.position.y = -0.03;
      g.add(a, b);
      scene.add(g);
      return g;
    });
  const wuv = wide.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < wuv.count; i++) wuv.setXY(i, wuv.getX(i) * 32, wuv.getY(i) * 2.5);
  own.push(tex.map, tex.rough, tex.bump, land, geo, wide, tar, soil);

  /* ---------- unique things ---------- */
  const uniques: { s: number; g: THREE.Object3D; tiny: boolean }[] = [],
    put = (g: THREE.Object3D, s: number, x: number, turn = 0, tiny = false) => {
      g.position.set(x, 0, -s);
      g.rotation.y = turn;
      g.visible = false;
      scene.add(g);
      uniques.push({ s, g, tiny });
      return g;
    };
  gates.forEach((g) => put(buildGate(m, g.title, o.accent, g.final), g.s, 0));
  boards.forEach((b) => put(buildBoard(m, o.projects[b.i].title, o.projects[b.i].img), b.s, b.x, b.x < 0 ? 0.42 : -0.42));
  const rampAt = ramps.map((s, i) => {
    const x = [-3.2, 0, 3.2, 0][i % 4];
    put(buildRamp(m), s, x);
    return { s, x };
  });
  const parcels: Item[] = boards.map((b) => {
    const mesh = buildParcel(m, o.accent),
      x = [-4.8, -1.6, 1.6, 4.8][(rnd() * 4) | 0];
    put(mesh, b.s - 14, x, 0, true);
    return { s: b.s - 14, x, y: 0.9, mesh, got: false, i: b.i };
  });
  const coins: Item[] = o.tech.map((t, i) => {
    const r = rampAt[i];
    let s = r ? r.s + 17 : 0;
    const x = r ? r.x : [-4.8, -1.6, 1.6, 4.8][(rnd() * 4) | 0];
    if (!r) {
      s = 110 + ((i - rampAt.length + 0.5) * (END - 190)) / Math.max(1, o.tech.length - rampAt.length);
      while (parcels.some((p) => Math.abs(p.s - s) < 12) || rampAt.some((q) => Math.abs(q.s - s) < 26)) s += 9;
    }
    const mesh = buildCoin(m, t, o.accent),
      y = r ? 3.1 : 1.05;
    put(mesh, s, x, 0, true);
    return { s, x, y, mesh, got: false, i };
  });

  /* ---------- sky ---------- */
  const skyU = {
      top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, disk: { value: 1 }, night: { value: 0 }, time: { value: 0 },
    },
    skyM = new THREE.ShaderMaterial({
      vertexShader: "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position.z = gl_Position.w*.999999; }",
      fragmentShader: SKY_FRAG, uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false,
    }),
    sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyM);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  own.push(skyM, sky.geometry);

  /* ---------- light ---------- */
  const sun = new THREE.DirectionalLight(0xffffff, 1),
    sc = sun.shadow.camera;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(o.high ? 2048 : 1024);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = o.high ? 3 : 2;
  [sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far] = [-34, 34, 46, -26, 1, 190];
  scene.add(sun, sun.target);
  const headlight = new THREE.SpotLight("#ffe3ae", 0, 60, 0.42, 0.75, 1.3);
  headlight.position.set(0, 0.95, -0.7);
  headlight.target.position.set(0, 0.1, -16);

  /* cones of lit dust under the street lamps and in front of the headlight */
  const coneU = { color: { value: new THREE.Color("#ffcf8a") }, power: { value: 0 }, uBend: bend },
    coneM = new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; varying float vZ; uniform vec2 uBend; void main(){ vUv = uv; vec4 q = vec4(position, 1.);
        #ifdef USE_INSTANCING
        q = instanceMatrix*q;
        #endif
        vec4 mvPosition = modelViewMatrix*q; ${BEND} vZ = -mvPosition.z; }`,
      fragmentShader: CONE_FRAG, uniforms: coneU, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    }),
    coneG = new THREE.ConeGeometry(2.7, 6.3, 30, 1, true),
    cones = new THREE.InstancedMesh(coneG, coneM, 24);
  cones.frustumCulled = false;
  scene.add(cones);
  own.push(coneM, coneG);
  const beamM = coneM.clone();
  beamM.uniforms = { color: coneU.color, power: { value: 0 }, uBend: bend };
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.1, 11, 30, 1, true).rotateX(Math.PI / 2).translate(0, 0, -5.5), beamM);
  beam.frustumCulled = false;
  own.push(beamM, beam.geometry);

  /**
   * Bounced light. A tiny 360 degree picture of the street around the bike is taken one face at a time,
   * then blurred into the light every surface receives from all sides, so a sunlit wall tints what is near it.
   */
  const probeT = new THREE.WebGLCubeRenderTarget(o.high ? 96 : 48, { type: THREE.HalfFloatType, generateMipmaps: false }),
    probe = new THREE.CubeCamera(0.5, 400, probeT);
  let face = 0,
    envT: THREE.WebGLRenderTarget | null = null,
    pm: THREE.PMREMGenerator | null = null,
    rest2 = 0;
  /** A blank light picture, so shaders can be built before the first real one. */
  function prime(renderer: THREE.WebGLRenderer) {
    pm ??= new THREE.PMREMGenerator(renderer);
    for (let i = 0; i < 6; i++) {
      renderer.setRenderTarget(probeT, i);
      renderer.clear();
    }
    renderer.setRenderTarget(null);
    envT = pm.fromCubemap(probeT.texture);
    scene.environment = envT.texture;
  }
  function bounce(renderer: THREE.WebGLRenderer, pos: THREE.Vector3, all = false) {
    if (!all && face === 0 && rest2-- > 0) return;
    pm ??= new THREE.PMREMGenerator(renderer);
    const keep = bend.value.clone(),
      auto = renderer.shadowMap.autoUpdate,
      seen = [beam.visible, cones.visible];
    if (face === 0) {
      probe.position.set(0, 2.2, pos.z - 6);
      if (probe.coordinateSystem !== renderer.coordinateSystem) {
        probe.coordinateSystem = renderer.coordinateSystem;
        probe.updateCoordinateSystem();
      }
      probe.updateMatrixWorld(true);
    }
    do {
      if (face < 6) {
        bend.value.set(0, 0);
        renderer.shadowMap.autoUpdate = false;
        beam.visible = cones.visible = false;
        skyU.disk.value = 0.12;
        Stream.brief = true;
        renderer.setRenderTarget(probeT, face);
        renderer.render(scene, probe.children[face] as THREE.Camera);
        skyU.disk.value = 1;
        Stream.brief = false;
        [beam.visible, cones.visible] = seen;
        renderer.shadowMap.autoUpdate = auto;
        bend.value.copy(keep);
        face++;
      } else {
        const old = envT;
        envT = pm.fromCubemap(probeT.texture);
        scene.environment = envT.texture;
        old?.dispose();
        face = 0;
        rest2 = o.high ? 50 : 150;
      }
    } while (all && face !== 0);
    renderer.setRenderTarget(null);
  }

  const mood = { expo: 1, density: 0.004, rays: 1, night: 0, fog: new THREE.Color(), glow: new THREE.Color(), dir: skyU.sunDir.value };
  const A = new THREE.Color(),
    lampPlaces = places.lamp.sort((a, b) => a[0] - b[0]),
    dummy = new THREE.Object3D();
  const mix = (c: THREE.Color, a: string, b: string, t: number) => c.set(a).lerp(A.set(b), t);
  let coneAt = -1e9;

  return {
    END, zones, parcels, coins, ramps: rampAt, sky, sun, headlight, beam, mood, bounce, prime,
    /** How hard the road curves at a distance, for the pull you feel in corners. */
    curve(s: number) {
      const b = bends.find((q) => s >= q.from && s <= q.to);
      if (!b) return { x: 0, y: 0 };
      const k = Math.sin(((s - b.from) / (b.to - b.from)) * Math.PI);
      return { x: b.x * k, y: b.y * k };
    },
    zone: (s: number) => zones.find((z) => s < z.to) ?? zones[zones.length - 1],
    update(d: number, t: number, wide: boolean) {
      streams.forEach((s) => s.update(d));
      const first = Math.floor((d - 34) / TILE);
      tiles.forEach((g, i) => (g.position.z = -(first + ((((i - first) % 19) + 19) % 19)) * TILE - TILE / 2));
      uniques.forEach((u) => (u.g.visible = u.s > d - 20 && u.s < d + (u.tiny ? 130 : o.high ? AHEAD : 230)));
      [...parcels, ...coins].forEach((p) => p.got && (p.mesh.visible = false));

      const u = Math.max(0, Math.min(1, d / END)),
        n = Math.max(1, MOODS.findIndex((q) => q.at >= u)),
        a = MOODS[n - 1],
        b = MOODS[n],
        k = (u - a.at) / (b.at - a.at),
        num = (q: "power" | "height" | "density" | "night" | "expo" | "rays") => a[q] + (b[q] - a[q]) * k;
      mix(skyU.top.value, a.top, b.top, k);
      mix(skyU.low.value, a.low, b.low, k);
      mix(skyU.sunCol.value, a.sun, b.sun, k);
      mix(mood.fog, a.fog, b.fog, k);
      mix(mood.glow, a.glow, b.glow, k);
      mood.expo = num("expo");
      mood.density = num("density");
      mood.rays = num("rays");
      mood.night = skyU.night.value = num("night");
      skyU.time.value = t;
      m.night.value = mood.night;
      signs.update(d, mood.night, o.high ? 220 : 150);
      /* the sun sits ahead and to the side; nearer the middle on a narrow screen so it stays in view */
      const h = num("height"),
        side = wide ? 0.42 : 0.17;
      mood.dir.set(side, h, -1).normalize();
      sun.color.copy(skyU.sunCol.value);
      sun.intensity = num("power");
      sun.target.position.set(0, 0, -d - 14);
      /* keep shadows readable when the sun is on the horizon */
      sun.position.copy(sun.target.position).addScaledVector(A2.copy(mood.dir).setY(Math.max(mood.dir.y, 0.2)).normalize(), 95);
      scene.environmentIntensity = 1.6 + mood.night * 0.9;
      headlight.intensity = Math.max(0, mood.night - 0.25) * 130;
      beam.visible = cones.visible = mood.night > 0.41;
      beamM.uniforms.power.value = Math.max(0, mood.night - 0.4) * 0.085;
      coneU.power.value = Math.max(0, mood.night - 0.4) * 0.3;
      if (Math.abs(d - coneAt) > 8) {
        coneAt = d;
        let c = 0;
        for (const [s, x] of lampPlaces) {
          if (s < d - 10 || s > d + 220 || c >= 24) continue;
          dummy.position.set(x - Math.sign(x) * 1.97, 3.25, -s);
          dummy.updateMatrix();
          cones.setMatrixAt(c++, dummy.matrix);
        }
        cones.count = c;
        cones.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      own.forEach((x) => x.dispose());
      signs.dispose();
      envT?.dispose();
      probeT.dispose();
      pm?.dispose();
      sun.shadow.map?.dispose();
    },
  };
}
const A2 = new THREE.Vector3();
export type World = ReturnType<typeof createWorld>;
