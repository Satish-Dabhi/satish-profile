/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * SatishOS: one set of apps, two shells (phone and desktop).
 * createOS() builds the whole interface inside `root` and returns a handle to stop it.
 */
import gsap from "gsap";
import { Flip } from "gsap/Flip";

import { drawSatish, type Pose } from "./character";
import {
  BASE,
  EXTERNAL as EXT,
  content as D,
  el as make,
  esc,
  postHTML,
  postLink,
  postList,
  projectHTML,
} from "./content";
import { createDialog } from "./dialog";
import { onScroll, reveal, shine } from "./motion";
import * as Phys from "./physics";
import type { Ride } from "./bike";
import { createBackdrop, type Backdrop } from "./scene";
import { SHELL } from "./shell";

gsap.registerPlugin(Flip);
gsap.config({ nullTargetWarn: false });

/** An open app. The element is the window on desktop and the full screen app on a phone. */
interface Win {
  k: string;
  el: any;
  [state: string]: any;
}
export interface Route {
  app?: string;
  post?: string;
  missing?: boolean;
}

export function createOS(root: HTMLElement, start: Route, onRoute: (route: Route) => void) {
  root.innerHTML = SHELL;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s: string, r: ParentNode = root): any => r.querySelector(s),
    $$ = (s: string, r: ParentNode = root): any[] => [...r.querySelectorAll(s)];
  /* Everything that outlives a click is tracked here, so destroy() can stop it. */
  const stop = new AbortController(),
    ticks = new Set<any>(),
    timers = new Set<number>();
  const on = (target: EventTarget, type: string, fn: (e: any) => void, capture = false) =>
    target.addEventListener(type, fn, { capture, signal: stop.signal });
  const onTick = (fn: any) => {
      ticks.add(fn);
      gsap.ticker.add(fn);
    },
    offTick = (fn: any) => {
      ticks.delete(fn);
      gsap.ticker.remove(fn);
    };
  const later = (fn: () => void, ms = 0) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  /** A GSAP transform value as a number. */
  const prop = (el: any, name: "x" | "y") => Number(gsap.getProperty(el, name));
  const every = (fn: () => void, ms: number) => {
    timers.add(window.setInterval(fn, ms));
  };
  const dialog = createDialog(root, reduce),
    T = (t: number) => (reduce ? 0 : t);
  const phoneMQ = matchMedia("(max-width:760px),(max-height:480px)");
  let phone = phoneMQ.matches;
  const svg = (p) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const I = {
    drop: '<path d="M12 3v13M6 11l6 6 6-6M4 21h16"/>',
    tilt: '<rect x="8" y="3" width="9" height="17" rx="2" transform="rotate(14 12 12)"/><path d="M3 9q-1 4 1 7M21 8q1 4-1 7"/>',
    about: '<circle cx="12" cy="8" r="4.500"/><path d="M4 21q0-7 8-7t8 7"/>',
    projects: '<path d="M3 7q0-2 2-2h4l2 3h8q2 0 2 2v8q0 2-2 2H5q-2 0-2-2z"/>',
    skills:
      '<circle cx="8" cy="15" r="5"/><circle cx="17" cy="9" r="4"/><circle cx="8" cy="5" r="2"/><circle cx="18" cy="18" r="2"/>',
    blog: '<path d="M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6"/>',
    messages: '<path d="M4 4h16q1 0 1 1v11q0 1-1 1h-9l-5 4v-4H4q-1 0-1-1V5q0-1 1-1zM8 9h8M8 12.500h5"/>',
    contact: '<path d="M3 6h18v13H3zM3 7l9 7 9-7"/>',
    terminal: '<path d="M4 7l5 5-5 5M12 18h8"/>',
    arcade: '<path d="M7 8h10q4 0 4 5t-3 5q-2 0-3-2H9q-1 2-3 2-3 0-3-5t4-5zM8 11v4M6 13h4M16 12v.01M18 14v.01"/>',
    doodle: '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>',
    settings:
      '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.500"/><circle cx="9" cy="17" r="2.500"/>',
    resume: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>',
    quick: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/>',
    back: '<path d="M14 5l-7 7 7 7"/>',
    moon: '<path d="M20 14A8.500 8.500 0 0110 4a8.500 8.500 0 1010 10z"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9q2 3 0 6"/>',
    wall: '<path d="M4 20v-7a8 8 0 0116 0v7M9 20v-7a3 3 0 016 0v7"/>',
    warm: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    phone: '<path d="M5 3h4l2 5-2.500 2q2 4 5.500 5.500l2-2.500 5 2v4q0 2-2 2Q3 20 3 5q0-2 2-2z"/>',
    link: '<path d="M10 14l10-10M14 4h6v6M18 14v6H4V6h6"/>',
    min: '<path d="M5 18h14"/>',
    max: '<path d="M5 5h14v14H5z"/>',
    x: '<path d="M5 5l14 14M19 5L5 19"/>',
    copy: '<path d="M9 9h11v12H9zM15 9V3H4v12h5"/>',
    eraser: '<path d="M8 20l-5-5L14 4l7 7-9 9zM8.500 9.500l7 7M7 20h14"/>',
    undo: '<path d="M8 5L3 10l5 5M3 10h11q7 0 7 6v3"/>',
    bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  };

  /* ---------- sound (off until asked for) ---------- */
  const S = { theme: "light", wall: "day", accent: "", sound: 0, warm: 0, dim: 0, pet: 1 };
  let ac: AudioContext | undefined;
  function beep(f = 520, d = 0.07, type: OscillatorType = "triangle") {
    if (!S.sound) return;
    try {
      ac = ac || new AudioContext();
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.06, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + d);
    } catch {
      /* no sound on this device */
    }
  }
  let lastHit = 0;
  const buzz = (n) => {
    if (S.sound) navigator.vibrate?.(n);
  };
  function hit(v, m) {
    const t = performance.now();
    if (t - lastHit < 45) return;
    lastHit = t;
    beep(gsap.utils.clamp(70, 420, 900 / Math.sqrt(Math.max(1, m))), 0.09, "sine");
    if (v > 9) buzz(8);
  }
  let noteT;
  function note(t: string, ms = 3600, low?: number) {
    const n = $("#note");
    n.textContent = t;
    n.classList.toggle("low", !!low);
    clearTimeout(noteT);
    gsap.killTweensOf(n);
    gsap.fromTo(
      n,
      { autoAlpha: 0, y: low ? 50 : -70, scale: 0.9 },
      { autoAlpha: 1, y: 0, scale: 1, duration: T(0.5), ease: "back.out(1.6)" },
    );
    beep(760, 0.12);
    noteT = later(() => gsap.to(n, { autoAlpha: 0, y: low ? 40 : -60, duration: T(0.3) }), ms);
  }
  function paint() {
    root.dataset.theme = S.theme;
    root.dataset.wall = S.wall;
    root.dataset.accent = S.accent;
    $("#warm").style.opacity = S.warm ? 0.22 : 0;
    $("#dim").style.opacity = S.dim;
    $("#pet").hidden = !S.pet;
    stage?.colors();
    $$("[data-set]").forEach((b) => {
      const [k, v] = b.dataset.set.split(":");
      b.setAttribute("aria-pressed", v === undefined ? (k === "theme" ? S.theme === "dark" : !!S[k]) : S[k] === v);
    });
  }
  const walls = ["day", "dusk", "mint", "blush"];
  function setWall(w) {
    S.wall = w;
    $("#wallimg").hidden = true;
    paint();
    arise(0.72, "elastic.out(1,.55)", 0.9);
    if (!reduce && !stage)
      gsap.fromTo(
        "#wall .ar",
        { scale: 0.9, transformOrigin: "50% 100%" },
        { scale: 1, duration: 0.9, stagger: 0.06, ease: "elastic.out(1,.55)" },
      );
  }
  const nextWall = () => setWall(walls[(walls.indexOf(S.wall) + 1) % walls.length]);
  function setTheme(t) {
    S.theme = t;
    if (S.wall === "day" && t === "dark") S.wall = "dusk";
    else if (S.wall === "dusk" && t === "light") S.wall = "day";
    paint();
  }
  on(document, "click", (e) => {
    if (e.target.closest("[data-next]")) {
      beep(600);
      return nextWall();
    }
    const b = e.target.closest("[data-set]");
    if (!b) return;
    const [k, v] = b.dataset.set.split(":");
    beep(600);
    if (k === "wall") return setWall(v);
    if (k === "theme") return setTheme(S.theme === "dark" ? "light" : "dark");
    S[k] = v !== undefined ? v : S[k] ? 0 : 1;
    paint();
    beep(700);
  });
  function party() {
    if (reduce) return;
    for (let i = 0; i < 60; i++) {
      const c = make('<i class="conf"></i>');
      c.style.background = ["var(--accent-fill)", "var(--cream)", "var(--navy)", "var(--accent-fill)", "#fff"][i % 5];
      root.append(c);
      gsap.to(c, {
        x: gsap.utils.random(-innerWidth / 2, innerWidth / 2),
        y: gsap.utils.random(-innerHeight * 0.6, -20),
        rotation: gsap.utils.random(-600, 600),
        duration: 1,
        ease: "power3.out",
      });
      gsap.to(c, {
        y: "+=600",
        opacity: 0,
        delay: 0.8,
        duration: 1.4,
        ease: "power1.in",
        onComplete: () => c.remove(),
      });
    }
  }

  /* ---------- apps ---------- */
  const apps: Record<string, any> = {
    about: {
      n: "About",
      w: 760,
      h: 600,
      html: () =>
        `<div class="pad g12 hero">${phone ? '<div class="lan"></div>' : `<div class="ph"><img src="${D.avatar}" alt="Cartoon portrait of Satish"></div>`}<div class="who"><h3>Hi, I'm Satish</h3><p class="lead">${D.summary}</p><p>${esc(D.about.intro[2])}</p><div class="p-acts"><button class="p-btn main" data-app="messages">Ask me something</button><button class="p-btn line" data-app="projects">See projects</button></div></div><dl class="stats">${D.about.stats.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join("")}</dl><ul class="does">${D.about.skills.map((s) => `<li><b>${esc(s.title)}</b>${esc(s.description)}</li>`).join("")}</ul></div>`,
      init: (el) => {
        const ln = $(".lan", el);
        if (ln) return badge(ln, 78);
        if (reduce) return;
        const h = $(".hero", el),
          rx = gsap.quickTo(".ph", "rotationX", { duration: 0.4 }),
          ry = gsap.quickTo($(".ph", el), "rotationY", { duration: 0.4 });
        h.onpointermove = (e) => {
          const r = $(".ph", el).getBoundingClientRect();
          ry(gsap.utils.clamp(-28, 28, (e.clientX - r.left - r.width / 2) / 7));
          rx(gsap.utils.clamp(-28, 28, -(e.clientY - r.top - r.height / 2) / 7));
        };
        h.onpointerleave = () => {
          rx(0);
          ry(0);
        };
      },
    },
    projects: {
      n: "Projects",
      w: 880,
      h: 620,
      html: () =>
        `<div class="filt" role="group" aria-label="Filter projects">${D.categories.map((c, i) => `<button data-f="${c}" aria-pressed="${!i}">${c}</button>`).join("")}</div><ul class="cards g12">${D.projects.map((p, i) => `<li data-c="${p.category}" class="${i ? "" : "first"}"><button data-p="${p.id}"><span class="fr"><img src="${p.image}" alt=""></span><span class="ct">${esc(p.title)}<small>${esc(p.category)}</small><small class="ds">${esc(p.description)}</small></span></button></li>`).join("")}</ul>`,
      init: (el) => {
        const bd = $(".bd", el),
          li = $$(".cards li", el),
          pane = detail(el, "Projects");
        const show = (id: number, from?: any) => {
          const p = D.projects.find((p) => p.id === id);
          if (p) pane.open(p.image, projectHTML(p), from);
        };
        el.nav = (id) => show(+id);
        bd.addEventListener("click", (e) => {
          const p = e.target.closest("[data-p]"),
            f = e.target.closest("[data-f]");
          if (p) {
            beep(660);
            show(+p.dataset.p, $("img", p));
          }
          if (f) {
            el.settled?.();
            const st = Flip.getState(li);
            $$("[data-f]", el).forEach((b) => b.setAttribute("aria-pressed", b === f));
            li.forEach((x) => (x.hidden = f.dataset.f !== "All" && x.dataset.c !== f.dataset.f));
            const top = li.find((x) => !x.hidden);
            li.forEach((x) => x.classList.toggle("first", x === top));
            Flip.from(st, {
              duration: T(0.5),
              ease: "power3.inOut",
              absolute: true,
              scale: true,
              onEnter: (q) => gsap.fromTo(q, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: T(0.4) }),
              onLeave: (q) => gsap.to(q, { opacity: 0, scale: 0.6, duration: T(0.25) }),
            });
          }
        });
      },
    },
    skills: {
      n: "Skills",
      w: 640,
      h: 540,
      full: 1,
      html: () =>
        `<div id="pit" aria-label="Skill bubbles"></div><div id="sinfo" aria-live="polite"><b>Throw the balls around</b><br>Tap one to see where Satish used it. The strongest colour marks the tools in most projects.</div>`,
      init: bubbles,
    },
    blog: {
      n: "Blog",
      w: 720,
      h: 560,
      html: () => `<div class="pad">${postList()}</div>`,
      init: (el) => {
        const pane = detail(el, "Blog", () => {
          el.post = "";
          syncRoute();
        });
        el.nav = (slug) => {
          const b = D.blogs.find((b) => b.url === slug);
          if (!b) return note("That post could not be found. Here is the full list.", 4200);
          el.post = b.url;
          pane.open(b.image, postHTML(b));
          syncRoute();
        };
      },
    },
    messages: {
      n: "Messages",
      w: 460,
      h: 560,
      full: 1,
      html: () => `<div class="chat"><div class="log" aria-live="polite"></div><div class="qr"></div></div>`,
      init: chat,
    },
    contact: {
      n: "Contact",
      w: 520,
      h: 450,
      html: () =>
        `<div class="pad g12 tiles">${[
          ["Email", D.me.email, D.social.email, "contact"],
          ["Call", D.me.phone, "tel:" + D.me.phone.replace(/\s/g, ""), "phone"],
          ["LinkedIn", "Work history", D.social.linkedin, "link"],
          ["GitHub", "Code", D.social.github, "terminal"],
        ]
          .map(
            ([a, b, h, i]) =>
              `<a href="${esc(h)}" ${/^http/.test(h) ? EXT : ""}>${svg(I[i])}<span>${a}<small>${esc(b)}</small></span></a>`,
          )
          .join("")}<button class="p-btn line" data-copy="${esc(D.me.email)}">${svg(I.copy)}Copy email address</button></div>`,
    },
    terminal: {
      n: "Terminal",
      w: 620,
      h: 430,
      html: () =>
        `<div class="term"><pre></pre><form><label for="cmd">satish$</label><input id="cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></form></div>`,
      init: term,
    },
    arcade: {
      n: "Arcade",
      w: 1040,
      h: 680,
      full: 1,
      html: () => `<div class="arc"></div>`,
      init: arcade,
    },
    doodle: {
      n: "Doodle",
      w: 800,
      h: 580,
      full: 1,
      html: () =>
        `<div class="draw"><div class="sheet"><canvas aria-label="Drawing area"></canvas><i class="ring" hidden></i></div><div class="tl"><div class="gp" role="group" aria-label="Colour">${["#1d2033", "#d0861f", "#a8324a", "#27539b", "#2f7f63"].map((c, i) => `<button class="sw" style="background:${c}" data-col="${c}" aria-label="${["Navy", "Ochre", "Rose", "Blue", "Green"][i]}" aria-pressed="${!i}"></button>`).join("")}</div><button class="tb" data-erase aria-pressed="false">${svg(I.eraser)}Eraser</button><div class="gp" role="group" aria-label="Brush size">${[5, 9, 20].map((n, i) => `<button class="sz" data-size="${n}" aria-label="${["Thin", "Medium", "Thick"][i]}" aria-pressed="${i === 1}"><i style="width:${n + 2}px;height:${n + 2}px"></i></button>`).join("")}</div><button class="tb" data-undo aria-label="Undo" disabled>${svg(I.undo)}</button><button class="tb" data-clear aria-label="Clear the drawing">${svg(I.bin)}</button><button class="p-btn main" data-use>Set as wallpaper</button></div></div>`,
      init: doodle,
    },
    settings: {
      n: "Settings",
      w: 520,
      h: 560,
      html: () =>
        `<div class="pad set"><h3>Wallpaper</h3><div class="wl">${walls.map((w) => `<button data-set="wall:${w}" data-wall="${w}" aria-label="${w} wallpaper"><svg viewBox="0 0 60 80" aria-hidden="true"><path d="M0 0h60v80H0z" fill="var(--w1)"/><g fill="none" stroke-width="9"><path d="M8 90V52a22 22 0 0144 0v38" stroke="var(--w3)"/><path d="M17 90V52a13 13 0 0126 0v38" stroke="var(--w2)"/><path d="M26 90V52a4 4 0 018 0v38" stroke="var(--w4)"/></g></svg></button>`).join("")}</div><h3>Accent</h3><div class="ac">${[
          ["", "#d0861f", "Ochre"],
          ["rose", "#e0768a", "Rose"],
          ["green", "#5fae8d", "Green"],
          ["blue", "#7ea4e8", "Blue"],
        ]
          .map((a) => `<button data-set="accent:${a[0]}" style="background:${a[1]}" aria-label="${a[2]}"></button>`)
          .join(
            "",
          )}</div><h3>System</h3><div class="tg"><button data-set="theme">${svg(I.moon)}Dark mode</button><button data-set="sound">${svg(I.sound)}Sounds</button><button data-set="warm">${svg(I.warm)}Night light</button><button data-drop>${svg(I.drop)}Gravity</button><button data-set="pet">${svg(I.about)}Tiny Satish</button></div><div class="p-acts"><button class="p-btn line" data-do="lock">Lock screen</button></div></div>`,
      init: paint,
    },
    resume: { n: "Resume", go: () => window.open(D.me.resumeUrl, "_blank", "noopener") },
    quick: { n: "Quick view", go: dialog.quickView },
  };
  /** A page that slides over an app's content, used by Projects and Blog. */
  function detail(el: any, backTo: string, onClose?: () => void) {
    const bd = $(".bd", el),
      shown = () => $(".det:not(.out)", el);
    const open = (image, html, from?) => {
      $(".det", el)?.remove();
      const d: any = make(
        `<div class="det" tabindex="-1"><i class="prog"></i><button class="bk">${svg(I.back)}${backTo}</button><div class="imw"><img class="im" src="${image}" alt=""></div><div class="tx">${html}</div></div>`,
      );
      d.style.top = bd.scrollTop + "px";
      d.style.height = bd.clientHeight + "px";
      bd.append(d);
      bd.style.overflow = "hidden";
      const im = $(".imw", d);
      onScroll(d, reduce);
      if (from && !reduce) {
        const a = from.getBoundingClientRect(),
          b = im.getBoundingClientRect();
        gsap.from(im, {
          x: a.left - b.left,
          y: a.top - b.top,
          scaleX: a.width / b.width,
          scaleY: a.height / b.height,
          transformOrigin: "0 0",
          duration: 0.5,
          ease: "expo.out",
        });
        gsap.from(d, { backgroundColor: "rgba(0,0,0,0)", duration: 0.3 });
        gsap.from($$(".tx>*,.bk", d), {
          y: 26,
          opacity: 0,
          duration: 0.45,
          stagger: 0.05,
          delay: 0.1,
          ease: "power3.out",
        });
      } else if (!reduce) gsap.from(d, { xPercent: 100, duration: 0.4, ease: "expo.out" });
      d.focus({ preventScroll: true });
    };
    const close = () => {
      const d = shown();
      if (!d) return false;
      bd.style.overflow = "";
      gsap.to(d, { xPercent: 100, duration: T(0.3), ease: "power2.in", onComplete: () => d.remove() });
      d.className = "det out";
      onClose?.();
      return true;
    };
    bd.addEventListener("click", (e) => {
      if (e.target.closest(".bk")) close();
    });
    el.back = close;
    el.inner = () => (shown() ? 1 : 0);
    new ResizeObserver(() => {
      const d = $(".det", el);
      if (d) d.style.height = bd.clientHeight + "px";
    }).observe(bd);
    return { open, close };
  }
  const badge = (host, len) =>
    Phys.lanyard(host, {
      len,
      reduce,
      onflip: () => beep(500),
      front: `<img src="${D.avatar}" alt="Cartoon portrait of Satish" draggable="false"><b>${esc(D.me.name)}</b><small>${esc(D.me.title)}</small>`,
      back: `<a href="${D.social.email}">Email</a><a href="${D.me.resumeUrl}" ${EXT}>Resume</a><a href="${D.social.linkedin}" ${EXT}>LinkedIn</a><a href="${D.social.github}" ${EXT}>GitHub</a>`,
    });
  const glyph = (k) => `<span class="gl">${svg(I[k])}</span>`;
  const icon = (k) => `<button class="ic" data-app="${k}">${glyph(k)}<span class="lb">${apps[k].n}</span></button>`;

  function bubbles(el) {
    const pit = $("#pit", el),
      info = $("#sinfo", el),
      norm = (s) =>
        s
          .toLowerCase()
          .replace(/[^a-z]/g, "")
          .replace(/js$/, "");
    const B = D.about.technologies.map((t, i) => {
      const used = D.projects.filter((p) => p.technologies.some((x) => norm(x) === norm(t))),
        e = make(`<button class="bub"><span>${esc(t).replace(" ", "<br>")}</span></button>`);
      pit.append(e);
      return { t, e, i, used, r: 0, lab: e.firstElementChild as HTMLElement, it: null as any };
    });
    /* one accent: the stronger the colour, the more projects used that tool */
    const tint = (b) => (b.used.length > 2 ? "var(--accent-fill)" : b.used.length ? "var(--accent-soft)" : "#fdfaf4");
    const pick = (b) => {
      B.forEach((q) => q.e.classList.toggle("sel", q === b));
      beep(400 + b.i * 40, 0.15);
      info.innerHTML = `<b>${esc(b.t)}</b><br>${b.used.length ? b.used.map((p) => `<button data-app="projects" data-arg="${p.id}">${esc(p.title)}</button>`).join(", ") : "Part of the everyday toolkit."}`;
    };
    if (reduce) {
      el.classList.add("still");
      B.forEach((b) => {
        Object.assign(b.e.style, { width: "92px", height: "92px", backgroundColor: tint(b), fontSize: "14px" });
        b.e.onclick = () => pick(b);
      });
      return;
    }
    const W = Phys.world(hit);
    let w = 0,
      h = 0,
      rc = null;
    el.phys = W;
    const size = () => {
      const a = pit.clientWidth,
        c = pit.clientHeight;
      if (!a || !c || (a === w && c === h)) return;
      const first = !w;
      w = a;
      h = c;
      W.size(w, h);
      const base = Math.sqrt((w * h * 0.46) / (18 * 3.14));
      B.forEach((b) => {
        const r = gsap.utils.clamp(29, 62, base * (0.84 + Math.min(b.used.length, 5) * 0.08)),
          s = b.e.style;
        s.width = s.height = r * 2 + "px";
        s.backgroundColor = tint(b);
        s.fontSize =
          Math.max(11.5, Math.min(r / 2.9, (r * 3) / Math.max(...b.t.split(" ").map((x) => x.length)))) + "px";
        if (first)
          b.it = W.add(
            Phys.Bodies.circle(r + Math.random() * (w - 2 * r), -r - b.i * 52, r, {
              restitution: 0.58,
              friction: 0.12,
              frictionAir: 0.004,
              density: 0.001,
              angle: Math.random() * 0.6 - 0.3,
            }),
            (q) => {
              const x = q.position.x,
                y = q.position.y;
              b.e.style.transform = `translate(${(x - b.r).toFixed(1)}px,${(y - b.r).toFixed(1)}px)`;
              b.lab.style.transform = `rotate(${q.angle.toFixed(3)}rad)`;
              if (rc && !pile) Phys.cast(b.e, rc.left + x, rc.top + y, 0, 10);
            },
          );
        else Phys.Body.scale(b.it.b, r / b.r, r / b.r);
        b.r = r;
      });
    };
    new ResizeObserver(size).observe(pit);
    size();
    const pos = (e): [number, number] => {
      const r = pit.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    B.forEach((b) => {
      let m = null;
      b.e.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick(b);
          W.kick(b.it, 0, -13, 0.1);
        }
      };
      b.e.onpointerdown = (e) => {
        b.e.setPointerCapture(e.pointerId);
        m = { x: e.clientX, y: e.clientY, d: 0 };
        W.grab(b.it, ...pos(e));
      };
      b.e.onpointermove = (e) => {
        if (!m) return;
        if (Math.hypot(e.clientX - m.x, e.clientY - m.y) > 6) m.d = 1;
        W.move(...pos(e));
      };
      b.e.onpointerup = b.e.onpointercancel = () => {
        if (!m) return;
        W.drop();
        if (!m.d) {
          pick(b);
          W.kick(b.it, 0, -9, 0.08);
        }
        m = null;
      };
    });
    const tb = make('<div id="pitb"><button class="p-btn" data-shake>Shake</button></div>');
    $(".bd", el).append(tb);
    $("[data-shake]", tb).onclick = () => {
      buzz(30);
      B.forEach((b) => W.kick(b.it, (Math.random() - 0.5) * 26, -12 - Math.random() * 16, (Math.random() - 0.5) * 0.5));
    };
    const tick = (_, dt) => {
      if (!el.isConnected) return offTick(tick);
      if (!w || el.dataset.hid || root.classList.contains("sw") || root.classList.contains("locked")) return;
      rc = pit.getBoundingClientRect();
      W.step(dt);
    };
    onTick(tick);
  }
  function chat(el) {
    const log = $(".log", el),
      qr = $(".qr", el),
      links = (a) => a.map((p) => `<button data-app="projects" data-arg="${p.id}">${esc(p.title)}</button>`).join("");
    const Q = [
      ["What do you build?", [D.summary, "Here are three to start with:" + links(D.projects.slice(0, 3))]],
      [
        "Show me mobile apps",
        ["Both of these are on Google Play:" + links(D.projects.filter((p) => p.category === "Mobile"))],
      ],
      [
        "Which tools do you use?",
        [
          esc(D.about.technologies.slice(0, 9).join(", ")) + ", and more.",
          'You can throw them around too. <button data-app="skills">Open Skills</button>',
        ],
      ],
      [
        "Do you know Liferay?",
        [
          "Yes. Portal and site development, plus theme customization." +
            links(D.projects.filter((p) => p.category === "CMS")),
        ],
      ],
      ["Where are you based?", [esc(D.me.location) + "."]],
      [
        "How do I hire you?",
        [
          `The quickest way is email. <a href="${D.social.email}">${D.me.email}</a>`,
          `My resume is here too. <a href="${D.me.resumeUrl}" ${EXT}>Open the resume</a>`,
        ],
      ],
    ];
    let busy = 0;
    const add = (h: string, me?: number) => {
      const m = make(`<div class="${me ? "me" : ""}">${h}</div>`);
      log.append(m);
      if (!reduce)
        gsap.from(m, {
          scale: 0.6,
          opacity: 0,
          y: 16,
          transformOrigin: me ? "100% 100%" : "0% 100%",
          duration: 0.35,
          ease: "back.out(1.8)",
        });
      log.scrollTop = 1e6;
      beep(me ? 520 : 680);
      return m;
    };
    const wait = (ms) => new Promise<void>((r) => later(r, reduce ? 0 : ms));
    const say = async (a) => {
      for (const t of a) {
        const d = make('<div class="ty"><i></i><i></i><i></i></div>');
        log.append(d);
        log.scrollTop = 1e6;
        if (!reduce) gsap.to($$("i", d), { y: -6, duration: 0.25, stagger: { each: 0.1, repeat: -1, yoyo: true } });
        await wait(750);
        gsap.killTweensOf($$("i", d));
        d.remove();
        add(t);
        await wait(200);
      }
    };
    Q.forEach(([q, a]: any[]) => {
      const b = make(`<button>${q}</button>`);
      b.onclick = async () => {
        if (busy) return;
        busy = 1;
        add(q, 1);
        await wait(250);
        await say(a);
        busy = 0;
      };
      qr.append(b);
    });
    busy = 1;
    say(["Hi, this is Satish's auto-reply. Pick a question below."]).then(() => (busy = 0));
  }
  function term(el) {
    const out = $("pre", el),
      inp = $("input", el),
      bd = $(".bd", el),
      past = [];
    let at = 0;
    const say = (h) => {
      const d = document.createElement("div");
      d.innerHTML = h;
      out.append(d);
      if (!reduce) gsap.from(d, { opacity: 0, x: -10, duration: 0.2 });
      bd.scrollTop = 1e6;
    };
    const C = {
      help: () =>
        'about, projects, open 3, skills, blog,\ncontact, resume, clear\nwallpaper  next wallpaper\ndark       switch the lights\nride       start Satish Rides\nplay       start Satish World\nparty      you should try it\ngravity    let go of everything\n<span class="c">sudo hire satish</span>',
      about: () => D.summary,
      projects: () => D.projects.map((p, i) => `${String(i + 1).padStart(2)}  ${esc(p.title)}`).join("\n"),
      ls: () => C.projects(),
      open: (n) => {
        const p = D.projects[n - 1];
        if (!p) return "Give a number from 1 to 10, for example: open 3";
        openApp("projects", null, p.id);
        return "Opening " + esc(p.title);
      },
      skills: () => D.about.technologies.join(", "),
      blog: () => D.blogs.map((b) => postLink(b, esc(b.title))).join("\n"),
      contact: () => `<a href="${D.social.email}">${D.me.email}</a>\n${D.me.phone}`,
      resume: () => `<a href="${D.me.resumeUrl}" ${EXT}>Open the resume</a>`,
      wallpaper: () => {
        nextWall();
        return "Wallpaper: " + S.wall;
      },
      dark: () => {
        setTheme(S.theme === "dark" ? "light" : "dark");
        return "Theme: " + S.theme;
      },
      play: () => {
        openApp("arcade", null, "satish-world");
        return "Starting Satish World";
      },
      ride: () => {
        openApp("arcade", null, "satish-rides");
        return "Starting Satish Rides";
      },
      party: () => {
        party();
        return "Wooo!";
      },
      gravity: () => {
        later(drop, 300);
        return pile ? "Putting it all back." : "Hold on to something.";
      },
      whoami: () => "A visitor with good taste.",
      sudo: (s) => {
        if (s !== "hire satish") return "Try: sudo hire satish";
        party();
        later(() => openApp("contact"), 900);
        return "Permission granted. Excellent choice.";
      },
    };
    say('SatishOS terminal. Type <span class="c">help</span> to see commands.');
    $("form", el).onsubmit = (e) => {
      e.preventDefault();
      const v = inp.value.trim();
      inp.value = "";
      if (!v) return;
      past.push(v);
      at = past.length;
      beep(300, 0.05, "square");
      if (v === "clear") {
        out.innerHTML = "";
        return;
      }
      say(`<span class="c">satish$</span> ${esc(v)}`);
      const [c, ...r] = v.toLowerCase().split(/\s+/);
      say(
        Object.prototype.hasOwnProperty.call(C, c)
          ? C[c](r.join(" "))
          : `No command called ${esc(c)}. Type help for the list.`,
      );
    };
    inp.onkeydown = (e) => {
      if (e.key === "ArrowUp" && at) {
        inp.value = past[--at];
        e.preventDefault();
      }
      if (e.key === "ArrowDown") {
        at = Math.min(past.length, at + 1);
        inp.value = past[at] || "";
      }
    };
    $(".term", el).onclick = (e) => {
      if (!getSelection().toString() && !e.target.closest("a")) inp.focus({ preventScroll: true });
    };
    if (!phone) later(() => inp.focus({ preventScroll: true }), 60);
  }
  function doodle(el) {
    const c = $("canvas", el),
      g = c.getContext("2d"),
      ring = $(".ring", el),
      PAPER = "#fdfaf4",
      past: HTMLCanvasElement[] = [];
    let col = "#1d2033",
      width = 9,
      erase = false,
      last = null,
      mid = null,
      drawn = 0;
    const copy = () => {
      const o = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height });
      o.getContext("2d").drawImage(c, 0, 0);
      return o;
    };
    const blank = () => {
      g.fillStyle = PAPER;
      g.fillRect(0, 0, c.width, c.height);
    };
    const fit = () => {
      const w = c.clientWidth,
        h = c.clientHeight;
      if (!w || !h || (c.width === w * 2 && c.height === h * 2)) return;
      const old = drawn ? copy() : null;
      c.width = w * 2;
      c.height = h * 2;
      blank();
      if (old) g.drawImage(old, 0, 0);
      g.lineCap = g.lineJoin = "round";
    };
    new ResizeObserver(fit).observe(c);
    fit();
    const undo = $("[data-undo]", el),
      keep = () => {
        past.push(copy());
        if (past.length > 12) past.shift();
        undo.disabled = false;
      },
      back = () => {
        const o = past.pop();
        undo.disabled = !past.length;
        if (!o) return;
        blank();
        g.drawImage(o, 0, 0);
        beep(420);
      };
    const wide = () => (erase ? width * 2.6 : width);
    const pt = (e): [number, number] => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height];
    };
    /* curves through the midpoints, so fast strokes stay smooth */
    const line = (p) => {
      const m = [(last[0] + p[0]) / 2, (last[1] + p[1]) / 2];
      g.strokeStyle = erase ? PAPER : col;
      g.lineWidth = wide() * 2;
      g.beginPath();
      g.moveTo(mid[0], mid[1]);
      g.quadraticCurveTo(last[0], last[1], m[0] + 0.1, m[1]);
      g.stroke();
      last = p;
      mid = m;
      drawn = 1;
    };
    const show = (e) => {
      const r = c.getBoundingClientRect(),
        d = wide();
      ring.hidden = false;
      ring.style.cssText = `width:${d}px;height:${d}px;transform:translate(${e.clientX - r.left - d / 2}px,${e.clientY - r.top - d / 2}px)`;
      ring.classList.toggle("er", erase);
    };
    c.onpointerdown = (e) => {
      if (last) return;
      c.setPointerCapture(e.pointerId);
      keep();
      last = mid = pt(e);
      line(last);
      show(e);
    };
    c.onpointermove = (e) => {
      if (e.pointerType === "mouse" || last) show(e);
      if (!last) return;
      const steps = e.getCoalescedEvents?.() ?? [];
      for (const q of steps.length ? steps : [e]) line(pt(q));
    };
    c.onpointerup = c.onpointercancel = (e) => {
      last = null;
      if (e.pointerType !== "mouse") ring.hidden = true;
    };
    c.onpointerleave = () => {
      if (!last) ring.hidden = true;
    };
    const rub = (on: boolean) => {
      erase = on;
      $("[data-erase]", el).setAttribute("aria-pressed", on);
      $$(".sw", el).forEach((b) => b.setAttribute("aria-pressed", !on && b.dataset.col === col));
    };
    el.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        back();
      } else if (e.key.toLowerCase() === "e" && !e.ctrlKey && !e.metaKey) rub(!erase);
    });
    $(".tl", el).onclick = (e) => {
      const at = (q) => e.target.closest(q),
        s = at("[data-col]"),
        z = at("[data-size]");
      if (s) {
        col = s.dataset.col;
        rub(false);
      }
      if (z) {
        width = +z.dataset.size;
        $$(".sz", el).forEach((b) => b.setAttribute("aria-pressed", b === z));
      }
      if (at("[data-erase]")) rub(!erase);
      if (at("[data-undo]")) back();
      if (at("[data-clear]")) {
        if (drawn) keep();
        blank();
        drawn = 0;
      }
      if (at("[data-use]")) {
        const im = $("#wallimg");
        im.src = c.toDataURL("image/jpeg", 0.9);
        im.hidden = false;
        root.dataset.wall = "day";
        note("Your doodle is the wallpaper now.");
        goHome();
      }
    };
  }
  /** The game shelf. Both games are 3D; browsers without 3D get the flat Satish World in a frame. */
  function arcade(el) {
    const a = $(".arc", el),
      games = [
        ["satish-rides", "Satish Rides", "A 3D ride past every project"],
        ["satish-world", "Satish World", "Run, jump and raise every project"],
      ],
      flat = () => {
        el.classList.remove("play");
        a.innerHTML = `<iframe src="${BASE}/arcade/satish-world/index.html" title="Satish World"></iframe>`;
        const f = $("iframe", a);
        f.onload = () => f.focus();
        mark();
      },
      frameGame = () => $("iframe", a)?.contentWindow?.P;
    let ride: Ride | null = null,
      turn = 0;
    const leave = () => {
      turn++;
      ride?.destroy();
      ride = null;
      el.playing = 0;
      el.classList.remove("play");
    };
    const menu = () => {
      leave();
      a.innerHTML = `<div class="pick">${games.map(([k, n, t]) => `<button data-g="${k}"><img src="${BASE}/arcade/${k}/cover.jpg" alt=""><span>${n}<small>${t}</small></span></button>`).join("")}</div>`;
      mark();
    };
    el.nav = async (k) => {
      if (!games.some((q) => q[0] === k)) return;
      leave();
      const mine = turn;
      el.playing = 1;
      const world = k === "satish-world";
      el.classList.add("play");
      mark();
      a.innerHTML = `<div class="wait" role="status">Loading ${world ? "the world" : "the bike"}</div>`;
      try {
        const mount = world ? (await import("./platform")).mountWorld : (await import("./bike")).mountRide;
        if (mine !== turn || !el.isConnected) return;
        const host = make('<div class="rhost"></div>');
        a.replaceChildren(host);
        const got = await mount(host, {
          content: D,
          reduce,
          active: () =>
            el.isConnected && !el.dataset.hid && !document.hidden && cur === "arcade" && !root.classList.contains("locked") && !root.classList.contains("sw") && !shadeOn && !searchOn && !dialog.isOpen(),
          audio: () => (S.sound ? (ac = ac || new AudioContext()) : null),
          buzz: (n) => navigator.vibrate?.(n),
          changed: () => later(settle),
        });
        if (mine !== turn || !el.isConnected) return got.destroy();
        ride = got;
        el.ride = got;
      } catch (e) {
        console.error(e);
        if (mine !== turn) return;
        if (world) return flat();
        menu();
        note("This browser could not start the 3D game. Satish World works without 3D.", 5200);
      }
    };
    el.inner = () => (el.playing ? 1 + (ride ? ride.layers() : frameGame()?.isOpen() ? 1 : 0) : 0);
    el.back = () => {
      if (!el.playing) return false;
      if (ride?.layers()) ride.pause();
      else if (frameGame()?.isOpen()) frameGame().close();
      else menu();
      return true;
    };
    el.dispose = leave;
    a.onclick = (e) => {
      const g = e.target.closest("[data-g]");
      if (g) el.nav(g.dataset.g);
    };
    menu();
  }

  /* ---------- shells ---------- */
  const home = $("#home"),
    dock = $("#dock"),
    layer = $("#apps"),
    run: Record<string, Win> = {};
  let z = 1,
    cur: string | null = null,
    slot = 0;
  const clockSVG = `<svg viewBox="0 0 100 100" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<path d="M50 10v${i % 3 ? 4 : 9}" transform="rotate(${i * 30} 50 50)" stroke="currentColor" stroke-width="${i % 3 ? 2 : 3.5}" stroke-linecap="round"/>`).join("")}<g class="hands"><path class="hh" d="M50 52V29" stroke="#000" stroke-width="6" stroke-linecap="round"/><path class="mm" d="M50 52V18" stroke="#000" stroke-width="4" stroke-linecap="round"/></g><path class="hh" d="M50 52V29" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path class="mm" d="M50 52V18" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path class="ss" d="M50 57V15" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="var(--accent)"/></svg>`;
  const clockW = `<div class="wg sq clock" role="img" aria-label="Clock">${clockSVG}</div>`,
    projW = `<button class="wg sq proj" data-app="projects">${D.projects
      .slice(0, 5)
      .map((p, i) => `<img class="${i ? "" : "on"}" src="${p.image}" alt="">`)
      .join("")}<b></b></button>`;
  const main = ["projects", "messages", "contact", "resume"],
    rest = ["about", "skills", "blog", "terminal", "arcade", "doodle", "settings", "quick"];
  function shell() {
    root.className = "sos " + (phone ? "phone" : "desk") + ["locked", "relief"].map((c) => (root.classList.contains(c) ? " " + c : "")).join("");
    $("#dots")?.remove();
    if (phone) {
      home.innerHTML = `<div class="pg"><div class="intro"><h2>${esc(D.me.name)}</h2><p>${esc(D.me.title)}, ${esc(D.me.location)}</p></div><div class="two">${clockW}${projW}</div><ul class="grid">${rest.map((k) => `<li>${icon(k)}</li>`).join("")}</ul></div><div class="pg b"><button class="wg wide" data-app="blog" data-arg="${D.blogs[0].url}">${esc(D.blogs[0].title)}<small>Latest post, ${esc(D.blogs[0].readTime)}</small></button><button class="wg wide game" data-app="arcade" data-arg="satish-rides"><img src="${BASE}/arcade/satish-rides/cover.jpg" alt=""><span>Satish Rides<small>A 3D ride past every project</small></span></button><button class="wg wide" data-app="arcade" data-arg="satish-world">Satish World<small>Run, jump and find all ten projects</small></button></div>`;
      dock.innerHTML = main.map(icon).join("");
      home.after(make('<div id="dots" aria-hidden="true"><i class="on"></i><i></i></div>'));
      home.onscroll = () => {
        const i = Math.round(home.scrollLeft / home.clientWidth);
        $$("#dots i").forEach((d, j) => d.classList.toggle("on", i === j));
        /* the relief behind slides at its own depth as the pages move */
        if (!reduce) stage?.look((home.scrollLeft / home.clientWidth) * 120, 0);
      };
    } else {
      home.innerHTML = `<div class="intro"><h2>${esc(D.me.name)}</h2><p>${esc(D.me.title)} in ${esc(D.me.location)}. ${D.summary}</p><div class="p-acts"><button class="p-btn main" data-app="projects">See projects</button><a class="p-btn" href="${D.social.email}">Email Satish</a></div></div><div class="lan"></div><div class="wgs">${clockW}${projW}</div>`;
      badge($(".lan", home), 96);
      home.onscroll = null;
      dock.innerHTML = [
        "projects",
        "about",
        "skills",
        "messages",
        "blog",
        "contact",
        "terminal",
        "arcade",
        "doodle",
        "settings",
        "resume",
      ]
        .map(icon)
        .join("");
    }
    $("#find").innerHTML = svg(I.search);
    $("#ctl").innerHTML =
      '<svg width="58" height="18" viewBox="0 0 58 18" aria-hidden="true" fill="currentColor"><path d="M1 12h3v4H1zM6 9h3v7H6zM11 6h3v10h-3zM16 2h3v14h-3z"/><rect x="29" y="3" width="24" height="12" rx="3.500" fill="none" stroke="currentColor" stroke-width="2"/><rect x="32" y="6" width="15" height="6" rx="1"/><path d="M55 7v4" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/></svg>';
    projTitle();
    tick();
    mark();
    requestAnimationFrame(relight);
  }
  let pi = 0;
  const projTitle = () =>
    $$(".proj").forEach((w) => {
      $$("img", w).forEach((m, i) => {
        m.classList.toggle("on", i === pi);
      });
      $("b", w).textContent = D.projects[pi].title;
      w.dataset.arg = D.projects[pi].id;
    });
  every(() => {
    if (document.hidden || (cur && phone)) return;
    const ws = $$(".proj");
    if (!ws.length) return;
    const o = pi;
    pi = (pi + 1) % 5;
    projTitle();
    if (!reduce)
      for (const w of ws) {
        const a = $$("img", w)[o],
          b = $$("img", w)[pi];
        gsap.fromTo(
          b,
          { xPercent: 100, opacity: 1 },
          { xPercent: 0, duration: 0.7, ease: "expo.inOut", clearProps: "all" },
        );
        gsap.fromTo(
          a,
          { xPercent: 0, opacity: 1 },
          { xPercent: -100, duration: 0.7, ease: "expo.inOut", clearProps: "all" },
        );
      }
  }, 4500);
  function tick() {
    const d = new Date(),
      t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    $("#time").textContent = t;
    const L = $("#lock .t");
    if (L) {
      L.textContent = t.replace(/\s*[AP]M/i, "");
      $("#lock .d").textContent = d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
    }
    const s = d.getSeconds(),
      m = d.getMinutes() + s / 60,
      h = (d.getHours() % 12) + m / 60;
    $$(".clock").forEach((c) => {
      $$(".hh", c).forEach((q) => q.setAttribute("transform", `rotate(${h * 30} 50 50)`));
      $$(".mm", c).forEach((q) => q.setAttribute("transform", `rotate(${m * 6} 50 50)`));
      $(".ss", c).setAttribute("transform", `rotate(${s * 6} 50 50)`);
    });
  }
  every(tick, 1000);
  /** Keeps the address bar on /projects, /blog or /blog/post, so any view can be shared. */
  const syncRoute = () => {
    const post = cur === "blog" ? run.blog.el.post || "" : "",
      path = BASE + (cur === "projects" ? "/projects" : cur === "blog" ? "/blog" + (post && "/" + post) : "/");
    if (location.pathname !== path || location.hash) history.replaceState(history.state, "", path);
    onRoute({ app: cur ?? undefined, post: post || undefined });
  };
  const mark = () => {
    syncRoute();
    $$("#dock .ic").forEach((b) => b.classList.toggle("run", !!run[b.dataset.app]));
    for (const k in run) run[k].el.classList.toggle("topw", k === cur);
    root.classList.toggle("inapp", phone && !!cur);
    root.classList.toggle("ingame", phone && cur === "arcade" && run.arcade.el.classList.contains("play"));
    later(settle);
    [home, dock, $("#pet"), $("#pile")].forEach((e) => e && (e.inert = phone && !!cur));
  };
  function iconRect(k) {
    const W = innerWidth,
      H = innerHeight;
    for (const g of $$(`#dock [data-app=${k}] .gl,#home [data-app=${k}] .gl`)) {
      const r = g.getBoundingClientRect();
      if (r.width && r.left > -5 && r.right < W + 5) return r;
    }
    return { left: W / 2 - 28, top: H - 120, width: 56, height: 56 };
  }

  function openApp(k: string, src?: any, arg?: any) {
    const a = apps[k];
    closeShade();
    closeSearch();
    if (a.go) {
      beep();
      return a.go();
    }
    beep(560, 0.1);
    let w = run[k];
    const fresh = !w,
      r = src ? src.getBoundingClientRect() : iconRect(k);
    if (fresh) {
      const el = make(
        `<section class="app" tabindex="-1" role="region" aria-label="${a.n}"><div class="cover"><span class="gl">${svg(I[k])}</span></div><header><h2>${a.n}</h2><button class="wb" data-w="min" aria-label="Minimise ${a.n}">${svg(I.min)}</button><button class="wb" data-w="max" aria-label="Maximise ${a.n}">${svg(I.max)}</button><button class="wb" data-w="x" aria-label="Close ${a.n}">${svg(I.x)}</button></header><div class="bd ${a.full ? "full" : ""}">${a.html()}</div><i class="rs"></i></section>`,
      );
      layer.append(el);
      w = run[k] = { k, el };
      if (!phone) place(w);
      a.init?.(el);
      wire(w);
      onScroll($(".bd", el), reduce, el);
    }
    const el = w.el,
      prev = cur;
    w.z = el.style.zIndex = ++z;
    delete el.dataset.hid;
    el.inert = false;
    cur = k;
    if (fresh && arg === undefined) reveal(el, reduce);
    if (arg !== undefined && el.nav) el.nav(arg);
    if (phone) {
      if (root.classList.contains("sw")) leaveSwitch();
      if (prev !== k) {
        for (const j in run) if (j !== k) hideEl(run[j]);
        const W = innerWidth,
          H = innerHeight;
        gsap.killTweensOf([el, home, dock]);
        gsap.set(el, { visibility: "visible", opacity: 1 });
        gsap.fromTo(
          el,
          { x: r.left, y: r.top, scaleX: r.width / W, scaleY: r.height / H, borderRadius: 90 },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 0, duration: T(0.52), ease: "expo.out" },
        );
        gsap.fromTo($(".cover", el), { opacity: 1 }, { opacity: 0, duration: T(0.32), delay: T(0.06) });
        gsap.to([home], { scale: 0.88, opacity: 0, duration: T(0.3) });
        if (!hinted)
          later(() => {
            if (hinted || !cur || root.classList.contains("ingame")) return;
            hinted = true;
            note("Swipe up from the bottom or press Back to go home. Hold halfway for recent apps.", 4600, 1);
          }, 1500);
      }
    } else if (fresh || w.hid) {
      const p = w.hid ? w.pos : { x: prop(el, "x"), y: prop(el, "y") };
      w.hid = 0;
      gsap.killTweensOf(el);
      const cx = r.left + r.width / 2,
        by = r.top;
      gsap.set(el, { visibility: "visible" });
      gsap.fromTo(
        el,
        { x: cx - el.offsetWidth * 0.04, y: by - el.offsetHeight * 0.05, scaleX: 0.08, scaleY: 0.05, opacity: 0.4 },
        { x: p.x, scaleX: 1, duration: T(0.42), ease: "expo.out" },
      );
      gsap.to(el, { y: p.y, scaleY: 1, opacity: 1, duration: T(0.5), ease: "back.out(1.15)" });
      gsap.fromTo($(".cover", el), { opacity: 1 }, { opacity: 0, duration: T(0.3), delay: T(0.1) });
      const di = $(`#dock [data-app=${k}] .gl`);
      if (di && !reduce)
        gsap.fromTo(
          di,
          { y: 0 },
          { y: -18, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out", clearProps: "transform" },
        );
    }
    if (pile && !phone && !w.pb) later(() => pile && run[k] === w && !w.hid && !w.pb && pile.addWin(w), 700);
    mark();
    if (k !== "terminal" && arg === undefined) el.focus({ preventScroll: true });
  }
  const hideEl = (w) => {
    w.el.dataset.hid = 1;
    w.el.inert = true;
    gsap.killTweensOf(w.el);
    gsap.set(w.el, { visibility: "hidden" });
  };
  let hinted = false,
    welcomed = false,
    unlocking = false,
    going = false;
  /**
   * The back button. Every open thing (a menu, a sheet, a dialog, a page inside an app, the app itself)
   * is one step in the browser history, so Back closes the top one and leaves the site only from the home screen.
   */
  const backable = () => phone || matchMedia("(pointer:coarse)").matches,
    layers = () =>
      root.classList.contains("locked")
        ? Number(dialog.isOpen())
        : Number(!ctx.hidden) +
          Number(dialog.isOpen()) +
          Number(!!searchOn) +
          Number(!!shadeOn) +
          Number(root.classList.contains("sw")) +
          (cur ? run[cur].el.inner?.() || 0 : 0) +
          (phone ? Number(!!cur) : Object.values(run).filter((w) => !w.hid).length) +
          Number(!!pile);
  function closeTop() {
    if (!ctx.hidden) ctx.hidden = true;
    else if (dialog.isOpen()) dialog.close();
    else if (searchOn) closeSearch();
    else if (shadeOn) closeShade();
    else if (root.classList.contains("sw")) leaveSwitch(1);
    else if (cur) {
      if (run[cur].el.back?.()) return;
      if (phone) goHome();
      else closeApp(run[cur]);
    } else if (pile) restore();
  }
  /** Brings the browser history in line with what is open. */
  function settle() {
    if (going || stop.signal.aborted || !backable()) return;
    const n = layers(),
      d = history.state?.d || 0;
    if (n > d) {
      /* browsers skip steps added without a touch, so wait for the next one */
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      for (let i = d + 1; i <= n; i++) history.pushState({ d: i }, "");
    } else if (n < d) {
      going = true;
      history.go(n - d);
    }
  }
  function goHome() {
    if (!phone) {
      Object.values(run).forEach((w) => !w.hid && minimise(w));
      return;
    }
    if (root.classList.contains("sw")) leaveSwitch(1);
    if (!cur) return;
    const w = run[cur],
      el = w.el,
      r = iconRect(cur),
      W = innerWidth,
      H = innerHeight;
    cur = null;
    beep(440);
    el.inert = true;
    el.dataset.hid = 1;
    gsap.killTweensOf([el, home]);
    gsap.to($(".cover", el), { opacity: 1, duration: T(0.2) });
    gsap.to(el, {
      x: r.left,
      y: r.top,
      scaleX: r.width / W,
      scaleY: r.height / H,
      borderRadius: 90,
      duration: T(0.42),
      ease: "expo.out",
      onComplete: () => gsap.set(el, { visibility: "hidden" }),
    });
    gsap.to(el, { opacity: 0, duration: T(0.15), delay: T(0.27) });
    gsap.to(home, { scale: 1, opacity: 1, duration: T(0.45), ease: "expo.out" });
    mark();
  }
  on(window, "popstate", () => {
    if (going) going = false;
    else if (backable()) {
      const want = history.state?.d || 0;
      for (let n = 12; n && layers() > want; n--) closeTop();
    }
    syncRoute();
    settle();
  });
  for (const type of ["click", "pointerup", "keyup"]) on(window, type, () => later(settle));
  on(root, "close", () => later(settle), true);
  function closeApp(w: Win, fly?: number) {
    const el = w.el;
    if (!phone) flat(w, pile);
    el.dispose?.();
    delete run[w.k];
    if (cur === w.k) cur = phone ? null : topMost();
    el.inert = true;
    gsap.killTweensOf(el);
    gsap.to(
      el,
      fly
        ? { y: -innerHeight, opacity: 0.3, duration: T(0.28), ease: "power2.in", onComplete: () => el.remove() }
        : { rotation: "+=13", duration: T(0.28), ease: "back.in(1.4)" },
    );
    if (!fly)
      gsap.to(el, {
        y: innerHeight + 260,
        rotation: "+=34",
        duration: T(0.55),
        delay: T(0.2),
        ease: "power2.in",
        overwrite: !!reduce,
        onComplete: () => {
          el.remove();
          beep(90, 0.16, "sine");
        },
      });
    beep(320);
    mark();
  }
  const topMost = () =>
    Object.values(run)
      .filter((w) => !w.hid)
      .sort((a, b) => b.z - a.z)[0]?.k || null;

  /* ---------- desktop windows ---------- */
  const area = () => ({ x: 8, y: 52, w: innerWidth - 16, h: innerHeight - 52 - 92 });
  function place(w) {
    const a = area(),
      d = apps[w.k],
      W = Math.min(d.w, a.w),
      H = Math.min(d.h, a.h),
      n = slot++ % 5;
    w.el.style.width = W + "px";
    w.el.style.height = H + "px";
    gsap.set(w.el, {
      x: a.x + Math.min(a.w - W, Math.max(0, (a.w - W) * 0.32) + n * 42),
      y: a.y + Math.min(a.h - H, n * 30 + 6),
    });
  }
  function minimise(w) {
    flat(w);
    const el = w.el,
      r = iconRect(w.k);
    if (!w.hid) w.pos = { x: prop(el, "x"), y: prop(el, "y") };
    w.hid = 1;
    el.dataset.hid = 1;
    el.inert = true;
    if (cur === w.k) cur = topMost();
    gsap.killTweensOf(el);
    gsap.to(el, {
      scaleX: 0.08,
      x: r.left + r.width / 2 - el.offsetWidth * 0.04,
      duration: T(0.34),
      ease: "power3.in",
    });
    gsap.to(el, {
      scaleY: 0.04,
      y: r.top,
      opacity: 0.2,
      duration: T(0.38),
      ease: "power2.in",
      onComplete: () => gsap.set(el, { visibility: "hidden" }),
    });
    beep(360);
    mark();
  }
  function snapTo(w: Win, b: any, max?: number) {
    flat(w);
    const el = w.el,
      st = Flip.getState(el);
    if (!w.old) w.old = { w: el.offsetWidth, h: el.offsetHeight, x: prop(el, "x"), y: prop(el, "y") };
    el.style.width = b.w + "px";
    el.style.height = b.h + "px";
    gsap.set(el, { x: b.x, y: b.y });
    el.classList.toggle("max", !!max);
    Flip.from(st, { duration: T(0.38), ease: "expo.out" });
  }
  function toggleMax(w) {
    if (pile) return restore();
    if (w.old) {
      const o = w.old;
      w.old = null;
      snapTo(w, o);
      w.old = null;
    } else snapTo(w, area(), 1);
  }
  function tidy() {
    if (pile) return restore();
    const ws = Object.values(run).filter((w) => !w.hid);
    if (!ws.length) return note("No open windows to tidy.");
    const a = area(),
      c = Math.min(Math.ceil(Math.sqrt(ws.length)), Math.max(1, Math.floor(a.w / 330))),
      rows = Math.ceil(ws.length / c);
    ws.forEach((w, i) =>
      snapTo(w, {
        x: a.x + ((i % c) * a.w) / c + 4,
        y: a.y + (Math.floor(i / c) * a.h) / rows + 4,
        w: a.w / c - 8,
        h: a.h / rows - 8,
      }),
    );
  }
  function wire(w) {
    const el = w.el,
      hd = $("header", el);
    el.addEventListener(
      "pointerdown",
      () => {
        if (!phone && cur !== w.k) {
          cur = w.k;
          w.z = el.style.zIndex = ++z;
          mark();
        }
      },
      true,
    );
    hd.addEventListener("click", (e) => {
      const b = e.target.closest("[data-w]");
      if (!b) return;
      ({ min: () => minimise(w), max: () => toggleMax(w), x: () => closeApp(w) })[b.dataset.w]();
    });
    hd.ondblclick = (e) => {
      if (!phone && !e.target.closest("button")) toggleMax(w);
    };
    let d = null,
      zone = null;
    const ghost = $("#ghost");
    hd.onpointerdown = (e) => {
      if (phone || e.target.closest("button")) return;
      hd.setPointerCapture(e.pointerId);
      if (w.pb) {
        pile.w.grab(w.pb, e.clientX, e.clientY);
        d = { pile: 1 };
        return;
      }
      gsap.killTweensOf(el);
      flat(w);
      const x = prop(el, "x"),
        y = prop(el, "y");
      d = { px: e.clientX, py: e.clientY, x, y, m: 0, lx: e.clientX, ly: e.clientY, lt: performance.now() };
    };
    hd.onpointermove = (e) => {
      if (!d) return;
      if (d.pile) return pile?.w.move(e.clientX, e.clientY);
      const dx = e.clientX - d.px,
        dy = e.clientY - d.py;
      if (!d.m && Math.hypot(dx, dy) < 4) return;
      if (!d.m) {
        d.m = 1;
        if (w.old) {
          const f = (e.clientX - d.x) / el.offsetWidth,
            o = w.old;
          w.old = null;
          el.classList.remove("max");
          el.style.width = o.w + "px";
          el.style.height = o.h + "px";
          d.x = e.clientX - o.w * f - dx;
        }
        gsap.set(el, { transformOrigin: `${d.px - d.x}px ${d.py - d.y}px` });
        w.ph = { vx: 0, vy: 0, rot: 0, rv: 0, held: 1, arm: (el.offsetWidth / 2 - (d.px - d.x)) / el.offsetWidth };
        if (!reduce) gsap.to(el, { "--h": 78, duration: 0.25 });
      }
      const t = performance.now(),
        q = w.ph,
        k = 16.7 / Math.max(4, t - d.lt),
        mx = e.clientX - d.lx,
        my = e.clientY - d.ly;
      if (!q) return;
      q.vx = q.vx * 0.55 + mx * k * 0.45;
      q.vy = q.vy * 0.55 + my * k * 0.45;
      q.rv += -mx * 0.022 + my * q.arm * 0.05;
      q.t = t;
      d.lx = e.clientX;
      d.ly = e.clientY;
      d.lt = t;
      gsap.set(el, {
        x: gsap.utils.clamp(80 - el.offsetWidth, innerWidth - 80, d.x + dx),
        y: gsap.utils.clamp(46, innerHeight - 130, d.y + dy),
      });
      const a = area(),
        n =
          e.clientX < 14
            ? { ...a, w: a.w / 2 - 4 }
            : e.clientX > innerWidth - 14
              ? { ...a, x: a.x + a.w / 2 + 4, w: a.w / 2 - 4 }
              : e.clientY < 50
                ? { ...a, max: 1 }
                : null;
      if (!!n !== !!zone || (n && n.x !== zone.x)) {
        if (n) {
          Object.assign(ghost.style, { left: n.x + "px", top: n.y + "px", width: n.w + "px", height: n.h + "px" });
          gsap.fromTo(
            ghost,
            { scale: 0.9, opacity: 0 },
            { scale: 1, opacity: 1, duration: T(0.25), ease: "power3.out" },
          );
        } else gsap.to(ghost, { opacity: 0, duration: T(0.15) });
      }
      zone = n;
    };
    hd.onpointerup = hd.onpointercancel = () => {
      if (!d) return;
      const q = d;
      d = null;
      if (q.pile) return pile?.w.drop();
      if (!q.m) return;
      gsap.to(el, {
        "--h": 32,
        duration: T(0.35),
        ease: "bounce.out",
        onComplete: () => el.style.removeProperty("--h"),
      });
      if (zone) {
        snapTo(w, zone, zone.max);
        gsap.to(ghost, { opacity: 0, duration: T(0.2) });
        beep(500);
        buzz(10);
      } else if (w.ph) {
        w.ph.held = 0;
        if (reduce || performance.now() - w.ph.t > 90) w.ph.vx = w.ph.vy = 0;
      }
      zone = null;
    };
    const rs = $(".rs", el);
    let q = null;
    rs.onpointerdown = (e) => {
      rs.setPointerCapture(e.pointerId);
      q = { x: e.clientX, y: e.clientY, w: el.offsetWidth, h: el.offsetHeight };
    };
    rs.onpointermove = (e) => {
      if (!q) return;
      el.style.width = Math.max(320, q.w + e.clientX - q.x) + "px";
      el.style.height = Math.max(240, q.h + e.clientY - q.y) + "px";
      w.old = null;
    };
    rs.onpointerup = rs.onpointercancel = () => (q = null);
  }
  /* dock magnification */
  dock.addEventListener("pointermove", (e) => {
    if (phone || reduce || e.pointerType === "touch") return;
    $$(".ic", dock).forEach((b) => {
      const m = b.offsetLeft + b.offsetWidth / 2 + dock.getBoundingClientRect().left,
        f = Math.max(0, 1 - Math.abs(e.clientX - m) / 130);
      gsap.to(b, { scale: 1 + f * f * 0.55, duration: 0.18, overwrite: "auto" });
    });
  });
  dock.addEventListener("pointerleave", () => {
    if (!phone) gsap.to($$(".ic", dock), { scale: 1, duration: T(0.35), ease: "back.out(2)", overwrite: "auto" });
  });

  /* ---------- weight: thrown windows, light, gravity ---------- */
  function flat(w: Win, keep?: any) {
    if (w.pb) {
      pile?.w.remove(w.pb);
      w.pb = null;
    }
    w.ph = null;
    if (!keep) gsap.set(w.el, { rotation: 0, transformOrigin: "0 0" });
  }
  onTick((_, dt) => {
    if (phone) return;
    const k = Math.min(dt, 34) / 16.7;
    for (const n in run) {
      const w = run[n],
        el = w.el;
      if (w.hid) continue;
      const q = w.ph;
      let x = prop(el, "x"),
        y = prop(el, "y");
      if (q) {
        q.rv += -q.rot * 0.055 * k;
        q.rv *= Math.pow(0.9, k);
        q.rot = gsap.utils.clamp(-13, 13, q.rot + q.rv * k);
        if (q.held) {
          q.vx *= 0.97;
          q.vy *= 0.97;
        } else {
          const W = el.offsetWidth,
            H = el.offsetHeight,
            L = 8,
            Rr = innerWidth - 8 - W,
            Tt = 50,
            Bb = Math.max(Tt, innerHeight - 96 - H);
          x += q.vx * k;
          y += q.vy * k;
          const b = (v, ax) => {
            if (Math.abs(v) > 3) {
              hit(Math.abs(v), 60);
              q.rv += (ax ? -1 : 1) * v * 0.05;
            }
            return -v * 0.45;
          };
          if (x < L && q.vx < 0) {
            if (q.vx < -1) x = Math.max(x, L - 30);
            q.vx = b(q.vx, 0);
          }
          if (x > Rr && q.vx > 0) {
            q.vx = b(q.vx, 0);
            if (x - Rr < 60) x = Rr;
          }
          if (y < Tt && q.vy < 0) {
            y = Tt;
            q.vy = b(q.vy, 1);
          }
          if (y > Bb && q.vy > 0) {
            if (y - Bb < 60) y = Bb;
            q.vy = b(q.vy, 1);
          }
          q.vx *= Math.pow(0.945, k);
          q.vy *= Math.pow(0.945, k);
          gsap.set(el, { x, y });
        }
        gsap.set(el, { rotation: reduce ? 0 : q.rot });
        if (!q.held && Math.abs(q.vx) + Math.abs(q.vy) < 0.12 && Math.abs(q.rot) + Math.abs(q.rv) < 0.06) flat(w);
      }
      if (!w.pb) Phys.cast(el, x + el.offsetWidth / 2, y + el.offsetHeight / 2, 0);
    }
  });
  /* the 3D wall loads after the page is up; the drawn one underneath stays as the fallback */
  let stage: Backdrop | null = null;
  const up = [1, 1, 1, 1];
  function arise(from: number, ease: string, duration: number, delay = 0) {
    if (reduce || !stage) return;
    gsap.killTweensOf(up);
    for (let i = 0; i < 4; i++)
      gsap.fromTo(up, { [i]: from }, { [i]: 1, duration, delay: delay + i * 0.07, ease, overwrite: false, onUpdate: () => stage?.rise(up) });
  }
  function raise() {
    try {
      const c = make('<canvas id="gl" aria-hidden="true"></canvas>') as HTMLCanvasElement;
      $("#wall").after(c);
      stage = createBackdrop(c, root, () => phone, {
        ready: () => root.classList.add("relief"),
        lost() {
          root.classList.remove("relief");
          stage?.destroy();
          stage = null;
          relight();
          c.remove();
        },
      });
      if (!stage) return c.remove();
      stage.sun(Lt.x, Lt.y);
      stage.draw();
    } catch {
      $("#gl")?.remove();
      stage = null;
    }
  }
  onTick(() => {
    if (stage && !(phone && cur && !root.classList.contains("sw")) && $("#wallimg").hidden) stage.draw();
  });
  /* the sun is a real light: move it and every shadow moves */
  const sun = $("#sun"),
    pool = $("#pool"),
    Lt = Phys.light;
  let sv: any = null,
    sd2: any = null,
    dirty = 1,
    beat = 0,
    shade2 = 1;
  let sunMoved = false;
  function relight() {
    dirty = 1;
  }
  const slim = () => !phone && innerWidth < 1100;
  function putSun(x, y, own = true) {
    sunMoved = own;
    Lt.x = gsap.utils.clamp(20, innerWidth - 20, x);
    Lt.y = gsap.utils.clamp(phone || slim() ? 20 : 66, innerHeight - 30, y);
    dirty = 1;
  }
  const dawn = () => {
    root.toggleAttribute("data-narrow", slim());
    if (slim()) return putSun(innerWidth * 0.4, 23, false);
    return phone ? putSun(124, 22, false) : putSun(innerWidth * 0.075, innerHeight * 0.2, false);
  };
  onTick((_, dt) => {
    if (sv && !sd2) {
      const k = Math.min(dt, 34) / 16.7,
        x = Lt.x + sv.x * k,
        y = Lt.y + sv.y * k;
      putSun(x, y);
      if (Lt.x !== x) sv.x *= -0.6;
      if (Lt.y !== y) sv.y *= -0.6;
      sv.x *= 0.955;
      sv.y *= 0.955;
      if (Math.hypot(sv.x, sv.y) < 0.1) sv = null;
    }
    if (dirty) {
      const t = `translate(${Lt.x.toFixed(1)}px,${Lt.y.toFixed(1)}px)`;
      sun.style.transform = t;
      stage?.sun(Lt.x, Lt.y);
      pool.style.transform = t;
      dirty = 0;
      shade2 = 1;
    }
    /* repainting every small shadow is the slow part, so those follow at a third of the rate */
    if (!shade2 || ++beat % 3) return;
    shade2 = 0;
    Phys.castAll([...$$(".wg,.ic .gl", home), dock, ...$$(".gl", dock)]);
    const cx = innerWidth / 2 - Lt.x,
      cy = innerHeight * 0.75 - Lt.y,
      d = Math.hypot(cx, cy) || 1,
      f = gsap.utils.clamp(0.4, 1.3, d / 600);
    if (!stage) $$("#wall .sd").forEach((g, i) =>
      g.setAttribute(
        "transform",
        `translate(${((cx / d) * f * (20 + i * 5)).toFixed(1)} ${((cy / d) * f * (20 + i * 5)).toFixed(1)})`,
      ),
    );
    pet.style.setProperty("--sx", (cx / d).toFixed(2));
  });
  sun.onpointerdown = (e) => {
    sun.setPointerCapture(e.pointerId);
    sv = null;
    sd2 = {
      x: e.clientX - Lt.x,
      y: e.clientY - Lt.y,
      sx: e.clientX,
      sy: e.clientY,
      m: 0,
      vx: 0,
      vy: 0,
      lx: e.clientX,
      ly: e.clientY,
      t: performance.now(),
    };
  };
  sun.onpointermove = (e) => {
    const q = sd2;
    if (!q) return;
    if (Math.hypot(e.clientX - q.sx, e.clientY - q.sy) > 5) q.m = 1;
    const t = performance.now(),
      k = 16.7 / Math.max(4, t - q.t);
    q.vx = q.vx * 0.5 + (e.clientX - q.lx) * k * 0.5;
    q.vy = q.vy * 0.5 + (e.clientY - q.ly) * k * 0.5;
    q.lx = e.clientX;
    q.ly = e.clientY;
    q.t = t;
    if (q.m) putSun(e.clientX - q.x, e.clientY - q.y);
  };
  sun.onpointerup = sun.onpointercancel = () => {
    const q = sd2;
    sd2 = null;
    if (!q) return;
    if (!q.m) return flick();
    if (!reduce && performance.now() - q.t < 90) sv = { x: q.vx, y: q.vy };
  };
  const flick = () => {
    beep(600);
    setTheme(S.theme === "dark" ? "light" : "dark");
  };
  sun.onkeydown = (e) => {
    const m = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (m) {
      e.preventDefault();
      putSun(Lt.x + m[0], Lt.y + m[1]);
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flick();
    }
  };
  /* gravity: everything on screen becomes a solid body */
  let pile: any = null,
    pileSw = 0;
  function drop() {
    if (reduce) return note("Gravity stays off because your device asks for less motion.");
    if (pile) return restore();
    closeShade();
    closeSearch();
    if (phone && cur) {
      goHome();
      return later(drop, 520);
    }
    const layer2 = make('<div id="pile"></div>'),
      W = Phys.world(hit),
      undo = make('<button class="p-btn" id="undo">Put everything back</button>');
    W.size(innerWidth, innerHeight);
    undo.onclick = () => restore();
    root.append(layer2, undo);
    pile = { w: W, el: layer2, undo };
    const els = [...$$(".wg", home), ...$$(".ic", home), ...$$(".ic", dock)];
    els.forEach((e) => {
      const src = e.matches(".ic") ? $(".gl", e) : e,
        r = src.getBoundingClientRect();
      if (!r.width || r.left < -5 || r.right > innerWidth + 5) return;
      const c = e.cloneNode(true);
      c.removeAttribute("style");
      $$("img", c).forEach((m) => m.removeAttribute("style"));
      if (e.matches(".ic")) c.setAttribute("aria-label", $(".lb", e).textContent);
      c.style.width = r.width + "px";
      c.style.height = r.height + "px";
      layer2.append(c);
      const lit = c.matches(".ic") ? $(".gl", c) : c;
      const it = W.add(
        Phys.Bodies.rectangle(r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, {
          chamfer: { radius: Math.min(r.width, r.height) * 0.27 },
          restitution: 0.36,
          friction: 0.45,
          frictionAir: 0.006,
          density: e.matches(".wg") ? 0.0016 : 0.001,
        }),
        (b) => {
          c.style.transform = `translate(${(b.position.x - r.width / 2).toFixed(1)}px,${(b.position.y - r.height / 2).toFixed(1)}px) rotate(${b.angle.toFixed(4)}rad)`;
          Phys.cast(lit, b.position.x, b.position.y, b.angle, 8);
        },
        { c, r },
      );
      W.kick(it, (Math.random() - 0.5) * 5, -Math.random() * 4, (Math.random() - 0.5) * 0.09);
      let m = null;
      c.onpointerdown = (q) => {
        m = { x: q.clientX, y: q.clientY, d: 0, id: q.pointerId };
        W.grab(it, q.clientX, q.clientY);
        const mv = (v) => {
            if (Math.hypot(v.clientX - m.x, v.clientY - m.y) > 7) m.d = 1;
            W.move(v.clientX, v.clientY);
          },
          up = () => {
            W.drop();
            if (m.d) {
              pileSw = 1;
              later(() => (pileSw = 0), 60);
            }
            removeEventListener("pointermove", mv);
            removeEventListener("pointerup", up);
            removeEventListener("pointercancel", up);
          };
        addEventListener("pointermove", mv);
        addEventListener("pointerup", up);
        addEventListener("pointercancel", up);
      };
    });
    pile.addWin = (w) => {
      gsap.killTweensOf(w.el);
      flat(w);
      gsap.set(w.el, { scale: 1, opacity: 1 });
      const el = w.el,
        ww = el.offsetWidth,
        hh = el.offsetHeight,
        x = prop(el, "x"),
        y = prop(el, "y");
      w.home = { x, y };
      el.classList.remove("max");
      w.pb = W.add(
        Phys.Bodies.rectangle(x + ww / 2, y + hh / 2, ww, hh, {
          restitution: 0.18,
          friction: 0.5,
          frictionAir: 0.01,
          density: 0.0009,
        }),
        (b) => {
          const c = Math.cos(b.angle),
            s = Math.sin(b.angle);
          gsap.set(el, {
            x: b.position.x - (ww / 2) * c + (hh / 2) * s,
            y: b.position.y - (ww / 2) * s - (hh / 2) * c,
            rotation: b.angle * 57.2958,
          });
          Phys.cast(el, b.position.x, b.position.y, b.angle, 4);
        },
      );
      W.kick(w.pb, 0, 0, (Math.random() - 0.5) * 0.03);
    };
    if (!phone) Object.values(run).forEach((w) => !w.hid && pile.addWin(w));
    root.classList.add("piled");
    measure();
    K.on = null;
    K.mode = "fall";
    pile.tick = (_, dt) => {
      if (!root.classList.contains("locked") && !(phone && cur)) W.step(dt);
    };
    onTick(pile.tick);
    beep(140, 0.3, "sine");
    buzz(40);
    note(
      phone
        ? Phys.tilt.on
          ? "Oops. Tilt your phone to slide things."
          : "Oops. Throw things around, or turn on Tilt to move in the control centre."
        : "Oops. Grab anything and throw it.",
      3200,
      1,
    );
  }
  function restore(now?: number) {
    if (!pile) return;
    const p = pile;
    pile = null;
    offTick(p.tick);
    p.undo.remove();
    Object.values(run).forEach((w) => {
      if (!w.pb) return;
      w.pb = null;
      const h = w.home;
      gsap.to(w.el, { x: h.x, y: h.y, rotation: 0, duration: now ? 0 : 0.7, ease: "back.out(1.3)" });
    });
    const end = () => {
      p.el.remove();
      if (!pile) {
        root.classList.remove("piled");
        measure();
        relight();
      }
    };
    if (now) return end();
    p.w.items.forEach((i) => {
      if (!i.c) return;
      const t = { x: i.b.position.x - i.r.width / 2, y: i.b.position.y - i.r.height / 2, a: i.b.angle };
      gsap.to(t, {
        x: i.r.left,
        y: i.r.top,
        a: Math.round(t.a / 6.2832) * 6.2832,
        duration: 0.75,
        delay: Math.random() * 0.12,
        ease: "back.out(1.25)",
        onUpdate: () => (i.c.style.transform = `translate(${t.x}px,${t.y}px) rotate(${t.a}rad)`),
      });
    });
    gsap.delayedCall(0.9, end);
    beep(520, 0.2);
  }
  on(
    document,
    "click",
    (e) => {
      if (pileSw && e.target.closest("#pile")) {
        e.stopPropagation();
        e.preventDefault();
      }
      if (e.target.closest("[data-drop]")) drop();
      const tl = e.target.closest("[data-tilt]");
      if (tl)
        Phys.sensor(note).then((on) => {
          tl.setAttribute("aria-pressed", on);
          if (on) note("Tilt your phone. Things will slide.");
        });
    },
    true,
  );
  on(window, "tiltoff", () => $$("[data-tilt]").forEach((b) => b.setAttribute("aria-pressed", false)));

  /* ---------- phone gestures: home, recent apps ---------- */
  const bar = $("#homebar");
  let g = null,
    swallow = 0;
  bar.onpointerdown = (e) => {
    bar.setPointerCapture(e.pointerId);
    g = { x: e.clientX, y: e.clientY, m: 0, t: performance.now(), ly: e.clientY };
  };
  bar.onpointermove = (e) => {
    if (!g) return;
    const dy = Math.max(0, g.y - e.clientY),
      dx = e.clientX - g.x;
    if (dy < 6 && !g.m) return;
    g.m = 1;
    if (Math.abs(e.clientY - g.ly) > 5) {
      g.ly = e.clientY;
      g.t = performance.now();
    }
    g.dy = dy;
    if (cur && !root.classList.contains("sw")) {
      const s = Math.max(0.45, 1 - (dy / innerHeight) * 0.95),
        el = run[cur].el;
      gsap.killTweensOf(el);
      gsap.set(el, {
        scale: s,
        x: (innerWidth * (1 - s)) / 2 + dx * 0.8,
        y: innerHeight * (1 - s) * 0.72 - dy * 0.12,
        borderRadius: Math.min(40, dy / 3),
      });
      gsap.set(home, { opacity: Math.min(0.5, dy / 500) });
    }
  };
  bar.onpointerup = bar.onpointercancel = () => {
    if (!g) return;
    const q = g;
    g = null;
    if (!q.m) return;
    swallow = 1;
    later(() => (swallow = 0), 60);
    const held = performance.now() - q.t > 170;
    if (root.classList.contains("sw")) return goHome();
    if ((q.dy > 70 && held) || q.dy > innerHeight * 0.5) return enterSwitch();
    if (q.dy > 40) return cur ? goHome() : 0;
    if (cur) {
      gsap.to(run[cur].el, { x: 0, y: 0, scale: 1, borderRadius: 0, duration: T(0.3), ease: "power3.out" });
      gsap.to(home, { opacity: 0, duration: T(0.2) });
    }
  };
  bar.onclick = () => {
    if (swallow) return;
    if (root.classList.contains("sw")) leaveSwitch(1);
    else if (cur) goHome();
    else if (pile) restore();
    else home.scrollTo({ left: 0, behavior: reduce ? "auto" : "smooth" });
  };
  let cards: Win[] = [],
    off = 0;
  const SW = $("#switch"),
    CS = () => (innerHeight < 480 ? 0.56 : 0.66),
    step = () => innerWidth * CS() + 20;
  function lay(t = 0.4) {
    cards.forEach((w, i) => {
      const s = CS(),
        d = i - off;
      gsap.to(w.el, {
        x: (innerWidth * (1 - s)) / 2 + d * step(),
        y: innerHeight * (1 - s) * 0.42 + Math.abs(d) * 8,
        scaleX: s,
        scaleY: s,
        opacity: 1,
        borderRadius: 34,
        duration: T(t),
        ease: "expo.out",
        overwrite: true,
      });
    });
  }
  function enterSwitch() {
    cards = Object.values(run).sort((a, b) => a.z - b.z);
    if (!cards.length) {
      gsap.to(home, { opacity: 1, scale: 1, duration: T(0.3) });
      return note("No recent apps yet.");
    }
    root.classList.add("sw");
    SW.hidden = false;
    off = cards.length - 1;
    cards.forEach((w, i) => {
      w.el.inert = true;
      gsap.set($(".cover", w.el), { opacity: 0 });
      if (w.k !== cur)
        gsap.set(w.el, { visibility: "visible", opacity: 1, scale: CS(), x: -innerWidth, y: innerHeight * 0.14 });
    });
    gsap.to(home, { opacity: 0.25, scale: 0.88, duration: T(0.3) });
    lay(0.55);
    beep(620, 0.12);
  }
  function leaveSwitch(toHome?: number) {
    root.classList.remove("sw");
    SW.hidden = true;
    const c = cur;
    cards.forEach((w) => {
      if (w.k !== c || toHome)
        gsap.to(w.el, {
          opacity: 0,
          scale: 0.4,
          duration: T(0.2),
          overwrite: true,
          onComplete: () => gsap.set(w.el, { visibility: "hidden" }),
        });
      w.el.dataset.hid = 1;
    });
    if (toHome) {
      cur = null;
      gsap.to(home, { opacity: 1, scale: 1, duration: T(0.35) });
    }
    mark();
  }
  function resume(w) {
    root.classList.remove("sw");
    SW.hidden = true;
    cards.forEach((o) => {
      if (o !== w) gsap.to(o.el, { opacity: 0, duration: T(0.15), overwrite: true, onComplete: () => hideEl(o) });
    });
    cur = w.k;
    w.z = w.el.style.zIndex = ++z;
    w.el.inert = false;
    delete w.el.dataset.hid;
    gsap.to(w.el, {
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      borderRadius: 0,
      duration: T(0.4),
      ease: "expo.out",
      overwrite: true,
    });
    gsap.set(home, { opacity: 0 });
    mark();
  }
  let sd = null;
  SW.onpointerdown = (e) => {
    if (e.target.closest("button")) return;
    SW.setPointerCapture(e.pointerId);
    const i = Math.round(off + (e.clientX - innerWidth / 2) / step());
    sd = { x: e.clientX, y: e.clientY, off, i, ax: null, t: performance.now() };
  };
  SW.onpointermove = (e) => {
    if (!sd) return;
    const dx = e.clientX - sd.x,
      dy = e.clientY - sd.y;
    if (!sd.ax && Math.hypot(dx, dy) > 8) sd.ax = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (sd.ax === "x") {
      off = gsap.utils.clamp(-0.4, cards.length - 0.6, sd.off - dx / step());
      lay(0);
    }
    if (sd.ax === "y" && cards[sd.i])
      gsap.set(cards[sd.i].el, {
        y: innerHeight * (1 - CS()) * 0.42 + Math.min(20, dy),
        opacity: 1 + Math.min(0, dy) / 500,
      });
  };
  SW.onpointerup = SW.onpointercancel = (e) => {
    if (!sd) return;
    const s = sd,
      dx = e.clientX - s.x,
      dy = e.clientY - s.y;
    sd = null;
    const c = cards[s.i];
    if (!s.ax) return c ? resume(c) : leaveSwitch(1);
    if (s.ax === "x") {
      const v = -dx / (performance.now() - s.t);
      off = gsap.utils.clamp(0, cards.length - 1, Math.round(off + (Math.abs(v) > 0.5 ? Math.sign(v) * 0.45 : 0)));
      return lay();
    }
    if (dy < -90 && c) {
      closeApp(c, 1);
      cards.splice(s.i, 1);
      if (!cards.length) return leaveSwitch(1);
      off = Math.min(off, cards.length - 1);
      lay();
    } else lay();
  };
  $("#closeall").onclick = () => {
    cards.slice().forEach((w, i) => later(() => closeApp(w, 1), T(1) * i * 70));
    cards = [];
    cur = null;
    later(() => leaveSwitch(1), T(1) * 380);
  };

  /* ---------- control centre ---------- */
  const shade = $("#shade"),
    veil = $("#veil");
  let shadeOn = 0;
  let notes = [
    { k: "blog", a: D.blogs[0].url, t: D.blogs[0].title, s: "Latest post" },
    { k: "projects", a: 7, t: "AI Chat & Audio Assistant App", s: "Available on Google Play" },
    { k: "messages", t: "Got a question?", s: "Satish's auto-reply is ready" },
  ];
  function fillShade() {
    shade.innerHTML = `<div class="tg"><button data-set="theme">${svg(I.moon)}Dark mode</button><button data-set="sound">${svg(I.sound)}Sounds</button><button data-next>${svg(I.wall)}Next wallpaper</button><button data-set="warm">${svg(I.warm)}Night light</button><button data-drop>${svg(I.drop)}${pile ? "Put back" : "Gravity"}</button>${phone ? `<button data-tilt aria-pressed="${!!Phys.tilt.on}">${svg(I.tilt)}Tilt to move</button>` : `<button data-app="skills">${svg(I.skills)}Throw skills</button>`}</div><label class="sl">Brightness<input type="range" min="0" max="70" value="${70 - S.dim * 100}"></label><div class="ns"></div>`;
    $("input", shade).oninput = (e) => {
      S.dim = (70 - e.target.value) / 100;
      $("#dim").style.opacity = S.dim;
    };
    const ns = $(".ns", shade);
    if (!notes.length) ns.innerHTML = "<p>No new notifications.</p>";
    notes.forEach((n) => {
      const b = make(
        `<button class="nt" data-app="${n.k}" ${n.a ? `data-arg="${n.a}"` : ""}>${glyph(n.k)}<span>${esc(n.t)}<small>${esc(n.s)}</small></span></button>`,
      );
      let q = null,
        moved = 0;
      b.onpointerdown = (e) => {
        q = e.clientX;
        moved = 0;
      };
      b.onpointermove = (e) => {
        if (q === null) return;
        const dx = e.clientX - q;
        if (Math.abs(dx) > 8 && !moved) {
          moved = 1;
          b.setPointerCapture(e.pointerId);
        }
        if (moved) gsap.set(b, { x: dx, opacity: 1 - Math.abs(dx) / 320 });
      };
      b.onpointerup = b.onpointercancel = (e) => {
        if (q === null) return;
        const dx = e.clientX - q;
        q = null;
        if (Math.abs(dx) > 90) {
          notes = notes.filter((o) => o !== n);
          gsap.to(b, {
            x: Math.sign(dx) * 420,
            opacity: 0,
            duration: T(0.2),
            onComplete: () => {
              b.remove();
              if (!notes.length) ns.innerHTML = "<p>No new notifications.</p>";
            },
          });
        } else gsap.to(b, { x: 0, opacity: 1, duration: T(0.3), ease: "back.out(2)" });
      };
      b.addEventListener("click", (e) => {
        if (moved) {
          e.stopPropagation();
          e.preventDefault();
          moved = 0;
        } else notes = notes.filter((o) => o !== n);
      });
      ns.append(b);
    });
    paint();
  }
  function openShade() {
    gsap.set("#note", { autoAlpha: 0 });
    if (!shadeOn) fillShade();
    shadeOn = 1;
    closeSearch();
    veil.hidden = false;
    shade.inert = false;
    root.classList.add("shade");
    $("#ctl").setAttribute("aria-expanded", true);
    gsap.killTweensOf([shade, veil]);
    gsap.set(shade, { visibility: "visible" });
    if (phone) gsap.to(shade, { yPercent: 0, y: 0, duration: T(0.5), ease: "expo.out" });
    else
      gsap.fromTo(
        shade,
        { y: -16, scale: 0.92, opacity: 0, transformOrigin: "100% 0" },
        { y: 0, scale: 1, opacity: 1, duration: T(0.35), ease: "back.out(1.6)" },
      );
    gsap.to(veil, { opacity: phone ? 1 : 0, duration: T(0.25) });
    if (!reduce)
      gsap.from($$(".tg button,.nt", shade), {
        y: -14,
        opacity: 0,
        stagger: 0.035,
        duration: 0.3,
        clearProps: "transform,opacity",
      });
  }
  function closeShade() {
    if (!shadeOn) return;
    shadeOn = 0;
    shade.inert = true;
    root.classList.remove("shade");
    $("#ctl").setAttribute("aria-expanded", false);
    gsap.killTweensOf([shade, veil]);
    gsap.to(shade, {
      ...(phone ? { yPercent: -104, y: 0 } : { opacity: 0, scale: 0.95 }),
      duration: T(0.28),
      ease: "power2.in",
      onComplete: () => gsap.set(shade, { visibility: "hidden", opacity: 1, scale: 1 }),
    });
    gsap.to(veil, {
      opacity: 0,
      duration: T(0.25),
      onComplete: () => {
        if (!shadeOn && !searchOn) veil.hidden = true;
      },
    });
  }
  const topb = $("#top");
  let pd = null,
    topSw = 0;
  topb.onpointerdown = (e) => {
    if (phone && !shadeOn) pd = { y: e.clientY, m: 0, id: e.pointerId };
  };
  on(window, "pointermove", (e) => {
    if (!pd || e.pointerId !== pd.id) return;
    const dy = e.clientY - pd.y;
    if (dy > 8 && !pd.m) {
      pd.m = 1;
      fillShade();
      shadeOn = 1;
      veil.hidden = false;
      root.classList.add("shade");
      gsap.set(shade, { visibility: "visible", yPercent: 0 });
    }
    if (pd.m) {
      const h = shade.offsetHeight;
      pd.dy = dy;
      gsap.set(shade, { y: Math.min(0, dy + 40 - h) });
      gsap.set(veil, { opacity: Math.min(1, Math.max(0, dy) / h) });
    }
  });
  const topEnd = () => {
    if (!pd) return;
    const q = pd;
    pd = null;
    if (!q.m) return;
    topSw = 1;
    later(() => (topSw = 0), 60);
    if (q.dy > 80) openShade();
    else closeShade();
  };
  on(window, "pointerup", topEnd);
  on(window, "pointercancel", topEnd);
  let sh = null;
  shade.addEventListener("pointerdown", (e) => {
    if (phone && !e.target.closest("input,.nt") && shade.scrollTop < 2) sh = e.clientY;
  });
  shade.addEventListener("pointerup", (e) => {
    if (sh !== null && sh - e.clientY > 50) closeShade();
    sh = null;
  });
  $("#ctl").onclick = () => {
    if (topSw) return;
    if (shadeOn) closeShade();
    else openShade();
  };
  veil.onclick = () => {
    closeShade();
    closeSearch();
  };

  /* ---------- search ---------- */
  const sbox = $("#search");
  let searchOn = 0;
  function openSearch() {
    if (searchOn) return;
    closeShade();
    searchOn = 1;
    sbox.hidden = false;
    veil.hidden = false;
    gsap.killTweensOf([veil, sbox]);
    gsap.to(veil, { opacity: 1, duration: T(0.2) });
    sbox.innerHTML =
      '<input type="text" placeholder="Search apps, projects and posts" aria-label="Search apps, projects and posts" autocomplete="off" enterkeyhint="go"><ul></ul>';
    const inp = $("input", sbox),
      ul = $("ul", sbox);
    let sel = 0;
    const all: { k: string; t: string; x?: string; f: () => void }[] = [
      ...Object.keys(apps).map((k) => ({ k, t: apps[k].n, f: () => openApp(k) })),
      { k: "arcade", t: "Satish Rides", x: "bike game 3d play", f: () => openApp("arcade", null, "satish-rides") },
      { k: "arcade", t: "Satish World", x: "game play platform", f: () => openApp("arcade", null, "satish-world") },
      ...D.projects.map((p) => ({
        k: "projects",
        t: p.title,
        x: p.technologies.join(" "),
        f: () => openApp("projects", null, p.id),
      })),
      ...D.blogs.map((b) => ({ k: "blog", t: b.title, x: b.tags.join(" "), f: () => openApp("blog", null, b.url) })),
    ];
    let hits = [];
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      hits = all.filter((h) => !q || (h.t + " " + (h.x || "")).toLowerCase().includes(q)).slice(0, q ? 12 : 8);
      sel = 0;
      ul.innerHTML = "";
      hits.forEach((h, i) => {
        const l = make(`<li><button tabindex="-1" class="${i ? "" : "on"}">${glyph(h.k)}${esc(h.t)}</button></li>`);
        l.querySelector("button")!.onclick = () => {
          closeSearch();
          h.f();
        };
        ul.append(l);
      });
      if (!hits.length) ul.innerHTML = '<li style="padding:10px 14px">Nothing found. Try "React" or "game".</li>';
      else if (!reduce) gsap.from(ul.children, { y: 10, opacity: 0, stagger: 0.02, duration: 0.2 });
    };
    inp.oninput = draw;
    inp.onkeydown = (e) => {
      if (e.key === "Enter" && hits[sel]) {
        closeSearch();
        hits[sel].f();
      }
      if (/Arrow(Up|Down)/.test(e.key) && hits.length) {
        e.preventDefault();
        sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
        $$("button", ul).forEach((b, i) => {
          b.classList.toggle("on", i === sel);
          if (i === sel) b.scrollIntoView({ block: "nearest" });
        });
      }
    };
    draw();
    if (!reduce)
      gsap.fromTo(
        sbox,
        { y: -30, scale: 0.94, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.5)" },
      );
    inp.focus();
  }
  function closeSearch() {
    if (!searchOn) return;
    searchOn = 0;
    sbox.hidden = true;
    gsap.to(veil, {
      opacity: 0,
      duration: T(0.2),
      onComplete: () => {
        if (!shadeOn && !searchOn) veil.hidden = true;
      },
    });
  }
  $("#find").onclick = () => {
    if (topSw) return;
    if (searchOn) closeSearch();
    else openSearch();
  };

  /* ---------- menus and keys ---------- */
  const ctx = $("#ctx");
  function menu(x, y, items) {
    ctx.innerHTML = "";
    items.forEach(([t, f]) => {
      const b = make(`<button role="menuitem">${t}</button>`);
      b.onclick = () => {
        ctx.hidden = true;
        f();
      };
      ctx.append(b);
    });
    ctx.hidden = false;
    const w = ctx.offsetWidth,
      h = ctx.offsetHeight;
    gsap.set(ctx, { left: Math.min(x, innerWidth - w - 8), top: Math.min(y, innerHeight - h - 8) });
    if (!reduce) {
      gsap.fromTo(ctx, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.2, ease: "back.out(1.8)" });
    }
    ctx.firstChild.focus({ preventScroll: true });
  }
  const sys = () => [
    ["Search", openSearch],
    ["Next wallpaper", nextWall],
    [S.theme === "dark" ? "Light mode" : "Dark mode", () => setTheme(S.theme === "dark" ? "light" : "dark")],
    [pile ? "Put everything back" : "Drop everything", drop],
    ["Tidy windows", tidy],
    ["Show desktop", () => goHome()],
    ["New doodle", () => openApp("doodle")],
    ["Quick view", dialog.quickView],
    ["Lock screen", lock],
  ];
  on(window, "contextmenu", (e) => {
    if (phone || e.target.closest(".app,.p-dlg,input,#lock")) return;
    e.preventDefault();
    menu(e.clientX, e.clientY, sys());
  });
  $("#brand").onclick = (e) => {
    e.stopPropagation();
    if (ctx.hidden) menu(8, 48, sys());
    else ctx.hidden = true;
  };
  on(window, "pointerdown", (e) => {
    if (!e.target.closest("#ctx,#brand")) ctx.hidden = true;
  });
  on(window, "keydown", (e) => {
    if (root.classList.contains("locked")) {
      if (
        !e.target.closest("button") &&
        !dialog.isOpen() &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !/^(Tab|Shift|F\d+)$/.test(e.key)
      )
        unlock();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
    }
    if (e.key === "Escape" && !dialog.isOpen()) {
      const sheet = !ctx.hidden || searchOn || shadeOn || root.classList.contains("sw");
      if (sheet || phone) closeTop();
      else if (cur) run[cur].el.back?.();
    }
  });
  on(root, "click", (e) => {
    const link = e.target.closest("a[data-post]");
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      if (dialog.isOpen()) dialog.close();
      if (root.classList.contains("locked")) {
        welcomed = true;
        unlock();
      }
      return openApp("blog", null, link.dataset.post);
    }
    const a = e.target.closest("[data-app]");
    if (a) {
      const g = $(".gl", a);
      openApp(
        a.dataset.app,
        a.closest(".app") ? null : a.matches(".wg") ? a : a.closest("#shade") ? null : g,
        a.dataset.arg,
      );
    }
    const cp = e.target.closest("[data-copy]");
    if (cp)
      (navigator.clipboard?.writeText(cp.dataset.copy) ?? Promise.reject())
        .then(() => note("Email address copied."))
        .catch(() => note(cp.dataset.copy, 6000));
    if (e.target.closest("[data-do=lock]")) lock();
  });

  /* ---------- tiny Satish ---------- */
  const pet = $("#pet"),
    poses: Pose[] = ["stand", "run1", "run2", "jump"],
    tips = [
      "Pick me up and throw me!",
      "Drag the sun. Watch the shadows.",
      "Throw me on top of a window!",
      "Try Gravity in the control centre.",
      "Psst. Try the Skills app and throw the balls.",
      "Ask me anything in Messages.",
      "Take the bike out. It is in the Arcade.",
      "Draw your own wallpaper in Doodle.",
      'Type "party" in the Terminal.',
    ];
  pet.innerHTML =
    poses.map((p) => `<div class="s" data-s="${p}">${drawSatish(p)}</div>`).join("") + '<div class="say"></div>';
  const K = {
    x: -60,
    y: 0,
    vx: 0,
    vy: 0,
    dir: 1,
    mode: "walk",
    t: 140,
    st: 0,
    pose: "",
    drag: null as any,
    /** The window being stood on, if any, and where that window was last frame. */
    on: null as string | null,
    wx: 0,
    /** Whether this walk ends by stepping off the window. */
    edge: false,
    tip: 0,
    rot: 0,
  };
  const PW = 44,
    PH = 66;
  const pose = (p) => {
    if (K.pose === p) return;
    K.pose = p;
    $$(".s", pet).forEach((s) => (s.style.visibility = s.dataset.s === p ? "inherit" : "hidden"));
  };
  let sayT;
  function say(t, ms = 3200) {
    const s = $(".say", pet);
    s.textContent = t;
    const half = s.offsetWidth / 2,
      c = K.x + PW / 2;
    s.style.setProperty(
      "--sh",
      (c < half + 8 ? half + 8 - c : c > innerWidth - half - 8 ? innerWidth - half - 8 - c : 0) + "px",
    );
    pet.classList.add("talk");
    clearTimeout(sayT);
    sayT = later(() => pet.classList.remove("talk"), ms);
    K.mode = "idle";
    K.t = ms / 16;
  }
  let floor = { l: 0, r: 300, y: 600 };
  const measure = () => {
    if (pile) {
      floor = { l: 4, r: innerWidth - PW - 4, y: innerHeight - PH - 2 };
      return;
    }
    const r = dock.getBoundingClientRect();
    floor = { l: r.left + 8, r: r.right - 8 - PW, y: r.top - PH + 5 };
  };
  pet.onpointerdown = (e) => {
    pet.setPointerCapture(e.pointerId);
    K.drag = { dx: e.clientX - K.x, dy: e.clientY - K.y, tx: K.x, ty: K.y, m: 0, sx: e.clientX, sy: e.clientY };
  };
  pet.onpointermove = (e) => {
    const q = K.drag;
    if (!q) return;
    if (Math.hypot(e.clientX - q.sx, e.clientY - q.sy) > 6) q.m = 1;
    q.tx = e.clientX - q.dx;
    q.ty = e.clientY - q.dy;
  };
  pet.onpointerup = pet.onpointercancel = () => {
    const q = K.drag;
    K.drag = null;
    if (!q) return;
    if (!q.m) {
      hop();
      return;
    }
    K.vx = gsap.utils.clamp(-26, 26, K.vx);
    K.vy = gsap.utils.clamp(-30, 26, K.vy);
    K.mode = "fall";
    beep(800, 0.2);
  };
  const hop = () => {
    say(tips[K.tip++ % tips.length]);
    beep(700);
    if (!reduce) {
      K.vy = -7;
      K.mode = "fall";
    }
  };
  pet.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      hop();
    }
  };
  onTick((_, dt) => {
    if (!S.pet || root.classList.contains("locked") || (phone && (cur || root.classList.contains("sw")))) return;
    const k = Math.min(dt, 34) / 16.7;
    const ow = K.on && run[K.on];
    let gx = floor;
    if (K.on) {
      if (!ow || ow.hid || ow.pb || ow.el.classList.contains("max")) {
        K.on = null;
        if (K.mode !== "fall") {
          K.mode = "fall";
          K.vx = K.vy = 0;
        }
      } else {
        const x = prop(ow.el, "x"),
          y = prop(ow.el, "y");
        if (K.mode !== "fall") K.x += x - K.wx;
        K.wx = x;
        gx = { l: x + 4, r: x + ow.el.offsetWidth - PW - 4, y: y - PH + 4 };
      }
    }
    if (reduce) {
      K.x = gx.r;
      K.y = gx.y;
      pose("stand");
    } else if (K.drag) {
      K.vx = (K.drag.tx - K.x) * 0.4;
      K.vy = (K.drag.ty - K.y) * 0.4;
      K.x += K.vx * k;
      K.y += K.vy * k;
      K.rot += (gsap.utils.clamp(-50, 50, K.vx * 3) - K.rot) * 0.2;
      pose("jump");
    } else if (K.mode === "fall") {
      K.vy += 0.8 * k;
      K.x += K.vx * k;
      K.y += K.vy * k;
      K.rot += K.vx * 1.4 * k;
      if (K.x < 0) {
        K.x = 0;
        K.vx = Math.abs(K.vx) * 0.7;
      }
      if (K.x > innerWidth - PW) {
        K.x = innerWidth - PW;
        K.vx = -Math.abs(K.vx) * 0.7;
      }
      if (!phone && !pile && K.vy > 0 && !K.on)
        for (const n in run) {
          const w = run[n];
          if (w.hid || w.ph?.held) continue;
          const x = prop(w.el, "x"),
            y = prop(w.el, "y"),
            f = K.y + PH - 4;
          if (y > 90 && f >= y && f - K.vy * k <= y + 3 && K.x + PW / 2 > x && K.x + PW / 2 < x + w.el.offsetWidth) {
            K.on = n;
            K.wx = x;
            K.y = y - PH + 4;
            gx = { l: x + 4, r: x + w.el.offsetWidth - PW - 4, y: K.y };
            break;
          }
        }
      const on = K.x > gx.l - 24 && K.x < gx.r + 24,
        fy = on ? gx.y : innerHeight - PH - 4;
      if (K.y > fy && K.vy > 0) {
        K.y = fy;
        if (K.vy > 7) {
          K.vy *= -0.42;
          K.vx *= 0.7;
        } else {
          K.vy = K.vx = 0;
          K.rot = 0;
          if (!on) {
            K.dir = K.x < gx.l ? 1 : -1;
            K.vy = -Math.sqrt(1.6 * (fy - gx.y + 40));
            K.vx = (gsap.utils.clamp(gx.l + 10, gx.r - 10, K.x) - K.x) / ((Math.abs(K.vy) / 0.8) * 1.6);
          } else {
            K.mode = "idle";
            K.t = Math.max(K.t, 50);
          }
        }
      }
      pose("jump");
    } else {
      K.y = gx.y;
      K.t -= k;
      if (K.mode === "walk") {
        K.x += K.dir * 1.15 * k;
        K.st += k * 0.11;
        pose(K.st % 2 < 1 ? "run1" : "run2");
        if (K.on && (K.x > gx.r + 6 || K.x < gx.l - 6)) {
          K.on = null;
          K.mode = "fall";
          K.vx = K.dir * 2.2;
          K.vy = -3;
        } else if (K.on && K.edge) {
          /* walks off */
        } else if (K.x > gx.r) {
          K.x = gx.r;
          K.dir = -1;
        }
        if (!(K.on && K.edge) && K.mode === "walk") {
          if (K.x < gx.l && K.dir < 0) {
            K.x = gx.l;
            K.dir = 1;
          }
          if (K.x < gx.l - 60) K.x = gx.l;
        }
        if (K.t < 0) {
          K.mode = "idle";
          K.t = 90 + Math.random() * 160;
        }
      } else {
        pose("stand");
        if (K.t < 0) {
          K.mode = "walk";
          K.t = 120 + Math.random() * 260;
          if (Math.random() < 0.5) K.dir *= -1;
          K.edge = Math.random() < 0.35;
        }
      }
    }
    pet.style.transform = `translate(${K.x.toFixed(1)}px,${K.y.toFixed(1)}px)`;
    {
      const up = Math.max(0, gx.y - K.y);
      pet.style.setProperty("--fy", Math.min(up, 400).toFixed(0) + "px");
      pet.style.setProperty("--fs", Math.max(0.25, 1 - up / 320).toFixed(2));
    }
    $$(".s", pet).forEach((s) => (s.style.transform = `rotate(${K.rot.toFixed(1)}deg) scaleX(${K.dir})`));
  });

  /* ---------- lock screen ---------- */
  const L = $("#lock");
  function lock() {
    closeShade();
    closeSearch();
    root.classList.add("locked");
    L.hidden = false;
    const id = (i) => ["#bcd5f8", "#d0861f", "#f1f6fb", "#ffc0b3"][i];
    L.innerHTML = `<div class="t"></div><div class="d"></div><div class="f"><svg viewBox="0 0 400 400" aria-hidden="true"><path class="ln" transform="translate(0 0)" d="M134 420V230a66 66 0 01132 0v190Z" fill="${id(3)}"/><g fill="none" stroke-width="44">${[175, 131, 87].map((r, i) => `<path class="la" d="M${200 - r} 420V230a${r} ${r} 0 01${r * 2} 0v190" stroke="${id(i)}"/>`).join("")}</g><svg class="lp" x="113" y="140" width="174" height="260" viewBox="0 0 100 149">${drawSatish("stand", true)}</svg></svg></div><div class="b"><button class="p-btn" id="unl">${phone ? "Swipe up or tap to open" : "Click anywhere to enter"}</button><button class="p-btn q">In a hurry? Quick view</button></div>`;
    tick();
    $(".q", L).onclick = (e) => {
      e.stopPropagation();
      dialog.quickView();
    };
    if (reduce) {
      gsap.set(L, { yPercent: 0, y: 0 });
      return;
    }
    gsap.set(L, { yPercent: 0, y: 0, opacity: 1 });
    gsap.from(".la", {
      strokeDasharray: 1200,
      strokeDashoffset: 1200,
      duration: 1.1,
      stagger: 0.12,
      ease: "power3.out",
      clearProps: "strokeDasharray,strokeDashoffset",
    });
    gsap.from(".ln", { attr: { transform: "translate(0 300)" }, duration: 0.9, delay: 0.25, ease: "power3.out" });
    gsap.from(".lp", { attr: { y: 420 }, duration: 0.9, delay: 0.35, ease: "back.out(1.3)" });
    gsap.from("#lock .t,#lock .d,#lock .b", { y: 30, opacity: 0, duration: 0.6, stagger: 0.08, ease: "power3.out" });
    gsap.to("#unl", { y: -7, duration: 0.7, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 1.4 });
  }
  function unlock() {
    if (!root.classList.contains("locked") || unlocking) return;
    unlocking = true;
    beep(880, 0.2);
    measure();
    gsap.to(L, {
      yPercent: -100,
      y: 0,
      duration: T(0.6),
      ease: "expo.inOut",
      onComplete() {
        L.hidden = true;
        unlocking = false;
        root.classList.remove("locked");
        gsap.killTweensOf("#unl");
      },
    });
    arise(0, "back.out(1.15)", 1.15, 0.15);
    if (!reduce) {
      if (!stage) gsap.from("#wall .ar", { y: 260, duration: 1, stagger: 0.07, delay: 0.2, ease: "back.out(1.2)" });
      gsap.from("#home .intro > *", { y: 34, opacity: 0, duration: 0.8, stagger: 0.09, delay: 0.28, ease: "power3.out", clearProps: "transform,opacity" });
      gsap.from("#home .wg,#home .ic,#dock .ic", {
        scale: 0.4,
        opacity: 0,
        duration: 0.55,
        stagger: 0.025,
        delay: 0.3,
        ease: "back.out(1.7)",
        clearProps: "transform,opacity",
        onComplete: relight,
      });
    }
    if (!welcomed) {
      welcomed = true;
      later(() => say(tips[0], 4200), T(1) * (phone ? 1700 : 2400));
    }
  }
  let ld = null;
  L.onpointerdown = (e) => {
    if (!e.target.closest(".q")) ld = { y: e.clientY, m: 0 };
  };
  L.onpointermove = (e) => {
    if (!ld) return;
    const dy = Math.min(0, e.clientY - ld.y);
    if (dy < -6) ld.m = 1;
    if (ld.m) gsap.set(L, { y: dy });
  };
  L.onpointerup = (e) => {
    if (!ld) return;
    const dy = e.clientY - ld.y,
      m = ld.m;
    ld = null;
    if (!m || dy < -80) unlock();
    else gsap.to(L, { y: 0, duration: T(0.4), ease: "back.out(1.6)" });
  };
  L.onpointercancel = () => {
    ld = null;
    gsap.to(L, { y: 0, duration: T(0.3) });
  };
  L.onclick = (e) => {
    if (e.target.closest("#unl")) unlock();
  };

  /* ---------- parallax, resize, start ---------- */
  $$("#wall .ar").forEach((a, i) => {
    const p = $("path", a),
      R0 = [480, 360, 240, 120][i],
      ro = R0 + 57,
      ns = "http://www.w3.org/2000/svg",
      g = document.createElementNS(ns, "g");
    g.setAttribute("class", "sd");
    g.innerHTML = Array.from({ length: 12 }, (_, i) => [112 + i * 6, 0.036 - i * 0.0016])
      .map(([w, o]) => `<path d="${p.getAttribute("d")}" style="stroke-width:${w};stroke-opacity:${o}"/>`)
      .join("");
    a.prepend(g);
    const r = document.createElementNS(ns, "path");
    r.setAttribute("class", "rim");
    r.setAttribute("d", `M${600 - ro} 1000V620a${ro} ${ro} 0 01${ro * 2} 0v380`);
    r.style.strokeWidth = "5";
    a.append(r);
  });
  const gaze = { x: 0, y: 0 };
  if (!reduce) {
    const q = $$("#wall .ar").map((a): [gsap.QuickToFunc, number] => [
      gsap.quickTo(a, "x", { duration: 0.9, ease: "power3" }),
      +a.dataset.d,
    ]);
    on(window, "pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      if (stage) {
        gsap.to(gaze, { x: (e.clientX / innerWidth - 0.5) * 150, y: (e.clientY / innerHeight - 0.5) * 80, duration: 1.1, ease: "power3.out", overwrite: true, onUpdate: () => stage?.look(gaze.x, gaze.y) });
      } else q.forEach(([f, d]) => f((0.5 - e.clientX / innerWidth) * d * 2));
      shine(e);
    });
  }
  on(window, "resize", () => {
    restore(1);
    const p = phoneMQ.matches;
    if (p !== phone || root.hasAttribute("data-narrow") !== (!p && innerWidth < 1100) || !sunMoved) later(dawn);
    else putSun(Lt.x, Lt.y);
    if (p === phone) stage?.resize();
    if (p !== phone) {
      Object.values(run).forEach((w) => {
        w.el.dispose?.();
        w.el.remove();
      });
      for (const k in run) delete run[k];
      cur = null;
      SW.hidden = true;
      shadeOn = 0;
      veil.hidden = true;
      shade.inert = true;
      gsap.set(shade, { clearProps: "all" });
      gsap.set(home, { clearProps: "all" });
      phone = p;
      stage?.resize();
      shell();
    } else if (!phone) {
      const a = area();
      Object.values(run).forEach((w) => {
        if (w.el.classList.contains("max")) {
          w.el.style.width = a.w + "px";
          w.el.style.height = a.h + "px";
        } else if (!w.hid)
          gsap.set(w.el, {
            x: Math.min(prop(w.el, "x"), innerWidth - 120),
            y: Math.min(prop(w.el, "y"), innerHeight - 140),
          });
      });
    } else if (root.classList.contains("sw")) lay(0);
    measure();
    if (K.mode !== "fall") K.x = gsap.utils.clamp(floor.l, floor.r, K.x);
  });
  if (matchMedia("(prefers-color-scheme: dark)").matches) {
    S.theme = "dark";
    S.wall = "dusk";
  }
  history.replaceState({ d: 0 }, "");
  document.documentElement.classList.add("sos-page");
  if (!start.app || phone) history.replaceState(history.state, "", BASE + "/");
  dawn();
  shell();
  paint();
  measure();
  later(raise, 60);
  K.x = floor.l;
  K.y = floor.y;
  document.fonts.ready.then(() => !stop.signal.aborted && measure());
  if (start.app) {
    /* a shared link: skip the lock screen and go straight there */ welcomed = true;
    L.hidden = true;
    openApp(start.app, null, start.post);
    const win = run[start.app];
    // Give a shared article the full width, once the opening animation has finished.
    if (!phone && win.el.post) later(() => run[win.k] === win && !win.hid && !win.ph && snapTo(win, area(), 1), T(620));
  } else {
    lock();
    if (start.missing) note("That page does not exist, so here is the home screen.", 5200);
  }

  return {
    drop,
    restore,
    light: Lt,
    putSun,
    run,
    openApp,
    settle,
    layers,
    goHome,
    enterSwitch,
    pet: K,
    settings: S,
    get pile() {
      return pile;
    },
    get current() {
      return cur;
    },
    get cards() {
      return cards;
    },
    destroy() {
      stop.abort();
      Object.values(run).forEach((w) => w.el.dispose?.());
      stage?.destroy();
      timers.forEach((id) => clearTimeout(id));
      ticks.forEach((fn) => gsap.ticker.remove(fn));
      gsap.killTweensOf($$("*"));
      void ac?.close();
      document.documentElement.classList.remove("sos-page");
      root.innerHTML = "";
    },
  };
}
export type SatishOSHandle = ReturnType<typeof createOS>;
