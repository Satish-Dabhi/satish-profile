/** Procedural surfaces for the 3D scenes: noise, wear, stains and lettering. No image files needed. */
import * as THREE from "three";

/** Repeatable random numbers, so every ride looks the same. */
export function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Tileable fractal noise, 0 to 1, as a size x size grid. `cells` is how many blobs fit across at the first octave. */
export function noise(size: number, cells: number, octaves: number, seed = 7) {
  const out = new Float32Array(size * size);
  let amp = 1,
    total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = cells << o,
      rnd = seeded(seed + o * 97),
      grid = Float32Array.from({ length: n * n }, rnd);
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * n,
        y0 = Math.floor(gy),
        fy = gy - y0,
        sy = fy * fy * (3 - 2 * fy),
        r0 = y0 * n,
        r1 = ((y0 + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * n,
          x0 = Math.floor(gx),
          fx = gx - x0,
          sx = fx * fx * (3 - 2 * fx),
          x1 = (x0 + 1) % n,
          a = grid[r0 + x0] + (grid[r0 + x1] - grid[r0 + x0]) * sx,
          b = grid[r1 + x0] + (grid[r1 + x1] - grid[r1 + x0]) * sx;
        out[y * size + x] += (a + (b - a) * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

export const canvas = (w: number, h: number) => {
  /* the home screen's wall is drawn in a worker, which has no document */
  const c = (typeof document === "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h })) as HTMLCanvasElement;
  return [c, c.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D] as const;
};

export function texture(c: HTMLCanvasElement, srgb = false, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Paints a grey canvas from a function of the pixel index. */
function grey(size: number, fn: (i: number) => number) {
  const [c, g] = canvas(size, size),
    im = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, fn(i) * 255));
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
    im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return [c, g] as const;
}

/** Fine scratches, mostly short, some long. */
function scratch(g: CanvasRenderingContext2D, size: number, count: number, color: string, seed: number) {
  const r = seeded(seed);
  g.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    const x = r() * size,
      y = r() * size,
      a = r() * 6.28,
      l = (r() ** 3 * 0.4 + 0.02) * size;
    g.globalAlpha = 0.15 + r() * 0.5;
    g.lineWidth = r() < 0.85 ? 0.7 : 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 5, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** Fingerprints, dust and scratches: drives how rough paint, metal and glass look from spot to spot. */
export function wear(size = 512) {
  const big = noise(size, 4, 5, 11),
    fine = noise(size, 48, 2, 23),
    [c, g] = grey(size, (i) => 0.5 + (big[i] - 0.5) * 1.3 + (fine[i] - 0.5) * 0.35);
  scratch(g, size, 260, "#fff", 5);
  return texture(c);
}

/** Hand-applied plaster: soft waves, pits and trowel marks, used as height. */
export function plaster(size = 512) {
  const a = noise(size, 5, 4, 31),
    b = noise(size, 64, 2, 41),
    [c, g] = grey(size, (i) => a[i] * 0.55 + b[i] * 0.4 + (b[i] < 0.24 ? -0.12 : 0));
  scratch(g, size, 70, "#777", 13);
  return texture(c);
}

/** Water stains and faded paint, multiplied over walls. */
export function stains(size = 512) {
  const a = noise(size, 3, 5, 51),
    b = noise(size, 24, 3, 61),
    [c, g] = grey(size, (i) => 0.78 + (a[i] - 0.5) * 0.55 + (b[i] - 0.5) * 0.22),
    r = seeded(9);
  for (let i = 0; i < 46; i++) {
    const x = r() * size,
      y = r() * size,
      l = 40 + r() * 170,
      k = g.createLinearGradient(0, y, 0, y + l);
    k.addColorStop(0, `rgba(60,48,40,${0.1 + r() * 0.18})`);
    k.addColorStop(1, "rgba(60,48,40,0)");
    g.fillStyle = k;
    g.fillRect(x, y, 2 + r() * 12, l);
  }
  return texture(c, true);
}

export function ground(size = 512) {
  const a = noise(size, 4, 5, 71),
    b = noise(size, 60, 2, 81),
    [c, g] = canvas(size, size),
    im = g.createImageData(size, size),
    dry = [176, 134, 84],
    green = [112, 118, 58];
  for (let i = 0; i < size * size; i++) {
    const m = Math.max(0, Math.min(1, (a[i] - 0.42) * 6)),
      v = 0.62 + b[i] * 0.6;
    for (let k = 0; k < 3; k++) im.data[i * 4 + k] = (dry[k] + (green[k] - dry[k]) * m) * v;
    im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return texture(c, true);
}

/** The road: colour, roughness and height share one layout so paint, cracks and damp patches line up. */
export function road() {
  const W = 512,
    H = 1024,
    big = noise(512, 3, 5, 101),
    fine = noise(512, 128, 1, 111),
    mid = noise(512, 14, 4, 121),
    make = () => canvas(W, H),
    [cc, col] = make(),
    [rc, rough] = make(),
    [hc, high] = make(),
    ci = col.createImageData(W, H),
    ri = rough.createImageData(W, H),
    hi = high.createImageData(W, H);
  const put = (d: Uint8ClampedArray, i: number, r: number, g = r, b = r) => {
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = 255;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const n = (y % 512) * 512 + x,
        i = (y * W + x) * 4,
        lane = ((x / W) * 4) % 1,
        // two darker, polished wheel tracks in every lane
        track = Math.exp(-(((lane - 0.28) * 9) ** 2)) + Math.exp(-(((lane - 0.72) * 9) ** 2)),
        damp = Math.max(0, Math.min(1, (big[n] - 0.6) * 9)),
        v = 74 + (fine[n] - 0.5) * 46 + (mid[n] - 0.5) * 44 - track * 9 - damp * 24;
      put(ci.data, i, v * 1.03, v, v * 0.97);
      put(ri.data, i, 255 * (0.93 - track * 0.2 - (mid[n] - 0.5) * 0.3 - damp * 0.72));
      put(hi.data, i, 255 * (0.45 + (fine[n] - 0.5) * 0.7 * (1 - damp) + (mid[n] - 0.5) * 0.3 - damp * 0.1));
    }
  col.putImageData(ci, 0, 0);
  rough.putImageData(ri, 0, 0);
  high.putImageData(hi, 0, 0);
  const r = seeded(77);
  /* tar repairs */
  for (let i = 0; i < 5; i++) {
    const x = r() * W,
      y = r() * H,
      w = 40 + r() * 70,
      h = 50 + r() * 120;
    col.fillStyle = "rgba(38,37,40,.55)";
    col.fillRect(x, y, w, h);
    rough.fillStyle = "rgba(140,140,140,.6)";
    rough.fillRect(x, y, w, h);
  }
  /* cracks */
  for (let i = 0; i < 16; i++) {
    let x = r() * W,
      y = r() * H,
      a = r() * 6.28;
    for (const g of [col, high]) {
      g.strokeStyle = "rgba(18,17,20,.8)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, y);
    }
    for (let k = 0; k < 14; k++) {
      a += (r() - 0.5) * 1.3;
      x += Math.cos(a) * 13;
      y += Math.sin(a) * 13;
      col.lineTo(x, y);
      high.lineTo(x, y);
    }
    col.stroke();
    high.stroke();
  }
  /* worn paint: dashes between lanes, a solid yellow centre line, white edges */
  const paint = (x: number, y: number, w: number, h: number, c: string) => {
    for (let yy = y; yy < y + h; yy += 2)
      for (let xx = x; xx < x + w; xx += 2) {
        const n = mid[(yy % 512) * 512 + Math.min(511, xx | 0)];
        if (n < 0.43) continue;
        col.globalAlpha = Math.min(0.92, (n - 0.4) * 7);
        col.fillStyle = c;
        col.fillRect(xx, yy, 2, 2);
        rough.globalAlpha = col.globalAlpha * 0.7;
        rough.fillStyle = "#8a8a8a";
        rough.fillRect(xx, yy, 2, 2);
      }
    col.globalAlpha = rough.globalAlpha = 1;
  };
  for (const y of [90, 602]) for (const x of [0.25, 0.75]) paint(x * W - 3, y, 6, 240, "#efe9dc");
  paint(W / 2 - 8, 0, 5, H, "#e9ab35");
  paint(W / 2 + 3, 0, 5, H, "#e9ab35");
  paint(9, 0, 6, H, "#efe9dc");
  paint(W - 15, 0, 6, H, "#efe9dc");
  return { map: texture(cc, true), rough: texture(rc), bump: texture(hc) };
}

export const FONT = '"Familjen Grotesk", sans-serif';
/** Breaks words over lines and returns the font size at which they fit. */
export function fitText(g: CanvasRenderingContext2D, text: string, w: number, h: number, max: number, weight = 700) {
  for (let size = max; ; size -= 2) {
    g.font = `${weight} ${size}px ${FONT}`;
    const lines: string[] = [];
    let line = "",
      over = false;
    for (const word of text.split(" ")) {
      if (g.measureText(word).width > w) over = true;
      const next = line ? line + " " + word : word;
      if (g.measureText(next).width > w && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    if ((!over && lines.length * size * 1.1 <= h) || size <= 12) return { lines, size };
  }
}
export function label(
  text: string,
  { w = 512, h = 128, bg = "", fg = "#fff", max = 90, pad = 20, weight = 700, line = "" } = {},
) {
  const [c, g] = canvas(w, h);
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = 8;
    g.strokeRect(12, 12, w - 24, h - 24);
  }
  const f = fitText(g, text, w - pad * 2, h - pad, max, weight);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  f.lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (f.lines.length - 1) / 2) * f.size * 1.08 + f.size * 0.04));
  return texture(c, true, false);
}
