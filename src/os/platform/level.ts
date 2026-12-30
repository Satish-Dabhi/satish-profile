/** The level and its physics. Distances are in the original game's pixels: x runs right, y runs up from the ground. */
export const PX = 1 / 48;
export const GRAVITY = 0.62,
  JUMP = 13.2,
  SPEED = 5;

export interface Slab { x: number; w: number; zone: number }
export interface Plank { x: number; y: number; w: number; home: number; span: number; phase: number; dx: number; zone: number }
export interface Block { x: number; y: number; w: number; h: number; i: number; hit: boolean; pop: number }
export interface Coin { x: number; y: number; i: number; got: boolean; gone: number }
export interface Bug { x: number; y: number; from: number; to: number; v: number; dead: number; fly: boolean; base: number }
export interface Spring { x: number; push: number }
export interface Zone { name: string; x0: number; x1: number }

export const NAMES: [string, string][] = [
  ["Full Stack", "Full Stack Fields"],
  ["Frontend", "Frontend Hills"],
  ["Mobile", "Mobile Mesa"],
  ["CMS", "Liferay Keep"],
];

export function buildLevel(projects: { category: string }[], skills: number) {
  const slabs: Slab[] = [],
    planks: Plank[] = [],
    blocks: Block[] = [],
    coins: Coin[] = [],
    bugs: Bug[] = [],
    springs: Spring[] = [],
    zones: Zone[] = [];
  let x = 0,
    skill = 0;
  const coin = (cx: number, y: number) => {
    if (skill < skills) coins.push({ x: cx, y, i: skill++, got: false, gone: 0 });
  };
  const plank = (px: number, y: number, w: number, zone: number, span = 0) =>
    planks.push({ x: px, y, w, home: px, span, phase: planks.length * 1.7, dx: 0, zone });
  /* scenery beyond both ends, so the world has no visible edge */
  slabs.push({ x: -1100, w: 1100, zone: 0 });
  NAMES.forEach(([category, name], zi) => {
    const zone: Zone = { name, x0: x, x1: 0 },
      seg = (w: number) => {
        slabs.push({ x, w, zone: zi });
        x += w;
      };
    zones.push(zone);
    seg(zi ? 460 : 700);
    coin(x - 230, 70);
    /* a spring that throws you up to a skill you cannot reach by jumping */
    springs.push({ x: x - 90, push: 0 });
    coin(x - 90, 330);
    projects.forEach((p, i) => {
      if (p.category !== category) return;
      const b0 = x,
        odd = blocks.length % 2;
      seg(430);
      blocks.push({ x: b0 + 150, y: 150, w: 76, h: 60, i, hit: false, pop: 0 });
      const fly = zi > 1 && !odd;
      bugs.push({ x: b0 + 300, y: fly ? 58 : 0, base: fly ? 58 : 0, from: b0 + 40, to: b0 + 400, v: -0.9 - zi * 0.12, dead: 0, fly });
      if (!odd) {
        /* later gaps are wider, with a plank that carries you over */
        const gap = zi ? 250 : 130;
        if (zi) plank(x + gap / 2 - 50, 60, 100, zi, 70);
        else plank(x + 25, 95, 80, zi);
        coin(x + gap / 2, zi ? 170 : 150);
        x += gap;
      } else {
        plank(b0 + 290, 120, 120, zi);
        coin(b0 + 350, 180);
        if (zi > 1) plank(b0 + 330, 236, 90, zi, 40);
      }
    });
    seg(120);
    zone.x1 = x;
  });
  slabs.push({ x, w: 1000, zone: 3 });
  for (let i = 0; skill < skills; i++) coin(x + 120 + i * 60, 70 + (i % 2) * 50);
  const flag = x + 620;
  x += 1000;
  zones[3].x1 = x;
  slabs.push({ x, w: 1100, zone: 3 });
  return { slabs, planks, blocks, coins, bugs, springs, zones, flag, end: x };
}
export type Level = ReturnType<typeof buildLevel>;

export interface Events {
  coin(c: Coin): void;
  block(b: Block): void;
  stomp(b: Bug): void;
  hurt(b: Bug): void;
  spring(s: Spring): void;
  jump(second: boolean): void;
  land(speed: number): void;
  fall(x: number): void;
  finish(): void;
}

export function createPlayer() {
  return { x: 150, y: 0, px: 150, py: 0, vx: 0, vy: 0, w: 40, h: 84, on: true, dir: 1, safe: 150, inv: 0, coyote: 0, buffer: 0, jumps: 0, t: 0, done: false, flung: false, plank: null as Plank | null };
}
export type Player = ReturnType<typeof createPlayer>;

