/** Satish Rides: a short 3D bike trip past every project, from golden hour to night. */
import "./bike.css";

import * as THREE from "three";

import { esc, type content as Content } from "../content";
import { bend, createMaterials } from "./kit";
import { buildBike, buildTraffic } from "./models";
import { createPost, type Quality } from "./post";
import { warm } from "./warm";
import { createWorld, ROAD } from "./world";

export interface Ride {
  destroy(): void;
  pause(): void;
  /** What the back button can still close in here: 1 while riding, 0 on a menu. */
  layers(): number;
  readonly debug: Record<string, unknown>;
}
export interface Options {
  content: typeof Content;
  reduce: boolean;
  /** False while the window is hidden or behind others. */
  active(): boolean;
  audio(): AudioContext | null;
  buzz(ms: number): void;
  /** Called when the game moves between a menu and riding. */
  changed(): void;
}

const ICON = {
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', boost: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
  brake: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5M12 16v.01"/>', pause: '<path d="M8 5v14M16 5v14"/>', cam: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>',
};
const ico = (p: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const BEST = "satish-rides-best",
  clamp = THREE.MathUtils.clamp,
  damp = THREE.MathUtils.damp;

export async function mountRide(host: HTMLElement, o: Options): Promise<Ride> {
  const D = o.content,
    touch = matchMedia("(pointer:coarse)").matches,
    $ = <T extends HTMLElement = HTMLElement>(s: string) => host.querySelector<T>(s)!;
  host.innerHTML = `<div class="ride" tabindex="-1"><canvas aria-label="Satish Rides, a 3D motorbike game. Every project in it is also listed in the Projects app."></canvas>
    <div class="r-hud" hidden><div class="r-l"><b class="r-score">0</b><span class="r-combo"></span></div><div class="r-map" aria-hidden="true"><i></i></div><div class="r-btns"><button data-cam aria-label="Change camera">${ico(ICON.cam)}</button><button data-pause aria-label="Pause">${ico(ICON.pause)}</button></div>
      <div class="r-speed"><b>0</b><small>km/h</small><i class="r-boost"><i></i></i></div><button class="r-card" hidden></button><p class="r-say" role="status"></p></div>
    <div class="r-pad" hidden><div><button data-k="l" aria-label="Steer left">${ico(ICON.left)}</button><button data-k="r" aria-label="Steer right">${ico(ICON.right)}</button></div><div><button data-k="d" aria-label="Brake">${ico(ICON.brake)}</button><button data-k="b" class="big" aria-label="Boost">${ico(ICON.boost)}</button></div></div>
    <div class="r-menu"><p class="r-load" role="status">Building the road</p></div></div>`;
  const box = $(".ride"),
    canvas = $<HTMLCanvasElement>("canvas"),
    menu = $(".r-menu"),
    hud = $(".r-hud"),
    pad = $(".r-pad"),
    stop = new AbortController(),
    css = getComputedStyle(host),
    accent = css.getPropertyValue("--accent-fill").trim() || "#d0861f";
  let dead = false;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  /* light the page yields between heavy steps, so the loading text can paint */
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  const pics = await Promise.all(
    D.projects.map(
      (p) =>
        new Promise<HTMLImageElement>((done) => {
          const i = new Image();
          i.onload = i.onerror = () => done(i);
          i.src = p.image;
        }),
    ),
  );
  await document.fonts.load("700 40px 'Familjen Grotesk'").catch(() => null);
  const gl = renderer.getContext(),
    chip = gl.getExtension("WEBGL_debug_renderer_info"),
    weak = touch || (!!chip && /intel|uhd|iris|swiftshader|llvmpipe|basic render/i.test(String(gl.getParameter(chip.UNMASKED_RENDERER_WEBGL))));
  let quality: Quality = weak ? 1 : 2,
    scale = Math.min(devicePixelRatio, weak && !touch ? 0.9 : 1.5);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(60, 1, 0.12, 520),
    m = createMaterials();
  await breathe();
  const world = createWorld(scene, m, {
    projects: D.projects.map((p, i) => ({ title: p.title, category: p.category, img: pics[i] })),
    tech: D.about.technologies, accent, high: !weak, small: touch,
  });
  await breathe();
  const bike = buildBike(m, accent);
  bike.root.add(world.headlight, world.headlight.target, world.beam);
  world.beam.position.set(0, 0.88, -0.66);
  scene.add(bike.root);
  /* the bike has a layer of its own: the light picture and the first-person view leave it out, and its lamp still counts */
  bike.root.traverse((q) => !(q as THREE.Light).isLight && q.layers.set(1));
  const post = createPost(renderer);

  /* ---------- traffic ---------- */
  const kinds = buildTraffic(m),
    cars = Array.from({ length: 13 }, (_, i) => {
      const kind = kinds[[0, 1, 2, 0, 2, 3, 0, 1, 2, 3, 0, 2, 0][i]],
        g = kind.make();
      g.visible = false;
      scene.add(g);
      return { kind, g, s: -999, x: 0, v: 0, dir: 1, hit: 0, near: false, spin: 0, aside: 0 };
    }),
    LANES = [-4.8, -1.6, 1.6, 4.8];

  /* dust, sparks and exhaust: soft round points */
  const DUST = 90,
    dp = new Float32Array(DUST * 3).fill(-99),
    da = new Float32Array(DUST * 2),
    dust = Array.from({ length: DUST }, () => ({ v: new THREE.Vector3(), l: 0, max: 1, r: 0.3 })),
    dg = new THREE.BufferGeometry(),
    dm = new THREE.ShaderMaterial({
      vertexShader: "attribute vec2 a; varying float o; uniform float px; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); o = a.x; gl_Position = projectionMatrix*p; gl_PointSize = a.y*px/max(.6,-p.z); }",
      fragmentShader: "varying float o; uniform vec3 color; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(color, o*pow(max(0.,1.-d),1.6)); }",
      uniforms: { px: { value: 600 }, color: { value: new THREE.Color("#c9a577") } }, transparent: true, depthWrite: false, toneMapped: false,
    });
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  dg.setAttribute("a", new THREE.BufferAttribute(da, 2));
  const cloud = new THREE.Points(dg, dm);
  cloud.frustumCulled = false;
  scene.add(cloud);
  let di = 0;
  const puff = (x: number, y: number, z: number, n: number, power: number, r = 0.5) => {
    for (; n > 0; n--) {
      const q = dust[di];
      dp.set([x + (Math.random() - 0.5) * 0.4, y, z], di * 3);
      q.v.set((Math.random() - 0.5) * power, Math.random() * power * 0.6, (Math.random() - 0.5) * power);
      q.max = q.l = 0.5 + Math.random() * 0.6;
      q.r = r * (0.6 + Math.random() * 0.8);
      di = (di + 1) % DUST;
    }
  };

  /* ---------- state ---------- */
  type Mode = "menu" | "ride" | "pause" | "end";
  let mode: Mode = "menu",
    view = 0;
  const me = { d: 0, x: -1.6, vx: 0, v: 0, y: 0, vy: 0, air: false, lean: 0, pitch: 0, boost: 0.35, shake: 0, safe: 0, score: 0, combo: 1, comboT: 0, time: 0, near: 0, crashes: 0, coast: 0 },
    key: Record<string, number> = {},
    boosting = () => !!key.b && me.boost > 0.01 && mode === "ride";
  let t = 0,
    shown = -1;
  const say = (text: string) => {
    const p = $(".r-say");
    p.textContent = text;
    p.classList.remove("on");
    void p.offsetWidth;
    p.classList.add("on");
  };
  const earn = (n: number, combo = true) => {
    me.score += Math.round(n * me.combo);
    if (combo) {
      me.combo = Math.min(8, me.combo + 1);
      me.comboT = 5;
    }
  };

  /* ---------- sound: an engine from two detuned saws, only when the visitor has sound on ---------- */
  let eng: { a: OscillatorNode; b: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null;
  function engine() {
    const ac = o.audio(),
      on = ac && mode === "ride" && o.active();
    if (on && !eng) {
      const a = ac.createOscillator(),
        b = ac.createOscillator(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      a.type = "sawtooth";
      b.type = "square";
      f.type = "lowpass";
      g.gain.value = 0;
      a.connect(f);
      b.connect(f);
      f.connect(g).connect(ac.destination);
      a.start();
      b.start();
      eng = { a, b, f, g };
    }
    if (!eng) return;
    if (!on) {
      eng.a.stop();
      eng.b.stop();
      eng.g.disconnect();
      eng = null;
      return;
    }
    const gear = (me.v % 11) / 11,
      rpm = 42 + gear * 34 + me.v * 0.9 + (boosting() ? 20 : 0),
      now = ac!.currentTime;
    eng.a.frequency.setTargetAtTime(rpm, now, 0.05);
    eng.b.frequency.setTargetAtTime(rpm * 0.503, now, 0.05);
    eng.f.frequency.setTargetAtTime(260 + me.v * 26, now, 0.08);
    eng.g.gain.setTargetAtTime(0.035, now, 0.1);
  }
  const tone = (f: number, d: number, type: OscillatorType = "triangle", vol = 0.05, at = 0) => {
    const ac = o.audio();
    if (!ac) return;
    const q = ac.createOscillator(),
      g = ac.createGain(),
      n = ac.currentTime + at;
    q.type = type;
    q.frequency.value = f;
    g.gain.setValueAtTime(vol, n);
    g.gain.exponentialRampToValueAtTime(0.001, n + d);
    q.connect(g).connect(ac.destination);
    q.start(n);
    q.stop(n + d);
  };
  const horn = () => [392, 494].forEach((f) => tone(f, 0.35, "square", 0.04));

  /* ---------- menus ---------- */
  const found = () => world.parcels.filter((p) => p.got),
    projectButtons = (list: typeof world.parcels) =>
      list.length ? `<ul class="r-list">${list.map((p) => `<li><button data-app="projects" data-arg="${D.projects[p.i].id}"><img src="${D.projects[p.i].image}" alt="">${esc(D.projects[p.i].title)}</button></li>`).join("")}</ul>` : "";
  const how = touch ? "Hold the arrows to steer. The bolt is boost." : "Arrow keys or A and D to steer, Space to boost, Down to brake, H for the horn.";
  let best = 0;
  try {
    best = Number(localStorage.getItem(BEST)) || 0;
  } catch {
    /* storage is blocked */
  }
  function show(next: Mode) {
    const was = mode;
    mode = next;
    const riding = next === "ride";
    hud.hidden = !riding;
    pad.hidden = !riding || !touch;
    menu.hidden = riding;
    menu.className = "r-menu " + next;
    for (const k in key) delete key[k];
    if (next === "menu")
      menu.innerHTML = `<div class="r-in"><h3>Satish Rides</h3><p>Four streets, ten projects, one bike. Grab the parcels, collect the skill coins and squeeze past traffic for boost.</p><button class="p-btn main" data-go>Start riding</button><p class="r-how">${how}${best ? ` Best score: ${best.toLocaleString("en-US")}.` : ""}</p></div>`;
    if (next === "pause")
      menu.innerHTML = `<div class="r-in"><h3>Paused</h3><div class="p-acts"><button class="p-btn main" data-go>Keep riding</button><button class="p-btn line" data-again>Start again</button></div>${found().length ? `<p>Projects found so far:</p>${projectButtons(found())}` : `<p>${how}</p>`}</div>`;
    if (next === "end") {
      const record = me.score > best;
      if (record) {
        best = me.score;
        try {
          localStorage.setItem(BEST, String(best));
        } catch {
          /* storage is blocked */
        }
      }
      const coins = world.coins.filter((c) => c.got).length,
        s = Math.floor(me.time);
      menu.innerHTML = `<div class="r-in"><h3>${record ? "New best ride" : "Last stop. Let's talk."}</h3><dl><div><dt>Score</dt><dd>${me.score.toLocaleString("en-US")}</dd></div><div><dt>Time</dt><dd>${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}</dd></div><div><dt>Skills</dt><dd>${coins}/${world.coins.length}</dd></div><div><dt>Projects</dt><dd>${found().length}/${world.parcels.length}</dd></div></dl><div class="p-acts"><a class="p-btn main" href="${esc(D.social.email)}">Email Satish</a><button class="p-btn line" data-again>Ride again</button></div>${projectButtons(found())}</div>`;
    }
    if (next !== "ride") menu.querySelector<HTMLElement>("[data-go],a,button")?.focus({ preventScroll: true });
    else box.focus({ preventScroll: true });
    if (was !== next) o.changed();
  }
  function reset() {
    Object.assign(me, { d: 0, x: -1.6, vx: 0, v: 0, y: 0, vy: 0, air: false, lean: 0, pitch: 0, boost: 0.35, shake: 0, safe: 0, score: 0, combo: 1, comboT: 0, time: 0, near: 0, crashes: 0, coast: 0 });
    [...world.parcels, ...world.coins].forEach((p) => {
      p.got = false;
      p.mesh.scale.setScalar(1);
    });
    cars.forEach((c) => (c.s = -999));
    lastZone = "";
    $(".r-card").hidden = true;
  }
  let lastZone = "",
    cardT = 0;
  const card = (i: number) => {
    const p = D.projects[i],
      c = $(".r-card");
    c.innerHTML = `<img src="${p.image}" alt=""><span><small>Project found</small>${esc(p.title)}</span>`;
    c.dataset.id = String(p.id);
    c.hidden = false;
    c.classList.remove("on");
    void c.offsetWidth;
    c.classList.add("on");
    cardT = 4.5;
  };

  /* ---------- input ---------- */
  const listen = <E extends Event>(type: string, fn: (e: E) => void, target: EventTarget = window) =>
    target.addEventListener(type, fn as EventListener, { signal: stop.signal });
  const KEYS: Record<string, string> = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowDown: "d", KeyS: "d", ArrowUp: "u", KeyW: "u", Space: "b", ShiftLeft: "b" };
  listen("keydown", (e: KeyboardEvent) => {
    if (!o.active() || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.("input,.p-dlg")) return;
    if (mode !== "ride") return;
    if (e.code === "KeyH" && !e.repeat) return horn();
    if (e.code === "KeyC" && !e.repeat) return void (view = (view + 1) % 3);
    if (e.code === "KeyP") return show("pause");
    const k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
    key[k] = 1;
  });
  listen("keyup", (e: KeyboardEvent) => {
    delete key[KEYS[e.code]];
  });
  const letGo = () => {
    for (const k in key) delete key[k];
    pad.querySelectorAll(".on").forEach((b) => b.classList.remove("on"));
  };
  listen("blur", letGo);
  listen("visibilitychange", () => document.hidden && mode === "ride" && show("pause"), document);
  pad.querySelectorAll<HTMLElement>("[data-k]").forEach((b) => {
    const k = b.dataset.k!;
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add("on");
      key[k] = 1;
      o.buzz(6);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => {
      b.classList.remove("on");
      delete key[k];
    };
    b.oncontextmenu = (e) => e.preventDefault();
  });
  listen(
    "click",
    (e: MouseEvent) => {
      const el = e.target as Element,
        has = (s: string) => el.closest(s);
      if (has("[data-again]")) {
        reset();
        show("ride");
      } else if (has("[data-go]")) show("ride");
      else if (has("[data-pause]")) show("pause");
      else if (has("[data-cam]")) {
        view = (view + 1) % 3;
        box.focus({ preventScroll: true });
      } else if (has(".r-card")) {
        const id = $(".r-card").dataset.id!;
        show("pause");
        menu.querySelector<HTMLElement>(`[data-arg="${id}"]`)?.click();
      }
    },
    box,
  );

  /* ---------- riding ---------- */
  function spawn(c: (typeof cars)[number]) {
    const s = me.d + 190 + Math.random() * 230;
    if (s > world.END - 25) return;
    const lane = c.kind.speed ? (Math.random() * 4) | 0 : [0, 3][(Math.random() * 2) | 0],
      x = c.kind.speed ? LANES[lane] : LANES[lane] * 1.08,
      dir = lane < 2 ? 1 : -1;
    if (cars.some((q) => q !== c && Math.abs(q.s - s) < (Math.abs(q.x - x) < 1.5 ? 24 : 9)) || world.ramps.some((r) => Math.abs(r.s - s) < 30)) return;
    Object.assign(c, { s, x, dir, v: c.kind.speed * (dir > 0 ? 1 : 0.8) * (0.85 + Math.random() * 0.3), hit: 0, near: false, spin: 0 });
    c.g.rotation.set(0, c.kind.speed ? (dir > 0 ? 0 : Math.PI) : Math.random() * 6.28, 0);
  }
  function crash(c: (typeof cars)[number]) {
    me.crashes++;
    me.shake = 1;
    me.safe = 2;
    me.v = Math.min(me.v, 7);
    me.vx = (me.x < c.x ? -1 : 1) * 9;
    me.combo = 1;
    c.hit = 1;
    /* oncoming traffic stops dead, the rest is nudged on, and everything makes room for the bike */
    if (c.kind.speed) c.v = c.dir > 0 ? c.v + 5 : 0;
    c.aside = c.x + (me.x < c.x ? 1 : -1) * 1.7;
    puff(me.x, 0.8, -me.d - 1, 16, 5, 0.7);
    tone(80, 0.3, "square", 0.08);
    o.buzz(80);
    say(c.kind.name === "cow" ? "Sorry, cow!" : ["Ouch!", "Horn OK please!", "Too close!"][me.crashes % 3]);
  }
  function step(dt: number) {
    const riding = mode === "ride",
      steer = riding ? (key.r || 0) - (key.l || 0) : 0,
      burn = boosting() && !me.air,
      off = Math.abs(me.x) > ROAD - 0.35 && !me.air,
      ended = me.d >= world.END;
    me.time += riding && !ended ? dt : 0;
    if (burn) me.boost = Math.max(0, me.boost - dt * 0.3);
    const want = ended ? 0 : off ? 13 : key.d ? 8 : burn ? 43 : key.u ? 30 : 25;
    me.v = damp(me.v, want, want < me.v ? (key.d ? 2.6 : ended ? 1.3 : 0.8) : burn ? 1.7 : 0.75, dt);
    me.d += me.v * dt;
    const grip = me.air ? 1.2 : 7.5,
      curve = world.curve(me.d);
    me.vx = damp(me.vx, steer * (4.6 + me.v * 0.15) * Math.min(1, me.v / 6), grip, dt);
    /* corners push the bike outwards */
    me.x += (me.vx - (me.air ? 0 : curve.x * me.v * me.v * 1.25)) * dt;
    if (Math.abs(me.x) > 7.3) {
      me.x = Math.sign(me.x) * 7.3;
      me.vx *= -0.2;
    }
    if (off && me.v > 5 && Math.random() < dt * 40) puff(me.x, 0.12, -me.d + 0.8, 2, 2.2, 0.8);
    bend.value.set(damp(bend.value.x, curve.x, 1.6, dt), damp(bend.value.y, curve.y, 1.6, dt));

    /* ramps and jumps */
    const ramp = world.ramps.find((r) => Math.abs(r.s - me.d) < 3 && Math.abs(r.x - me.x) < 1.6);
    if (ramp && !me.air) {
      me.y = ((me.d - ramp.s + 3) / 6) * 1.15;
      me.vy = 0.19 * me.v + 2.2;
    } else if (me.y > 0.02 || me.vy > 0) {
      if (!me.air) {
        me.air = true;
        earn(150);
        say("Airborne!");
      }
      me.vy -= 15.5 * dt;
      me.y += me.vy * dt;
      if (me.y <= 0) {
        puff(me.x, 0.1, -me.d + 0.5, 12, 3.4, 0.7);
        me.shake = Math.max(me.shake, 0.35);
        me.y = me.vy = 0;
        me.air = false;
        o.buzz(25);
      }
    }

    /* traffic */
    me.safe = Math.max(0, me.safe - dt);
    for (const c of cars) {
      if (c.s < me.d - 24) {
        c.g.visible = false;
        if (riding) spawn(c);
        if (c.s < me.d - 24) continue;
      }
      c.v = damp(c.v, c.kind.speed, c.hit ? 0.8 : 0, dt);
      /* do not drive through the one in front */
      const ahead = cars.find((q) => q !== c && q.dir === c.dir && Math.abs(q.x - c.x) < 1.4 && (q.s - c.s) * c.dir > 0 && (q.s - c.s) * c.dir < 9 + q.kind.half[1]);
      if (ahead) c.v = Math.min(c.v, ahead.v);
      c.s += c.v * c.dir * dt;
      if (c.hit) c.x = damp(c.x, c.aside, 6, dt);
      const ds = Math.abs(c.s - me.d),
        dx = Math.abs(c.x - me.x);
      if (riding && !ended && !me.safe && me.y < c.kind.height * 0.75 && ds < c.kind.half[1] + 0.95 && dx < c.kind.half[0] + 0.34) crash(c);
      else if (riding && !c.near && !c.hit && ds < c.kind.half[1] && dx < c.kind.half[0] + 1.25 && me.v > 14) {
        c.near = true;
        me.near++;
        me.boost = Math.min(1, me.boost + 0.16);
        earn(100);
        say(me.air ? "Over the top!" : "Close one!");
        tone(330 + me.combo * 60, 0.12);
      }
      const g = c.g;
      g.visible = c.s < me.d + (weak ? 200 : 300);
      g.position.set(c.x, c.kind.speed ? Math.abs(Math.sin(c.s * 0.7)) * 0.018 : 0, -c.s);
      if (c.kind.name === "rickshaw") g.rotation.z = Math.sin(c.s * 0.5) * 0.016;
      if (!c.kind.speed) g.rotation.x = Math.sin(t * 1.3 + c.x) * 0.012;
      if (c.hit > 0 && c.kind.speed) {
        c.spin += dt * 9;
        g.rotation.z = Math.sin(c.spin) * 0.06 * Math.max(0, 1 - c.spin / 9);
      }
    }

    /* parcels and coins */
    for (const [list, reach] of [[world.parcels, 1.45], [world.coins, 1.25]] as const)
      for (const p of list) {
        if (p.got || p.s > me.d + 60 || p.s < me.d - 6) continue;
        const near = p.s - me.d;
        /* a gentle pull, so a near miss still counts */
        if (near < 16 && near > 0 && Math.abs(p.x - me.x) < 2.4 && Math.abs(p.y - me.y - 0.9) < 1.6) p.mesh.position.x = damp(p.mesh.position.x, me.x, 5, dt);
        if (Math.abs(near) < 1.4 && Math.abs(p.mesh.position.x - me.x) < reach && Math.abs(p.y - me.y - 0.9) < 1.5) {
          p.got = true;
          p.mesh.position.x = p.x;
          puff(me.x, p.y, -p.s, 7, 3, 0.35);
          if (list === world.parcels) {
            earn(500);
            card(p.i);
            [523, 659, 784].forEach((f, n) => tone(f, 0.18, "triangle", 0.05, n * 0.07));
          } else {
            earn(200);
            me.boost = Math.min(1, me.boost + 0.2);
            say(D.about.technologies[p.i]);
            tone(880, 0.14);
          }
          o.buzz(12);
        }
      }
    if (riding) {
      me.score += Math.round(me.v * dt * 1.2);
      me.comboT -= dt;
      if (me.comboT < 0 && me.combo > 1) me.combo = 1;
      const z = world.zone(me.d).name;
      if (z !== lastZone) {
        if (lastZone && z !== "Open road" && z !== "Finish") say(z);
        lastZone = z;
      }
      if (ended && (me.coast += dt) > 1.9) show("end");
    }
  }

  /* ---------- the bike's body language, camera and drawing ---------- */
  const look = new THREE.Vector3(0, 1, -8),
    eye = new THREE.Vector3(-1.6, 2, 5),
    want = new THREE.Vector3(),
    sunAt = new THREE.Vector3();
  let fresh = true,
    trail = 6;
  function pose(dt: number) {
    const burn = boosting() && !me.air;
    me.lean = damp(me.lean, clamp(-me.vx * 0.062, -0.62, 0.62), 9, dt);
    const slope = me.air ? clamp(me.vy * 0.035, -0.3, 0.3) : me.y > 0.02 ? 0.19 : burn ? 0.13 : key.d ? -0.04 : 0;
    me.pitch = damp(me.pitch, slope, me.air ? 4 : 7, dt);
    bike.root.position.set(me.x, me.y, -me.d);
    bike.root.rotation.set(0, clamp(-me.vx * 0.018, -0.2, 0.2), 0);
    /* a wheelie turns around the back wheel */
    bike.lean.rotation.set(me.pitch, 0, me.lean);
    bike.lean.position.set(0, me.pitch > 0 ? Math.sin(me.pitch) * 0.68 : 0, 0);
    if (!me.air) bike.lean.position.y += Math.sin(me.d * 2.1) * 0.006 + (Math.abs(me.x) > ROAD ? Math.sin(me.d * 5) * 0.03 : 0);
    bike.front.rotation.x = bike.back.rotation.x = -me.d / 0.35;
    bike.fork.rotation.y = clamp(-me.vx * 0.022, -0.3, 0.3) + (mode === "menu" ? 0.28 : 0);
    bike.head.rotation.set(-me.pitch * 0.8, -me.vx * 0.045 + (mode === "menu" ? Math.sin(t * 0.5) * 0.35 : 0), -me.lean * 0.7);
    if (me.safe > 0) bike.root.rotation.z = Math.sin(t * 22) * 0.1 * me.safe * 0.5;
    bike.flutter(t, mode === "menu" ? 3 : me.v, clamp(-me.vx * 0.12, -1, 1));
    if (burn) puff(me.x, 0.38, -me.d + 1.1, 1, 1.4, 0.35);

    const narrow = camera.aspect < 0.8;
    let fov = 58 + me.v * 0.28 + (burn ? 7 : 0),
      focus = 4.6;
    if (mode === "menu") {
      /* a slow walk around the parked bike */
      const a = 0.62 + (o.reduce ? 0 : Math.sin(t * 0.16) * 0.42),
        r = narrow ? 4.5 : 3.5;
      want.set(me.x + Math.sin(a) * r, 0.92 + (o.reduce ? 0 : Math.sin(t * 0.21) * 0.22), -me.d + Math.cos(a) * r);
      look.set(me.x + (narrow ? 0 : -0.62), narrow ? 0.35 : 0.82, -me.d - 0.1);
      fov = 42;
      focus = r;
      eye.lerp(want, fresh ? 1 : 1 - Math.exp(-3 * dt));
    } else {
      const back = [narrow ? 4.7 : 3.7, 2.7, 0.05][view] + (burn && !o.reduce ? 0.5 : 0),
        up = [1.95, 0.72, 1.62][view];
      want.set(me.x * (view === 2 ? 1 : 0.86), up + me.y * 0.7, -me.d + back);
      eye.x = damp(eye.x, want.x, 9, dt);
      eye.y = damp(eye.y, want.y, 7, dt);
      trail = view === 2 ? back : damp(trail, back + me.v * 0.02, 4, dt);
      eye.z = trail - me.d;
      look.set(me.x * 0.72 + me.vx * 0.1, (view === 1 ? 1.35 : 1.15) + me.y * 0.55, -me.d - 7);
      focus = Math.max(1.5, eye.z + me.d + 0.2);
    }
    fresh = false;
    camera.layers[view !== 2 || mode === "menu" ? "enable" : "disable"](1);
    camera.position.copy(eye);
    me.shake = Math.max(0, me.shake - dt * 1.7);
    if (me.shake && !o.reduce) camera.position.add(sunAt.set(Math.sin(t * 61), Math.sin(t * 53), 0).multiplyScalar(me.shake * me.shake * 0.24));
    camera.lookAt(look);
    if (mode !== "menu" && !o.reduce) camera.rotateZ(me.lean * -0.12);
    camera.fov = damp(camera.fov, fov * (narrow && mode !== "menu" ? 1.12 : 1), 5, dt);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    for (const p of world.parcels) if (!p.got && p.mesh.visible) {
      p.mesh.position.y = p.y + Math.sin(t * 2.4 + p.s) * 0.1;
      p.mesh.rotation.y = t * 1.2;
    }
    for (const c of world.coins) if (!c.got && c.mesh.visible) {
      c.mesh.position.y = c.y + Math.sin(t * 2.2 + c.s) * 0.08;
      c.mesh.rotation.y = Math.sin(t * 1.7 + c.s) * 0.7;
    }
    for (let i = 0; i < DUST; i++) {
      const q = dust[i];
      if (q.l <= 0) continue;
      q.l -= dt;
      dp[i * 3] += q.v.x * dt;
      dp[i * 3 + 1] += q.v.y * dt;
      dp[i * 3 + 2] += q.v.z * dt;
      q.v.multiplyScalar(1 - dt * 1.5);
      da[i * 2] = Math.max(0, q.l / q.max) * 0.4;
      da[i * 2 + 1] = q.r * (1.6 - q.l / q.max);
    }
    dg.attributes.position.needsUpdate = dg.attributes.a.needsUpdate = true;

    const u = post.look,
      mo = world.mood;
    /* in play only the distance softens; the menu shot is a close portrait */
    u.focus.value = damp(u.focus.value, focus, 6, dt);
    u.aperture.value = damp(u.aperture.value, mode === "ride" ? 0.9 : mode === "menu" ? 4.2 : 5.5, 4, dt);
    u.expo.value = mo.expo;
    u.density.value = mo.density;
    u.rush.value = damp(u.rush.value, burn && !o.reduce ? 1 : 0, 5, dt);
    u.time.value = t % 10;
    u.fogCol.value.copy(mo.fog);
    u.sunFog.value.copy(mo.glow);
    u.sunDir.value.copy(mo.dir).transformDirection(camera.matrixWorldInverse);
    dm.uniforms.color.value.copy(mo.fog).lerp(mo.glow, 0.4);
    sunAt.copy(mo.dir).multiplyScalar(100).add(camera.position).project(camera);
    const front = u.sunDir.value.z < 0 ? 1 : 0,
      edge = Math.max(Math.abs(sunAt.x), Math.abs(sunAt.y));
    sunAt.set(sunAt.x / 2 + 0.5, sunAt.y / 2 + 0.5, front * mo.rays * clamp(1.8 - edge, 0, 1));
  }
  function paintHud(dt: number) {
    $(".r-score").textContent = me.score.toLocaleString("en-US");
    $(".r-combo").textContent = me.combo > 1 ? `x${me.combo}` : "";
    const kmh = Math.round(me.v * 3.2);
    if (kmh !== shown) $(".r-speed b").textContent = String((shown = kmh));
    $(".r-boost i").style.transform = `scaleX(${me.boost.toFixed(3)})`;
    $(".r-map i").style.transform = `scaleX(${Math.min(1, me.d / world.END).toFixed(4)})`;
    if (cardT > 0 && (cardT -= dt) <= 0) $(".r-card").hidden = true;
  }

  /* ---------- size and speed ---------- */
  let W = 0,
    H = 0;
  function size() {
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w || !h) return;
    W = w;
    H = h;
    /* a hard cap on pixels keeps a maximised window on a 4K screen smooth */
    const s = Math.min(scale, Math.sqrt((weak ? 1.1e6 : 2.6e6) / (w * h)));
    renderer.setPixelRatio(s);
    renderer.setSize(w, h, false);
    post.size(canvas.width, canvas.height, quality);
    dm.uniforms.px.value = canvas.height * 0.9;
    camera.aspect = w / h;
  }
  const ro = new ResizeObserver(() => {
    size();
    drawn = 0;
  });
  let slow = 0,
    frames = 0,
    settle = 1,
    drawn = 0;
  /** Steps the picture quality down when the device cannot keep up. */
  function pace(ms: number) {
    slow += ms;
    if (++frames < 40) return;
    const avg = slow / frames;
    slow = frames = 0;
    if (settle-- > 0 || avg < 21) return;
    if (scale > 0.8) scale = Math.max(0.8, scale - (scale > 1.2 ? 0.25 : 0.1));
    else if (quality > 0) quality = (quality - 1) as Quality;
    else if (scale > 0.6) scale -= 0.15;
    else return;
    settle = 1;
    size();
  }
  function frame(dt: number) {
    world.update(me.d, t, camera.aspect > 0.9);
    pose(dt);
    world.bounce(renderer, bike.root.position);
    post.render(scene, camera, sunAt);
  }
  let raf = 0,
    last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    /* a frame can be stamped earlier than the code that asked for it */
    const ms = clamp(now - last, 0, 100);
    last = now;
    engine();
    if (!o.active()) {
      if (mode === "ride") show("pause");
      return;
    }
    if (!W) return;
    const still = mode === "pause" || mode === "end" || (mode === "menu" && o.reduce);
    if (still && drawn > 40) return;
    drawn = still ? drawn + 1 : 0;
    const dt = Math.min(0.05, ms / 1000);
    t += dt;
    if (mode === "ride") {
      /* small steps, so nothing is skipped at boost speed */
      for (let n = Math.ceil(dt / 0.012), i = 0; i < n; i++) step(dt / n);
      paintHud(dt);
      pace(ms);
    }
    frame(dt);
  };

  size();
  world.update(0, 0, camera.aspect > 0.9);
  world.prime(renderer);
  await warm(renderer, scene, camera);
  if (!dead) {
    world.bounce(renderer, bike.root.position, true);
    ro.observe(box);
    show("menu");
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  return {
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      stop.abort();
      ro.disconnect();
      mode = "menu";
      engine();
      scene.traverse((q) => {
        const mesh = q as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const x of [mesh.material].flat()) {
          const map = (x as THREE.MeshStandardMaterial | undefined)?.map;
          map?.dispose();
          x?.dispose();
        }
        if ((q as THREE.InstancedMesh).isInstancedMesh) (q as THREE.InstancedMesh).dispose();
      });
      world.dispose();
      m.dispose();
      post.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      host.innerHTML = "";
    },
    pause: () => mode === "ride" && show("pause"),
    layers: () => (mode === "ride" ? 1 : 0),
    get debug() {
      return {
        me, key, cars, world, renderer, post, camera, show, frame,
        get mode() { return mode; },
        get tier() { return { quality, scale, w: canvas.width, h: canvas.height }; },
        view: (v: number) => (view = v),
      };
    },
  };
}
