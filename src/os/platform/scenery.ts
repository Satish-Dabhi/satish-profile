/** Everything around the path: sky, sun, water, the town behind, street lamps and bounced light. */
import * as THREE from "three";

import type { Materials } from "../bike/kit";
import { PROPS } from "../bike/models";
import { ground, seeded } from "../bike/textures";
import { CONE_FRAG, type Mood, SKY_FRAG } from "../bike/world";
import { type Level, PX } from "./level";

/* one district, one time of day: morning, afternoon, sunset, night */
const MOODS: Mood[] = [
  { at: 0, top: "#2f7bd0", low: "#e6efef", sun: "#ffdca6", power: 6.2, height: 0.3, fog: "#cfdbe0", glow: "#ffd899", density: 0.0052, night: 0, expo: 1.2, rays: 0.5 },
  { at: 0.3, top: "#3d78c2", low: "#ffcf94", sun: "#ffc47c", power: 6.6, height: 0.24, fog: "#e3b887", glow: "#ffc070", density: 0.0056, night: 0.1, expo: 1.14, rays: 0.85 },
  { at: 0.6, top: "#3b4684", low: "#ff9d62", sun: "#ff9348", power: 5.8, height: 0.13, fog: "#b57b72", glow: "#ff9a55", density: 0.0062, night: 0.5, expo: 1.14, rays: 1.1 },
  { at: 0.78, top: "#1b2450", low: "#7d4a6c", sun: "#97a4e4", power: 1.9, height: 0.2, fog: "#43406a", glow: "#7f6d9c", density: 0.0056, night: 1, expo: 1.3, rays: 0.3 },
  { at: 1, top: "#0a1030", low: "#2f4078", sun: "#a9bdf6", power: 2.1, height: 0.27, fog: "#1f2a52", glow: "#6377b4", density: 0.0054, night: 1, expo: 1.4, rays: 0.35 },
];
/* what stands behind each district: near row, then the rows further back */
const TOWNS = [
  { near: ["tree", "neem", "haveli", "tree", "neem", "tree"], far: ["neem", "tree", "tree", "haveli", "neem"] },
  { near: ["pink", "tree", "blue", "neem"], far: ["blue", "tree", "pink"] },
  { near: ["palm", "palm", "pink", "palm"], far: ["palm", "blue", "palm", "studio"] },
  { near: ["office", "studio", "palm"], far: ["office", "studio", "office"] },
];
const BACK = -5.2;
type Spot = [x: number, z: number, turn: number, scale: number];

