/* eslint-disable @typescript-eslint/no-explicit-any */
/** Light, rigid bodies and the badge strap for SatishOS. */
import gsap from "gsap";
import Matter from "matter-js";

const { Engine, Body, Composite, Constraint, Events } = Matter;
export const { Bodies } = Matter;
export { Body };
const clamp = gsap.utils.clamp;
/** Which way is down. Changes when a phone is tilted. */
export const tilt = { x: 0, y: 1, on: 0, got: 0 };

/* ---- light: every lit element gets a shadow pointing away from it ---- */
export const light = { x: 0, y: 0 };
export function cast(el: any, cx, cy, ang = 0, q = 20) {
  const dx = cx - light.x,
    dy = cy - light.y,
    d = Math.hypot(dx, dy) || 1,
    f = clamp(0.35, 1.25, d / 620),
    c = Math.cos(-ang),
    s = Math.sin(-ang),
    ux = dx / d,
    uy = dy / d,
    x = Math.round((ux * c - uy * s) * f * q) / q,
    y = Math.round((ux * s + uy * c) * f * q) / q,
    key = x + "," + y;
  if (el._cast === key) return;
  el._cast = key;
  const st = el.style;
  st.setProperty("--sx", x.toFixed(3));
  st.setProperty("--sy", y.toFixed(3));
  st.setProperty("--la", (Math.atan2(y, x) * 57.3 + 90).toFixed(0) + "deg");
}
export function castAll(els: any[]) {
  els
    .map((e) => [e, e.getBoundingClientRect()])
    .forEach(([e, r]) => r.width && cast(e, r.left + r.width / 2, r.top + r.height / 2));
}

/* ---- rigid bodies tied to elements ---- */
export function world(hit?: (speed: number, mass: number) => void) {
  const en = Engine.create({ positionIterations: 8, velocityIterations: 6 });
  en.gravity.scale = 0.0019;
  let walls: any[] = [],
    items: any[] = [],
    g: any = null,
    W = 0,
    H = 0,
    acc = 0;
  Events.on(en, "collisionStart", (e) => {
    let m = 0,
      q = null;
    for (const p of e.pairs) {
      const v = Math.hypot(p.bodyA.velocity.x - p.bodyB.velocity.x, p.bodyA.velocity.y - p.bodyB.velocity.y);
      if (v > m) {
        m = v;
        q = p;
      }
    }
    if (m > 3 && hit) hit(m, Math.min(q.bodyA.isStatic ? 1e9 : q.bodyA.mass, q.bodyB.isStatic ? 1e9 : q.bodyB.mass));
  });
  const w = {
    size(a, b) {
      W = a;
      H = b;
      Composite.remove(en.world, walls);
      const t = 600,
        o = { isStatic: true, friction: 0.7, restitution: 0.2 };
      walls = [
        Bodies.rectangle(a / 2, b + t / 2, a + 2 * t, t, o),
        Bodies.rectangle(-t / 2, b / 2 - 1000, t, b + 4000, o),
        Bodies.rectangle(a + t / 2, b / 2 - 1000, t, b + 4000, o),
        Bodies.rectangle(a / 2, -2600, a + 2 * t, t, o),
      ];
      Composite.add(en.world, walls);
      items.forEach((i) =>
        Body.setPosition(i.b, { x: clamp(20, a - 20, i.b.position.x), y: Math.min(b - 20, i.b.position.y) }),
      );
    },
    add(b: any, draw: (b: any) => void, data?: any) {
      const i = { b, draw, ...data };
      items.push(i);
      Composite.add(en.world, b);
      return i;
    },
    remove(i) {
      if (g?.i === i) w.drop();
      items = items.filter((o) => o !== i);
      Composite.remove(en.world, i.b);
    },
    grab(i, x, y) {
      w.drop();
      g = {
        i,
        c: Constraint.create({
          pointA: { x, y },
          bodyB: i.b,
          pointB: { x: x - i.b.position.x, y: y - i.b.position.y },
          length: 0,
          stiffness: 0.22,
          damping: 0.12,
        }),
      };
      Composite.add(en.world, g.c);
    },
    move(x, y) {
      if (g) g.c.pointA = { x, y };
    },
    drop() {
      if (g) Composite.remove(en.world, g.c);
      g = null;
    },
    kick(i, vx, vy, s = 0) {
      Body.setVelocity(i.b, { x: vx, y: vy });
      Body.setAngularVelocity(i.b, s);
    },
    step(dt) {
      acc = Math.min(acc + dt, 50);
      en.gravity.x = tilt.x;
      en.gravity.y = tilt.y;
      while (acc >= 8.33) {
        acc -= 8.33;
        Engine.update(en, 8.33);
      }
      for (const i of items) {
        const b = i.b,
          v = b.speed;
        if (v > 38) Body.setVelocity(b, { x: (b.velocity.x * 38) / v, y: (b.velocity.y * 38) / v });
        if (!(Math.abs(b.position.x) < 9999 && b.position.y < H + 300)) {
          Body.setPosition(b, { x: W / 2, y: 60 });
          Body.setVelocity(b, { x: 0, y: 0 });
        }
        i.draw(b);
      }
    },
    get items() {
      return items;
    },
  };
  return w;
}