/** One sixtieth of a second. */
export function step(L: Level, me: Player, key: Record<string, number>, on: Events) {
  me.px = me.x;
  me.py = me.y;
  me.t++;
  for (const p of L.planks) {
    const nx = p.home + (p.span ? Math.sin(me.t * 0.022 + p.phase) * p.span : 0);
    p.dx = nx - p.x;
    p.x = nx;
  }
  const want = me.done ? 0 : (key.r || 0) - (key.l || 0);
  me.vx += (want * SPEED - me.vx) * (me.on ? 0.2 : 0.12);
  if (want) me.dir = want;
  me.x += me.vx + (me.on && me.plank ? me.plank.dx : 0);
  me.x = Math.max(20, Math.min(L.end - 30, me.x));
  for (const b of L.blocks)
    if (me.y + me.h > b.y && me.y < b.y + b.h && Math.abs(me.x - b.x - b.w / 2) < b.w / 2 + me.w / 2 - 6) {
      me.x = me.x < b.x + b.w / 2 ? b.x - me.w / 2 + 6 : b.x + b.w + me.w / 2 - 6;
      me.vx = 0;
    }

  me.coyote = me.on ? 7 : me.coyote - 1;
  if (me.on) me.jumps = 0;
  if (me.buffer-- > 0) {
    if (me.coyote > 0) {
      me.vy = JUMP;
      me.on = false;
      me.coyote = me.buffer = 0;
      me.jumps = 1;
      on.jump(false);
    } else if (me.jumps < 2) {
      me.vy = JUMP * 0.86;
      me.buffer = 0;
      me.jumps = 2;
      on.jump(true);
    }
  }
  /* letting go early makes a small hop; a spring always throws all the way */
  if (me.vy <= 0) me.flung = false;
  if (!key.j && me.vy > 5 && !me.flung) me.vy = 5;
  const from = me.y,
    was = me.on;
  me.vy = Math.max(-14, me.vy - GRAVITY);
  me.y += me.vy;
  me.on = false;
  me.plank = null;
  const left = me.x - 14,
    right = me.x + 14,
    over = (x: number) => L.slabs.some((s) => x > s.x && x < s.x + s.w);
  const stand = (y: number) => {
    me.y = y;
    me.on = true;
    if (!was && me.vy < -3) on.land(-me.vy);
    me.vy = 0;
  };
  if (me.vy <= 0) {
    if (from >= -2 && me.y <= 0 && (over(left) || over(right))) {
      stand(0);
      if (over(me.x - 50) && over(me.x + 50)) me.safe = me.x;
    }
    for (const p of L.planks)
      if (from >= p.y - 1 && me.y <= p.y && right > p.x && left < p.x + p.w) {
        stand(p.y);
        me.plank = p;
      }
    for (const b of L.blocks) if (from >= b.y + b.h - 1 && me.y <= b.y + b.h && right > b.x && left < b.x + b.w) stand(b.y + b.h);
    for (const s of L.springs)
      if (me.y < 14 && from >= -2 && Math.abs(me.x - s.x) < 34 && me.vy <= 0) {
        me.y = 14;
        me.vy = 20;
        me.flung = true;
        me.on = false;
        me.coyote = 0;
        me.jumps = 1;
        s.push = 1;
        on.spring(s);
      }
  } else
    for (const b of L.blocks)
      if (from + me.h <= b.y + 1 && me.y + me.h >= b.y && me.x + 18 > b.x && me.x - 18 < b.x + b.w) {
        me.y = b.y - me.h;
        me.vy = -1;
        b.pop = 1;
        if (!b.hit) {
          b.hit = true;
          on.block(b);
        }
      }
  /* the side of a slab is solid */
  if (me.y < -6 && !me.on)
    for (const s of L.slabs)
      if (right > s.x && left < s.x + s.w && !(over(me.x) && from >= -2)) {
        const next = me.x < s.x + s.w / 2;
        if (next ? !over(s.x - 2) : !over(s.x + s.w + 2)) me.x = next ? s.x - 15 : s.x + s.w + 15;
      }
  if (me.y < -230) {
    on.fall(me.x);
    me.x = me.px = me.safe;
    me.y = me.py = 170;
    me.vx = me.vy = 0;
    me.inv = 90;
  }
  if (me.inv > 0) me.inv--;

  for (const c of L.coins)
    if (!c.got && Math.abs(c.x - me.x) < 42 && c.y > me.y - 24 && c.y < me.y + me.h + 24) {
      c.got = true;
      on.coin(c);
    }
  for (const b of L.bugs) {
    if (b.dead) {
      b.dead++;
      continue;
    }
    b.x += b.v;
    if (b.x < b.from || b.x > b.to) b.v *= -1;
    if (b.fly) b.y = b.base + Math.sin(me.t * 0.05 + b.from) * 26;
    const dy = me.y - b.y;
    if (Math.abs(b.x - me.x) < 36 && dy < 34 && dy > -me.h + 6) {
      if (me.vy < -1 && from > b.y + 10) {
        b.dead = 1;
        me.vy = key.j ? 12 : 9;
        me.jumps = 1;
        on.stomp(b);
      } else if (!me.inv) {
        me.inv = 80;
        me.vy = 7;
        me.vx = me.x < b.x ? -9 : 9;
        on.hurt(b);
      }
    }
  }
  if (!me.done && me.x > L.flag - 10) {
    me.done = true;
    on.finish();
  }
}
