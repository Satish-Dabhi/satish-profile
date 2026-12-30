/** The WebGL wall behind the home screen. This side only passes messages; scene.worker.ts does the drawing. */
import type { Change } from "./scene.worker";

export interface Backdrop {
  resize(): void;
  colors(): void;
  sun(x: number, y: number): void;
  look(x: number, y: number): void;
  /** 0 is hidden below the screen, 1 is in place. */
  rise(values: number[]): void;
  /** Sends what changed since the last call. */
  draw(): void;
  destroy(): void;
}

/** Returns null where the browser cannot draw off the main thread; the drawn wall stays in that case. */
export function createBackdrop(canvas: HTMLCanvasElement, root: HTMLElement, isPhone: () => boolean, on: { ready(): void; lost(): void }): Backdrop | null {
  if (!canvas.transferControlToOffscreen) return null;
  const worker = new Worker(new URL("./scene.worker.ts", import.meta.url), { type: "module" });
  let change: Change = {},
    dirty = false,
    sent = false,
    px = 0,
    py = 0;
  const put = (c: Change) => {
    Object.assign(change, c);
    dirty = true;
  };
  const look = () => {
    const css = getComputedStyle(root);
    put({
      look: {
        w: innerWidth,
        h: innerHeight,
        ratio: Math.min(devicePixelRatio, 2),
        phone: isPhone(),
        dark: root.dataset.theme === "dark",
        colors: ["--w1", "--w2", "--w3", "--w2", "--w4"].map((n) => css.getPropertyValue(n).trim() || "#888"),
      },
    });
  };
  look();
  worker.onmessage = (e) => (e.data === "ready" ? on.ready() : on.lost());
  worker.onerror = () => on.lost();
  return {
    resize: look,
    colors: look,
    rise: (v) => put({ rise: [...v] }),
    sun: (x, y) => put({ sun: [x, y] }),
    look(x, y) {
      if (Math.abs(x - px) + Math.abs(y - py) < 0.1) return;
      px = x;
      py = y;
      put({ eye: [x, y] });
    },
    draw() {
      if (!dirty) return;
      dirty = false;
      if (sent) worker.postMessage({ change });
      else {
        const off = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: off, change }, [off]);
        sent = true;
      }
      change = {};
    },
    destroy: () => worker.terminate(),
  };
}