/* ---- badge on a strap: verlet rope plus a stiff card ---- */
export function lanyard(host: any, { len = 120, front, back, reduce, onflip }) {
  host.innerHTML = `<svg aria-hidden="true"><path class="ss2"/><path class="ss1"/><path class="ss0"/></svg><div class="card3" role="button" tabindex="0" aria-label="ID badge. Press to flip, drag to swing."><i class="clip"></i><div class="in3"><div class="f3">${front}</div><div class="b3">${back}</div></div></div>`;
  const card = host.querySelector(".card3"),
    inn = host.querySelector(".in3"),
    [s2, s1, s0] = host.querySelectorAll("path"),
    N = 9,
    seg = len / (N - 1);
  let CH = card.offsetHeight || 210,
    ax = host.clientWidth / 2;
  const pt = (x, y) => ({ x, y, px: x, py: y }),
    pts = Array.from({ length: N }, (_, i) => pt(ax + (reduce ? 0 : i * 7), i * seg * (reduce ? 1 : 0.8))),
    Q = pt(pts[N - 1].x + (reduce ? 0 : 60), pts[N - 1].y + CH),
    all = [...pts, Q];
  let g: any = null,
    yaw = 0,
    yv = 0,
    flip = 0,
    acc = 0;
  const link = (a, b, L, wa, wb) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy) || 1,
      k = (d - L) / d / (wa + wb);
    a.x += dx * k * wa;
    a.y += dy * k * wa;
    b.x -= dx * k * wb;
    b.y -= dy * k * wb;
  };
  const sim = () => {
    for (const p of all) {
      const vx = clamp(-40, 40, (p.x - p.px) * 0.988),
        vy = clamp(-40, 40, (p.y - p.py) * 0.988);
      p.px = p.x;
      p.py = p.y;
      p.x += vx + tilt.x * 0.55;
      p.y += vy + tilt.y * 0.55;
    }
    const E = pts[N - 1];
    for (let n = 0; n < 16; n++) {
      pts[0].x = ax;
      pts[0].y = 0;
      for (let i = 0; i < N - 1; i++) link(pts[i], pts[i + 1], seg, i ? 1 : 0, i === N - 2 ? 0.25 : 1);
      link(E, Q, CH, 1, 1);
      if (g) {
        const t = g.t,
          cx = E.x + (Q.x - E.x) * t,
          cy = E.y + (Q.y - E.y) * t,
          dx = (g.x - cx) * 0.35,
          dy = (g.y - cy) * 0.35;
        E.x += dx * (1.2 - t);
        E.y += dy * (1.2 - t);
        Q.x += dx * (0.2 + t);
        Q.y += dy * (0.2 + t);
      }
    }
    yv += (flip * 180 - yaw) * 0.018 + (Q.x - Q.px) * 0.06;
    yv *= 0.93;
    yaw += yv;
  };
  const draw = () => {
    const E = pts[N - 1],
      a = -Math.atan2(Q.x - E.x, Q.y - E.y);
    card.style.transform = `translate(${(E.x - card.offsetWidth / 2).toFixed(1)}px,${E.y.toFixed(1)}px) rotate(${a.toFixed(4)}rad)`;
    inn.style.transform = `rotateY(${yaw.toFixed(1)}deg)`;
    inn.style.setProperty("--gl", (50 + a * 90 + Math.sin(yaw / 57.3) * 60).toFixed(0) + "%");
    let d = `M${ax} -60L${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < N - 1; i++)
      d += `Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${((pts[i].x + pts[i + 1].x) / 2).toFixed(1)} ${((pts[i].y + pts[i + 1].y) / 2).toFixed(1)}`;
    d += `L${E.x.toFixed(1)} ${(E.y + 4).toFixed(1)}`;
    s1.setAttribute("d", d);
    s0.setAttribute("d", d);
    s2.setAttribute("d", d);
    const r = host.getBoundingClientRect(),
      dx = r.left + E.x - light.x,
      dy = r.top + E.y - light.y,
      l = Math.hypot(dx, dy) || 1;
    s2.style.transform = `translate(${((dx / l) * 16).toFixed(1)}px,${((dy / l) * 16).toFixed(1)}px)`;
    cast(card, r.left + (E.x + Q.x) / 2, r.top + (E.y + Q.y) / 2, a);
  };
  const turn = () => {
    flip++;
    yv += 9;
    if (reduce) {
      yaw = flip * 180;
      draw();
    }
    onflip?.();
  };
  card.onkeydown = (e) => {
    if (e.target === card && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      turn();
    }
  };
  card.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a")) return;
    const r = host.getBoundingClientRect(),
      E = pts[N - 1],
      x = e.clientX - r.left,
      y = e.clientY - r.top,
      t = clamp(0, 1, ((x - E.x) * (Q.x - E.x) + (y - E.y) * (Q.y - E.y)) / (CH * CH));
    let m = 0;
    const o = { ox: E.x + (Q.x - E.x) * t - x, oy: E.y + (Q.y - E.y) * t - y };
    if (!reduce) g = { t, x: x + o.ox, y: y + o.oy };
    const mv = (v) => {
        if (Math.hypot(v.clientX - e.clientX, v.clientY - e.clientY) > 6) m = 1;
        const r = host.getBoundingClientRect();
        if (g) {
          g.x = v.clientX - r.left + o.ox;
          g.y = v.clientY - r.top + o.oy;
        }
      },
      up = (v) => {
        g = null;
        removeEventListener("pointermove", mv);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", up);
        if (!m && v.type === "pointerup") turn();
      };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  });
  draw();
  if (reduce) {
    requestAnimationFrame(() => {
      CH = card.offsetHeight;
      draw();
    });
    return;
  }
  const tick = (_, dt) => {
    if (!host.isConnected) return gsap.ticker.remove(tick);
    if (document.body.classList.contains("locked") || host.closest("[data-hid]") || !host.clientWidth) return;
    ax = host.clientWidth / 2;
    CH = card.offsetHeight;
    acc = Math.min(acc + dt, 50);
    while (acc >= 16.6) {
      acc -= 16.6;
      sim();
    }
    draw();
  };
  gsap.ticker.add(tick);
  host.probe = () => ({ x: Q.x, y: Q.y, yaw, flip });
}

/* ---- motion sensor ---- */
export async function sensor(say: (text: string) => void) {
  if (tilt.on) {
    tilt.on = 0;
    tilt.x = 0;
    tilt.y = 1;
    removeEventListener("deviceorientation", read);
    return false;
  }
  const Sensor = (window as any).DeviceOrientationEvent;
  try {
    if (Sensor?.requestPermission && (await Sensor.requestPermission()) !== "granted") {
      say("Motion access was not allowed.");
      return false;
    }
  } catch {
    say("Motion access was not allowed.");
    return false;
  }
  tilt.on = 1;
  tilt.got = 0;
  addEventListener("deviceorientation", read);
  setTimeout(() => {
    if (tilt.on && !tilt.got) {
      tilt.on = 0;
      removeEventListener("deviceorientation", read);
      dispatchEvent(new Event("tiltoff"));
      say("No motion sensor here. Phones only share it on https sites.");
    }
  }, 1500);
  return true;
}
function read(e) {
  if (e.gamma === null) return;
  tilt.got = 1;
  const a = (screen.orientation?.angle || 0) / 57.3,
    gx = Math.sin(e.gamma / 57.3) * Math.cos(e.beta / 57.3),
    gy = Math.sin(e.beta / 57.3);
  tilt.x = clamp(-1, 1, (gx * Math.cos(a) + gy * Math.sin(a)) * 1.3);
  tilt.y = clamp(-1, 1, (gy * Math.cos(a) - gx * Math.sin(a)) * 1.3);
}