export function createScenery(scene: THREE.Scene, m: Materials, L: Level, high: boolean) {
  const own: { dispose(): void }[] = [],
    end = L.end * PX,
    rnd = seeded(63),
    spots: Record<string, Spot[]> = Object.fromEntries(Object.keys(PROPS).map((k) => [k, []])),
    house = (k: string) => !/tree|neem|palm/.test(k);
  L.zones.forEach((z, i) => {
    const from = z.x0 * PX - (i ? 0 : 26),
      to = z.x1 * PX + (i === 3 ? 30 : 0),
      T = TOWNS[i];
    for (const [row, depth, gap] of [[T.near, -9.4, 10.5], [T.far, -24, 13], [T.far, -41, 17]] as const)
      for (let x = from + rnd() * 3, n = 0; x < to; n++) {
        const k = row[n % row.length];
        /* shop fronts face the path */
        spots[k].push([x, depth - rnd() * 3, house(k) ? -Math.PI / 2 : rnd() * 6, (house(k) ? 0.66 : 0.8) + rnd() * 0.16]);
        x += gap * (house(k) ? 1 : 0.72) + rnd() * 2.4;
      }
    for (let x = from + 5; x < to; x += 13) spots.lamp.push([x, BACK - 0.5, 0, 0.92]);
    for (let x = from; x < to; x += 2.1) spots.bush.push([x + rnd(), BACK - 0.5 - rnd() * 3, rnd() * 6, 0.7 + rnd() * 0.5]);
    if (i === 1 || i === 2) for (let x = from + 9; x < to - 6; x += 21) spots.flags.push([x, BACK + 0.1, 0, 0.92]);
    spots.chai.push([from + 16, BACK - 1.7, -Math.PI / 2, 0.95]);
  });

  const dummy = new THREE.Object3D(),
    crowds = Object.entries(spots)
      .filter(([, list]) => list.length)
      .map(([k, list]) => {
        list.sort((a, b) => a[0] - b[0]);
        return {
          list,
          meshes: PROPS[k].kit().geometries().map(([s, g]) => {
            const q = new THREE.InstancedMesh(g, m[s], list.length);
            q.castShadow = PROPS[k].shadow && s !== "lamp" && s !== "glow";
            q.receiveShadow = true;
            q.frustumCulled = false;
            scene.add(q);
            return q;
          }),
        };
      });

  /* ---------- far bank, hills and water ---------- */
  const land = ground(),
    top = new THREE.MeshStandardMaterial({ map: land, bumpMap: m.bump, bumpScale: 3, roughness: 1 }),
    bank = new THREE.Mesh(new THREE.PlaneGeometry(end + 260, 150).rotateX(-Math.PI / 2), top),
    cliffM = new THREE.MeshStandardMaterial({ color: "#a47a55", map: m.stain, bumpMap: m.bump, bumpScale: 3, roughness: 1 }),
    cliff = new THREE.Mesh(new THREE.PlaneGeometry(end + 260, 5), cliffM),
    tile = (g: THREE.BufferGeometry, u: number, v: number) => {
      const a = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v);
    };
  tile(bank.geometry, (end + 260) / 9, 150 / 9);
  tile(cliff.geometry, (end + 260) / 7, 0.7);
  bank.position.set(end / 2, -0.35, BACK - 75);
  cliff.position.set(end / 2, -2.85, BACK);
  bank.receiveShadow = cliff.receiveShadow = true;
  scene.add(bank, cliff);
  const hillG = new THREE.IcosahedronGeometry(1, 5),
    hp = hillG.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const [x, y, z] = [hp.getX(i), hp.getY(i), hp.getZ(i)],
      n = 1 + Math.sin(x * 5 + z * 3) * 0.07 + Math.sin(x * 11 - y * 7 + z * 9) * 0.035;
    hp.setXYZ(i, x * n, y * n, z * n);
  }
  hillG.computeVertexNormals();
  const hillM = new THREE.MeshStandardMaterial({ color: "#8b8a5c", roughness: 1, bumpMap: m.bump, bumpScale: 5 }),
    hills = new THREE.InstancedMesh(hillG, hillM, Math.ceil((end + 160) / 26));
  for (let i = 0; i < hills.count; i++) {
    dummy.position.set(-80 + i * 26 + rnd() * 9, -6, -84 - rnd() * 46);
    dummy.scale.set(24 + rnd() * 16, 13 + rnd() * 14, 17);
    dummy.rotation.set(0, rnd() * 6, 0);
    dummy.updateMatrix();
    hills.setMatrixAt(i, dummy.matrix);
  }
  hills.frustumCulled = false;
  scene.add(hills);
  dummy.rotation.set(0, 0, 0);
  const ripple = m.bump.clone(),
    waterM = new THREE.MeshStandardMaterial({ color: "#1f4b57", roughness: 0.13, metalness: 0.35, bumpMap: ripple, bumpScale: 1.1, envMapIntensity: 1.3 }),
    water = new THREE.Mesh(new THREE.PlaneGeometry(end + 200, 34).rotateX(-Math.PI / 2), waterM);
  tile(water.geometry, (end + 200) / 5, 34 / 5);
  ripple.needsUpdate = true;
  water.position.set(end / 2, -3.1, BACK + 17);
  water.receiveShadow = true;
  scene.add(water);
  own.push(land, top, bank.geometry, cliffM, cliff.geometry, hillG, hillM, ripple, waterM, water.geometry);

  /* ---------- sky and light ---------- */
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
  const sun = new THREE.DirectionalLight(0xffffff, 1),
    sc = sun.shadow.camera;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(high ? 2048 : 1024);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = high ? 3 : 2;
  [sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far] = [-19, 19, 17, -15, 1, 120];
  /* the sun is behind the scene, so a soft light from the camera's side keeps faces readable */
  const fill = new THREE.DirectionalLight("#ffe9cf", 1),
    lantern = new THREE.PointLight("#ffd193", 0, 11, 1.4);
  scene.add(sun, sun.target, fill, fill.target, lantern);
  const coneU = { color: { value: new THREE.Color("#ffcf8a") }, power: { value: 0 } },
    coneM = new THREE.ShaderMaterial({
      vertexShader: "varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 p = modelViewMatrix*instanceMatrix*vec4(position, 1.); vZ = -p.z; gl_Position = projectionMatrix*p; }",
      fragmentShader: CONE_FRAG, uniforms: coneU, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    }),
    coneG = new THREE.ConeGeometry(2.4, 5.8, 30, 1, true),
    cones = new THREE.InstancedMesh(coneG, coneM, spots.lamp.length);
  spots.lamp.forEach(([x, z], i) => {
    dummy.scale.setScalar(1);
    dummy.position.set(x + 1.81, 3, z);
    dummy.updateMatrix();
    cones.setMatrixAt(i, dummy.matrix);
  });
  cones.frustumCulled = false;
  scene.add(cones);
  own.push(skyM, sky.geometry, coneM, coneG);

  /* ---------- bounced light: a small picture of the surroundings, one side per turn ---------- */
  const probeT = new THREE.WebGLCubeRenderTarget(high ? 96 : 48, { type: THREE.HalfFloatType, generateMipmaps: false }),
    probe = new THREE.CubeCamera(0.5, 300, probeT);
  let face = 0,
    wait = 0,
    envT: THREE.WebGLRenderTarget | null = null,
    pm: THREE.PMREMGenerator | null = null;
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
  function bounce(renderer: THREE.WebGLRenderer, x: number, hide: THREE.Object3D, all = false) {
    if (!all && face === 0 && wait-- > 0) return;
    pm ??= new THREE.PMREMGenerator(renderer);
    if (face === 0) {
      probe.position.set(x, 1.8, 2.5);
      if (probe.coordinateSystem !== renderer.coordinateSystem) {
        probe.coordinateSystem = renderer.coordinateSystem;
        probe.updateCoordinateSystem();
      }
      probe.updateMatrixWorld(true);
    }
    const seen = [hide.visible, cones.visible];
    do {
      if (face < 6) {
        renderer.shadowMap.autoUpdate = false;
        hide.visible = cones.visible = false;
        skyU.disk.value = 0.12;
        renderer.setRenderTarget(probeT, face++);
        renderer.render(scene, probe.children[face - 1] as THREE.Camera);
        skyU.disk.value = 1;
        [hide.visible, cones.visible] = seen;
        renderer.shadowMap.autoUpdate = true;
      } else {
        const old = envT;
        envT = pm.fromCubemap(probeT.texture);
        scene.environment = envT.texture;
        old?.dispose();
        face = 0;
        wait = high ? 60 : 170;
      }
    } while (all && face !== 0);
    renderer.setRenderTarget(null);
  }

  const mood = { expo: 1, density: 0.004, rays: 1, night: 0, fog: new THREE.Color(), glow: new THREE.Color(), dir: skyU.sunDir.value },
    A = new THREE.Color(),
    V = new THREE.Vector3(),
    mix = (c: THREE.Color, a: string, b: string, t: number) => c.set(a).lerp(A.set(b), t);
  let at = -1e9;
  return {
    mood, bounce, prime,
    /** `x` is where the camera looks, `reach` half the width it sees on the path. */
    update(x: number, y: number, t: number, reach: number) {
      if (Math.abs(x - at) > 2) {
        at = x;
        for (const c of crowds) {
          let n = 0;
          for (const [px, z, turn, k] of c.list) {
            if (Math.abs(px - x) > (reach * (13 - z)) / 13 + 12) continue;
            dummy.position.set(px, -0.35, z);
            dummy.rotation.y = turn;
            dummy.scale.setScalar(k);
            dummy.updateMatrix();
            for (const q of c.meshes) q.setMatrixAt(n, dummy.matrix);
            n++;
          }
          for (const q of c.meshes) {
            q.count = n;
            q.visible = n > 0;
            q.instanceMatrix.needsUpdate = true;
          }
        }
        dummy.rotation.y = 0;
      }
      const u = Math.max(0, Math.min(1, x / end)),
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
      mood.night = skyU.night.value = m.night.value = num("night");
      skyU.time.value = t;
      ripple.offset.set(t * 0.012, t * 0.02);
      mood.dir.set(Math.min(0.42, reach * 0.045), num("height"), -1).normalize();
      sun.color.copy(skyU.sunCol.value);
      sun.intensity = num("power");
      sun.target.position.set(x, 0, -1);
      /* the light comes in steeper and more from the side than the disk you see, for shadows with shape */
      sun.position.copy(sun.target.position).addScaledVector(V.set(0.62, Math.max(0.5, mood.dir.y * 2.2), -0.62).normalize(), 60);
      fill.color.set("#ffe9cf").lerp(A.set("#9fb2ff"), mood.night);
      fill.intensity = 2.7 - mood.night * 1.2;
      fill.target.position.set(x, 0, 0);
      fill.position.set(x - 5, 7, 12);
      lantern.position.set(x + 0.6, y + 2.7, 2.4);
      lantern.intensity = mood.night * 26;
      scene.environmentIntensity = 1.4 + mood.night * 0.7;
      cones.visible = mood.night > 0.42;
      coneU.power.value = Math.max(0, mood.night - 0.4) * 0.3;
    },
    dispose() {
      own.forEach((x) => x.dispose());
      envT?.dispose();
      probeT.dispose();
      pm?.dispose();
      sun.shadow.map?.dispose();
    },
  };
}
