/** Satish World: a 3D run-and-jump through every project, from morning to night. */
import "../bike/bike.css";
import "./platform.css";

import * as THREE from "three";

import type { Options, Ride } from "../bike";
import { bend, createMaterials } from "../bike/kit";
import { buildBoard, buildCoin } from "../bike/models";
import { createPost, type Quality } from "../bike/post";
import { warm } from "../bike/warm";
import { esc } from "../content";
import { buildLevel, createPlayer, type Events, PX, step } from "./level";
import { buildBlock, buildBug, buildFlag, buildPlank, buildSatish, buildSign, buildSlab, buildSpring } from "./models";
import { createScenery } from "./scenery";

const ico = (p: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const BEST = "satish-world-best",
  { clamp, damp } = THREE.MathUtils;

export async function mountWorld(host: HTMLElement, o: Options): Promise<Ride> {
  const D = o.content,
    touch = matchMedia("(pointer:coarse)").matches,
    $ = <T extends HTMLElement = HTMLElement>(s: string) => host.querySelector<T>(s)!;
  host.innerHTML = `<div class="ride world" tabindex="-1"><canvas aria-label="Satish World, a 3D platform game. Every project in it is also listed in the Projects app."></canvas>
    <div class="r-hud" hidden><div class="r-l"><b class="r-score">0</b><span class="r-combo"></span></div><div class="r-map" aria-hidden="true"><i></i></div>
      <div class="r-btns"><button data-pause aria-label="Pause">${ico('<path d="M8 5v14M16 5v14"/>')}</button></div>
      <p class="w-count"><span data-n="p"></span><span data-n="s"></span></p><button class="r-card" hidden></button><p class="r-say" role="status"></p></div>
    <div class="r-pad" hidden><div><button data-k="l" aria-label="Run left">${ico('<path d="M15 5l-7 7 7 7"/>')}</button><button data-k="r" aria-label="Run right">${ico('<path d="M9 5l7 7-7 7"/>')}</button></div><div><button data-k="j" class="big" aria-label="Jump">${ico('<path d="M5 14l7-7 7 7"/>')}</button></div></div>
    <div class="r-menu"><p class="r-load" role="status">Building the world</p></div></div>`;
  const box = $(".ride"),
    canvas = $<HTMLCanvasElement>("canvas"),
    menu = $(".r-menu"),
    hud = $(".r-hud"),
    pad = $(".r-pad"),
    stop = new AbortController(),
    accent = getComputedStyle(host).getPropertyValue("--accent-fill").trim() || "#d0861f",
    breathe = () => new Promise((r) => setTimeout(r, 0));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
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
  /* the ride bends its road; nothing bends here */
  bend.value.set(0, 0);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(36, 1, 0.3, 400),
    m = createMaterials(),
    L = buildLevel(D.projects, D.about.technologies.length),
    tech = D.about.technologies;
  await breathe();
  const land = createScenery(scene, m, L, !weak);
  await breathe();

  /* ---------- the level in 3D ---------- */
  const stay: { x: number; r: number; g: THREE.Object3D }[] = [],
    put = <T extends THREE.Object3D>(g: T, x: number, r = 3) => {
      scene.add(g);
      stay.push({ x, r, g });
      return g;
    };
  L.slabs.forEach((s, i) => {
    const near = (x: number) => L.slabs.some((q) => q !== s && (Math.abs(q.x - x) < 2 || Math.abs(q.x + q.w - x) < 2));
    put(buildSlab(m, s, i + 1, [near(s.x), near(s.x + s.w)]), (s.x + s.w / 2) * PX, (s.w * PX) / 2 + 2);
  });
  L.zones.forEach((z, i) => {
    const x = (z.x0 + (i ? 120 : 330)) * PX;
    put(buildSign(m, z.name), x).position.set(x, 0, -2.6);
  });
  await breathe();
  const planks = L.planks.map((p) => {
      const g = put(buildPlank(m, p.w, !!p.span, accent), p.home * PX, 6);
      return { p, g, dip: 0 };
    }),
    springs = L.springs.map((s) => {
      const q = buildSpring(m, accent);
      put(q.g, s.x * PX).position.x = s.x * PX;
      return { s, ...q };
    }),
    blocks = L.blocks.map((b) => {
      const q = buildBlock(m, accent, pics[b.i]),
        x = (b.x + b.w / 2) * PX;
      put(q.g, x).position.x = x;
      /* the project's hoarding waits underground until its block is hit */
      const board = put(buildBoard(m, D.projects[b.i].title, pics[b.i]), x, 6);
      board.scale.setScalar(0.72);
      board.position.set(x + 1.2, -7, -4.75);
      board.visible = false;
      return { b, x, board, up: 0, turn: 0, ...q };
    }),
    coins = L.coins.map((c) => {
      const g = put(buildCoin(m, tech[c.i], accent), c.x * PX);
      g.position.x = c.x * PX;
      g.scale.setScalar(0.82);
      return { c, g };
    }),
    bugs = L.bugs.map((b) => ({ b, ...buildBug(m, b.fly), yaw: 0 })),
    flag = buildFlag(m, accent);
  bugs.forEach((q) => scene.add(q.g));
  put(flag.g, L.flag * PX, 5).position.set(L.flag * PX, 0, -0.9);
  await breathe();
  const hero = buildSatish(m);
  scene.add(hero.root);
  scene.traverse((q) => {
    /* nothing is bent off its own bounds here, so what is out of view can be skipped */
    const mesh = q as THREE.Mesh;
    if (mesh.isMesh && !(mesh as THREE.InstancedMesh).isInstancedMesh && mesh.geometry.type !== "SphereGeometry") mesh.frustumCulled = true;
  });
  const post = createPost(renderer);

  /* dust, splashes and sparkles: soft round points */
  const DUST = 110,
    dp = new Float32Array(DUST * 3).fill(-99),
    da = new Float32Array(DUST * 2),
    dc = new Float32Array(DUST * 3),
    dust = Array.from({ length: DUST }, () => ({ v: new THREE.Vector3(), l: 0, max: 1, r: 0.3, g: 0 })),
    dg = new THREE.BufferGeometry(),
    dm = new THREE.ShaderMaterial({
      vertexShader: "attribute vec2 a; attribute vec3 c; varying float o; varying vec3 k; uniform float px; void main(){ k = c; vec4 p = modelViewMatrix*vec4(position,1.); o = a.x; gl_Position = projectionMatrix*p; gl_PointSize = a.y*px/max(.6,-p.z); }",
      fragmentShader: "varying float o; varying vec3 k; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(k, o*pow(max(0.,1.-d),1.5)); }",
      uniforms: { px: { value: 600 } }, transparent: true, depthWrite: false, toneMapped: false,
    });
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  dg.setAttribute("a", new THREE.BufferAttribute(da, 2));
  dg.setAttribute("c", new THREE.BufferAttribute(dc, 3));
  const cloud = new THREE.Points(dg, dm),
    tint = new THREE.Color();
  cloud.frustumCulled = false;
  scene.add(cloud);
  let di = 0;
  const puff = (x: number, y: number, n: number, power: number, color: string, r = 0.4, fall = 0) => {
    tint.set(color);
    for (; n > 0; n--) {
      const q = dust[di];
      dp.set([x + (Math.random() - 0.5) * 0.4, y, (Math.random() - 0.5) * 0.5], di * 3);
      tint.toArray(dc, di * 3);
      q.v.set((Math.random() - 0.5) * power, Math.random() * power * (fall ? 1.4 : 0.5), (Math.random() - 0.5) * power * 0.6);
      q.max = q.l = 0.45 + Math.random() * 0.5;
      q.r = r * (0.6 + Math.random() * 0.8);
      q.g = fall;
      di = (di + 1) % DUST;
    }
  };

  /* ---------- state ---------- */
  type Mode = "menu" | "ride" | "pause" | "end";
  let mode: Mode = "menu",
    me = createPlayer(),
    t = 0,
    score = 0,
    combo = 1,
    comboT = 0,
    time = 0,
    shake = 0,
    squash = 0,
    cheer = 0,
    coast = 0,
    zone = 0,
    cardT = 0,
    dirty = true,
    best = 0;
  const key: Record<string, number> = {};
  try {
    best = Number(localStorage.getItem(BEST)) || 0;
  } catch {
    /* storage is blocked */
  }
  const say = (text: string) => {
    const p = $(".r-say");
    p.textContent = text;
    p.classList.remove("on");
    void p.offsetWidth;
    p.classList.add("on");
  };
  const earn = (n: number) => {
    score += n * combo;
    combo = Math.min(8, combo + 1);
    comboT = 5;
    dirty = true;
  };
  const tone = (f: number, d: number, type: OscillatorType = "triangle", vol = 0.05, at = 0, to = f) => {
    const ac = o.audio();
    if (!ac) return;
    const q = ac.createOscillator(),
      g = ac.createGain(),
      n = ac.currentTime + at;
    q.type = type;
    q.frequency.setValueAtTime(f, n);
    q.frequency.exponentialRampToValueAtTime(to, n + d);
    g.gain.setValueAtTime(vol, n);
    g.gain.exponentialRampToValueAtTime(0.001, n + d);
    q.connect(g).connect(ac.destination);
    q.start(n);
    q.stop(n + d);
  };
  const dusty = () => ["#b99b6b", "#c98f6c", "#d2a566", "#8b93ad"][zone];
  const events: Events = {
    coin(c) {
      earn(200);
      say(tech[c.i]);
      tone(880, 0.09);
      tone(1175, 0.16, "triangle", 0.05, 0.07);
      puff(c.x * PX, c.y * PX, 9, 3, "#ffd27a", 0.22);
      o.buzz(12);
    },
    block(b) {
      earn(500);
      const p = D.projects[b.i],
        c = $(".r-card");
      c.innerHTML = `<img src="${p.image}" alt=""><span><small>Project found</small>${esc(p.title)}</span>`;
      c.dataset.id = String(p.id);
      c.hidden = false;
      c.classList.remove("on");
      void c.offsetWidth;
      c.classList.add("on");
      cardT = 4.5;
      cheer = 1;
      [523, 659, 784].forEach((f, n) => tone(f, 0.18, "triangle", 0.05, n * 0.07));
      puff((b.x + b.w / 2) * PX, b.y * PX, 14, 4, "#ffcf87", 0.3);
      shake = 0.35;
      o.buzz(20);
    },
    stomp(b) {
      earn(150);
      say(b.fly ? "Caught in production!" : "Bug fixed!");
      tone(210, 0.16, "square", 0.05, 0, 70);
      puff(b.x * PX, b.y * PX + 0.3, 14, 5, b.fly ? "#7fb6d6" : "#d0513a", 0.3);
      shake = 0.3;
      o.buzz(25);
    },
    hurt() {
      combo = 1;
      score = Math.max(0, score - 100);
      say("A bug! Jump on it to fix it.");
      tone(120, 0.3, "square", 0.06, 0, 60);
      shake = 0.7;
      dirty = true;
      o.buzz(80);
    },
    spring(s) {
      tone(240, 0.3, "triangle", 0.07, 0, 760);
      puff(s.x * PX, 0.4, 8, 3, dusty(), 0.4);
      squash = -1;
      o.buzz(20);
    },
    jump(second) {
      tone(second ? 420 : 300, 0.14, "triangle", 0.035, 0, second ? 720 : 520);
      puff(me.x * PX, me.y * PX + 0.05, second ? 9 : 4, second ? 3 : 1.8, second ? "#fff0d2" : dusty(), 0.3);
      squash = -0.7;
    },
    land(v) {
      squash = Math.min(1, v / 13);
      if (v > 5) puff(me.x * PX, me.y * PX + 0.06, 8, 2.6, dusty(), 0.45);
    },
    fall(x) {
      puff(x * PX, -2.9, 26, 7, "#b8d6dc", 0.4, 12);
      say("Splash!");
      tone(500, 0.35, "sine", 0.06, 0, 90);
      combo = 1;
      dirty = true;
      o.buzz(60);
    },
    finish() {
      cheer = 3;
      score += Math.max(0, 3000 - Math.round(time) * 10);
      dirty = true;
      [523, 659, 784, 1047].forEach((f, n) => tone(f, 0.3, "triangle", 0.05, n * 0.11));
    },
  };

  /* ---------- menus ---------- */
  const found = () => L.blocks.filter((b) => b.hit),
    buttons = () =>
      found().length ? `<ul class="r-list">${found().map((b) => `<li><button data-app="projects" data-arg="${D.projects[b.i].id}"><img src="${D.projects[b.i].image}" alt="">${esc(D.projects[b.i].title)}</button></li>`).join("")}</ul>` : "",
    how = touch ? "Hold the arrows to run. Tap jump twice for a double jump." : "Arrow keys to run, Space to jump, and again in the air for a double jump.";
  function show(next: Mode) {
    const was = mode;
    mode = next;
    const on = next === "ride";
    hud.hidden = !on;
    pad.hidden = !on || !touch;
    menu.hidden = on;
    menu.className = "r-menu " + next;
    for (const k in key) delete key[k];
    if (next === "menu")
      menu.innerHTML = `<div class="r-in"><h3>Satish World</h3><p>Hit the crates from below to raise each project's billboard, collect the skills, and jump on the bugs.</p><button class="p-btn main" data-go>Play</button><p class="r-how">${how}${best ? ` Best score: ${best.toLocaleString("en-US")}.` : ""}</p></div>`;
    if (next === "pause")
      menu.innerHTML = `<div class="r-in"><h3>Paused</h3><div class="p-acts"><button class="p-btn main" data-go>Keep playing</button><button class="p-btn line" data-again>Start again</button></div>${found().length ? `<p>Projects found so far:</p>${buttons()}` : `<p>${how}</p>`}</div>`;
    if (next === "end") {
      const record = score > best,
        s = Math.floor(time);
      if (record) {
        best = score;
        try {
          localStorage.setItem(BEST, String(best));
        } catch {
          /* storage is blocked */
        }
      }
      menu.innerHTML = `<div class="r-in"><h3>${record ? "New best score" : "You made it. Now say hello."}</h3><dl><div><dt>Score</dt><dd>${score.toLocaleString("en-US")}</dd></div><div><dt>Time</dt><dd>${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}</dd></div><div><dt>Skills</dt><dd>${L.coins.filter((c) => c.got).length}/${L.coins.length}</dd></div><div><dt>Projects</dt><dd>${found().length}/${L.blocks.length}</dd></div></dl><div class="p-acts"><a class="p-btn main" href="${esc(D.social.email)}">Email Satish</a><button class="p-btn line" data-again>Play again</button></div>${buttons()}</div>`;
    }
    if (!on) menu.querySelector<HTMLElement>("[data-go],a,button")?.focus({ preventScroll: true });
    else box.focus({ preventScroll: true });
    if (was !== next) o.changed();
  }
  function reset() {
    me = createPlayer();
    const fresh = buildLevel(D.projects, tech.length);
    L.blocks.forEach((b, i) => Object.assign(b, fresh.blocks[i]));
    L.coins.forEach((b, i) => Object.assign(b, fresh.coins[i]));
    L.bugs.forEach((b, i) => Object.assign(b, fresh.bugs[i]));
    blocks.forEach((q) => {
      q.up = q.turn = 0;
      q.open(false);
      q.board.visible = false;
    });
    score = time = shake = coast = zone = cheer = 0;
    combo = 1;
    dirty = true;
    $(".r-card").hidden = true;
  }

  /* ---------- input ---------- */
  const listen = <E extends Event>(type: string, fn: (e: E) => void, target: EventTarget = window) =>
    target.addEventListener(type, fn as EventListener, { signal: stop.signal });
  const KEYS: Record<string, string> = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "j", KeyW: "j", Space: "j" };
  const press = (k: string) => {
    if (k === "j" && !key.j) me.buffer = 8;
    key[k] = 1;
  };
  listen("keydown", (e: KeyboardEvent) => {
    if (mode !== "ride" || !o.active() || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.("input,.p-dlg")) return;
    if (e.code === "KeyP") return show("pause");
    const k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
    if (!e.repeat) press(k);
  });
  listen("keyup", (e: KeyboardEvent) => {
    delete key[KEYS[e.code]];
  });
  listen("blur", () => {
    for (const k in key) delete key[k];
    pad.querySelectorAll(".on").forEach((b) => b.classList.remove("on"));
  });
  listen("visibilitychange", () => document.hidden && mode === "ride" && show("pause"), document);
  pad.querySelectorAll<HTMLElement>("[data-k]").forEach((b) => {
    const k = b.dataset.k!;
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add("on");
      press(k);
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
      const has = (s: string) => (e.target as Element).closest(s);
      if (has("[data-again]")) {
        reset();
        show("ride");
      } else if (has("[data-go]")) show("ride");
      else if (has("[data-pause]")) show("pause");
      else if (has(".r-card")) {
        const id = $(".r-card").dataset.id!;
        show("pause");
        menu.querySelector<HTMLElement>(`[data-arg="${id}"]`)?.click();
      }
    },
    box,
  );

  /* ---------- movement ---------- */
  let gait = 0,
    yaw = 0.5,
    lean = 0,
    airy = 0,
    flat = 0,
    flatV = 0;
  function poseHero(dt: number, x: number, y: number) {
    const v = me.vx / 5,
      speed = Math.abs(v),
      playing = mode !== "menu";
    gait += me.vx * dt * 1.72;
    yaw = damp(yaw, !playing ? 0.32 + Math.sin(t * 0.5) * 0.08 : me.done ? 0.1 : me.dir * 1.18, 13, dt);
    airy = damp(airy, me.on ? 0 : 1, 16, dt);
    lean = damp(lean, speed * 0.16, 8, dt);
    /* a spring for squash and stretch */
    if (squash) {
      flatV += squash * 5.5;
      squash = 0;
    }
    flatV += (-flat * 190 - flatV * 15) * dt;
    flat = clamp(flat + flatV * dt, -0.22, 0.24);
    const s = o.reduce ? 0 : flat,
      run = Math.min(1, speed) * (1 - airy),
      rest = 1 - Math.min(1, speed),
      swing = Math.sin(gait * me.dir),
      bob = Math.abs(Math.cos(gait)) * 0.055 * run;
    cheer = Math.max(0, cheer - dt);
    const wave = !playing || (cheer > 0 && me.on && speed < 0.3) || me.done ? 1 : 0;
    hero.root.position.set(x, y + bob, 0);
    hero.root.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6);
    hero.turn.rotation.y = yaw;
    hero.body.rotation.x = lean + airy * clamp(-me.vy * 0.012, -0.12, 0.16);
    const breath = Math.sin(t * 2.2) * 0.012 * rest;
    hero.torso.position.y = 0.74 + breath;
    hero.torso.rotation.y = swing * 0.16 * run;
    hero.head.rotation.set(-lean * 0.7 + breath * 2 - airy * clamp(me.vy * 0.016, -0.2, 0.25), -swing * 0.1 * run + (playing ? -me.dir * 0.22 * rest : Math.sin(t * 0.6) * 0.2), wave ? Math.sin(t * 3) * 0.05 : 0);
    hero.legs.forEach((q, i) => {
      const w = Math.sin(gait * me.dir + i * Math.PI),
        lift = Math.max(0, Math.cos(gait * me.dir + i * Math.PI));
      q.up.rotation.x = -w * 0.86 * run + airy * (i ? -0.95 : 0.28);
      q.low.rotation.x = (0.18 + lift * 1.15) * run + airy * (i ? 1.25 : 0.75);
    });
    hero.arms.forEach((q, i) => {
      const w = Math.sin(gait * me.dir + i * Math.PI),
        side = i ? 1 : -1;
      q.up.rotation.x = w * 0.85 * run + airy * (i ? -2.3 : 0.7);
      q.up.rotation.z = side * (0.13 + airy * 0.3 + rest * 0.03);
      q.low.rotation.x = -0.25 - 0.95 * run - airy * 0.35;
      /* a wave hello with the hand nearest the light */
      if (i && wave) {
        q.up.rotation.set(-0.2, 0, 2.45);
        q.low.rotation.set(0, 0, 0.35 + Math.sin(t * 7) * 0.38);
      } else if (q.low.rotation.z) q.low.rotation.set(q.low.rotation.x, 0, 0);
    });
    hero.root.visible = !(me.inv % 12 > 6);
  }
  const eye = new THREE.Vector3(),
    look = new THREE.Vector3(),
    want = new THREE.Vector3(),
    sunAt = new THREE.Vector3();
  let fresh = true,
    ahead = 1;
  function frame(dt: number, k: number) {
    const x = (me.px + (me.x - me.px) * k) * PX,
      y = (me.py + (me.y - me.py) * k) * PX,
      narrow = camera.aspect < 0.8,
      menuing = mode === "menu";
    poseHero(dt, x, y);

    /* camera: a long lens at the height of the path, leading the way you run */
    ahead = damp(ahead, me.dir * (narrow ? 0.9 : 2.1), 1.6, dt);
    if (menuing) {
      const a = o.reduce ? 0.2 : 0.2 + Math.sin(t * 0.15) * 0.28,
        r = narrow ? 5.6 : 4.5;
      want.set(x + Math.sin(a) * r, 1.35 + (o.reduce ? 0 : Math.sin(t * 0.2) * 0.12), Math.cos(a) * r);
      sunAt.set(x + (narrow ? 0 : -0.95), narrow ? 0.45 : 1.02, 0);
    } else {
      const dist = narrow ? 14.5 : camera.aspect < 1.2 ? 12.4 : 10.4,
        high = Math.max(y * 0.55, y - 3);
      want.set(clamp(x + ahead, 3, L.end * PX), 2.45 + high * 0.8, dist);
      sunAt.set(want.x, (narrow ? 0.7 : 1.7) + high * 0.8, 0);
    }
    const f = fresh ? 1 : 1 - Math.exp(-(menuing ? 3 : 7) * dt);
    eye.lerp(want, f);
    look.lerp(sunAt, f);
    fresh = false;
    camera.position.copy(eye);
    shake = Math.max(0, shake - dt * 1.8);
    if (shake && !o.reduce) {
      camera.position.x += Math.sin(t * 63) * shake * shake * 0.22;
      camera.position.y += Math.sin(t * 51) * shake * shake * 0.22;
    }
    camera.lookAt(look);
    camera.fov = damp(camera.fov, menuing ? 38 : narrow ? 47 : 36, 4, dt);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const reach = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * eye.z;

    for (const q of stay) q.g.visible = Math.abs(q.x - eye.x) < Math.max(reach, 9) * 1.35 + q.r;
    for (const q of planks) {
      q.dip = damp(q.dip, me.plank === q.p ? 0.1 : 0, 9, dt);
      q.g.position.set((q.p.x + q.p.w / 2) * PX, q.p.y * PX - q.dip, 0);
      q.g.rotation.z = q.dip ? -clamp((me.x - q.p.x - q.p.w / 2) / q.p.w, -0.5, 0.5) * q.dip * 0.9 : 0;
    }
    for (const q of springs) {
      q.s.push = Math.max(0, q.s.push - dt * 3.4);
      q.squeeze(q.s.push > 0.8 ? 1 : Math.sin(q.s.push * 14) * q.s.push * 0.5);
    }
    for (const q of blocks) {
      const { b } = q;
      b.pop = Math.max(0, b.pop - dt * 4.5);
      if (b.hit && q.turn < 1) {
        q.turn = Math.min(1, q.turn + dt * 2.2);
        if (q.turn > 0.24) q.open(true);
      }
      q.g.position.set(q.x, (b.y + b.h / 2) * PX + Math.sin(b.pop * Math.PI) * 0.34 + (b.hit ? 0 : Math.sin(t * 2 + q.x) * 0.03), 0);
      q.g.rotation.y = b.hit ? (1 - (1 - q.turn) ** 3) * Math.PI * 2 : 0;
      if (b.hit) {
        q.up = damp(q.up, 1, 2.6, dt);
        q.board.position.y = -7 + q.up * 6.65 + Math.sin(Math.min(1, q.up) * Math.PI) * 0.5;
      } else q.board.visible = false;
    }
    for (const { c, g } of coins) {
      if (c.got) c.gone = Math.min(1, c.gone + dt * 2.4);
      if (c.gone >= 1) g.visible = false;
      g.position.y = c.y * PX + Math.sin(t * 2.2 + c.x) * 0.08 + c.gone * 1.5;
      g.rotation.y = Math.sin(t * 1.6 + c.x) * 0.6 + c.gone * 11;
      g.scale.setScalar(0.82 * (1 - c.gone ** 3));
    }
    for (const q of bugs) {
      const { b, g } = q,
        x = b.x * PX;
      g.visible = Math.abs(x - eye.x) < reach * 1.3 + 2 && b.dead < 26;
      if (!g.visible) continue;
      q.yaw = damp(q.yaw, b.v < 0 ? Math.PI : 0, 9, dt);
      const step2 = Math.sin(t * 17);
      g.position.set(x, b.y * PX + (b.fly ? 0 : Math.abs(step2) * 0.02), 0);
      g.rotation.set(0, q.yaw + 0.28, b.fly ? 0.1 : 0);
      g.scale.set(1, b.dead ? Math.max(0.12, 1 - b.dead * 0.18) : 1, 1);
      if (b.dead > 14) g.scale.multiplyScalar(1 - (b.dead - 14) / 12);
      q.legs.forEach((l, i) => (l.rotation.y = (b.fly ? 0.05 : 0.16) * step2 * (i ? 1 : -1)));
      q.wings.forEach((w, i) => (w.rotation.x = (i ? -1 : 1) * (0.35 + Math.sin(t * 60) * 0.6)));
    }
    flag.wave(t);

    for (let i = 0; i < DUST; i++) {
      const q = dust[i];
      if (q.l <= 0) continue;
      q.l -= dt;
      q.v.y -= q.g * dt;
      dp[i * 3] += q.v.x * dt;
      dp[i * 3 + 1] += q.v.y * dt;
      dp[i * 3 + 2] += q.v.z * dt;
      q.v.multiplyScalar(1 - dt * 1.6);
      da[i * 2] = Math.max(0, q.l / q.max) * 0.6;
      da[i * 2 + 1] = q.r * (1.6 - q.l / q.max);
    }
    for (const a of Object.values(dg.attributes)) a.needsUpdate = true;

    land.update(eye.x, y, t, reach);
    const u = post.look,
      mo = land.mood;
    u.focus.value = damp(u.focus.value, eye.distanceTo(hero.root.position), 6, dt);
    u.aperture.value = damp(u.aperture.value, menuing ? 4.4 : mode === "ride" ? 6.2 : 13, 4, dt);
    u.expo.value = mo.expo;
    u.density.value = mo.density;
    u.rush.value = 0;
    u.time.value = t % 10;
    u.fogCol.value.copy(mo.fog);
    u.sunFog.value.copy(mo.glow);
    u.sunDir.value.copy(mo.dir).transformDirection(camera.matrixWorldInverse);
    sunAt.copy(mo.dir).multiplyScalar(100).add(camera.position).project(camera);
    const edge = Math.max(Math.abs(sunAt.x), Math.abs(sunAt.y));
    sunAt.set(sunAt.x / 2 + 0.5, sunAt.y / 2 + 0.5, (u.sunDir.value.z < 0 ? 1 : 0) * mo.rays * clamp(1.9 - edge, 0, 1));
    land.bounce(renderer, eye.x, hero.root, fresh);
    post.render(scene, camera, sunAt);
  }
  function paintHud(dt: number) {
    $(".r-map i").style.transform = `scaleX(${Math.min(1, me.x / L.flag).toFixed(4)})`;
    if (cardT > 0 && (cardT -= dt) <= 0) $(".r-card").hidden = true;
    if (!dirty) return;
    dirty = false;
    $(".r-score").textContent = score.toLocaleString("en-US");
    $(".r-combo").textContent = combo > 1 ? `x${combo}` : "";
    $('[data-n="p"]').textContent = `Projects ${found().length}/${L.blocks.length}`;
    $('[data-n="s"]').textContent = `Skills ${L.coins.filter((c) => c.got).length}/${L.coins.length}`;
  }

  /* ---------- size and speed ---------- */
  let W = 0,
    drawn = 0,
    slow = 0,
    frames = 0,
    settle = 1;
  function size() {
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w || !h) return;
    W = w;
    renderer.setPixelRatio(Math.min(scale, Math.sqrt((weak ? 1.1e6 : 2.6e6) / (w * h))));
    renderer.setSize(w, h, false);
    post.size(canvas.width, canvas.height, quality);
    dm.uniforms.px.value = canvas.height * 1.5;
    camera.aspect = w / h;
  }
  const ro = new ResizeObserver(() => {
    size();
    drawn = 0;
  });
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
  let raf = 0,
    last = 0,
    acc = 0,
    dead = false;
  const TICK = 1 / 60;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const ms = clamp(now - last, 0, 100);
    last = now;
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
      /* the physics always runs at 60 steps a second; the picture blends between two of them */
      acc = Math.min(acc + ms / 1000, 0.1);
      while (acc >= TICK) {
        acc -= TICK;
        step(L, me, key, events);
      }
      if (!me.done) time += dt;
      if (comboT > 0 && (comboT -= dt) <= 0 && combo > 1) {
        combo = 1;
        dirty = true;
      }
      const z = L.zones.findIndex((q) => me.x < q.x1);
      if (z > zone) say(L.zones[(zone = z)].name);
      if (me.done && (coast += dt) > 2.4) show("end");
      paintHud(dt);
      pace(ms);
    }
    frame(dt, mode === "ride" ? acc / TICK : 1);
  };

  size();
  land.update(3, 0, 0, 9);
  land.prime(renderer);
  await warm(renderer, scene, camera);
  if (!dead) {
    land.bounce(renderer, 3, hero.root, true);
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
      scene.traverse((q) => {
        const mesh = q as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const x of [mesh.material].flat()) {
          (x as THREE.MeshStandardMaterial | undefined)?.map?.dispose();
          x?.dispose();
        }
        if ((q as THREE.InstancedMesh).isInstancedMesh) (q as THREE.InstancedMesh).dispose();
      });
      blocks.forEach((q) => q.dispose());
      land.dispose();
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
        key, L, renderer, post, camera, press, show,
        get me() { return me; },
        get mode() { return mode; },
        get score() { return score; },
        get tier() { return { quality, scale, w: canvas.width, h: canvas.height }; },
      };
    },
  };
}
