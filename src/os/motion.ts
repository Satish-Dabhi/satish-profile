/** Movement that answers to opening, scrolling and pointing. */
import gsap from "gsap";

const ITEMS = ".hero > *:not(.lan), .stats > *, .does > li, .cards > li, .posts > li, .tiles > *, .set > *, .pick > *";

/** Content arrives in a short stagger as an app opens, and the rest when it is scrolled to. */
export function reveal(app: HTMLElement & { settled?: () => void }, reduce: boolean) {
  const body = app.querySelector<HTMLElement>(".bd"),
    items = [...app.querySelectorAll<HTMLElement>(ITEMS)];
  if (reduce || !body || !items.length) return;
  gsap.set(items, { opacity: 0, y: 26 });
  let first = true;
  const seen = new IntersectionObserver(
    (entries) => {
      const now = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      now.forEach((e) => seen.unobserve(e));
      gsap.to(now, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.045,
        delay: first ? 0.16 : 0,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
      if (now.length) first = false;
    },
    { root: body, rootMargin: "0px 0px -4% 0px" },
  );
  items.forEach((e) => seen.observe(e));
  /** Shows everything at once, for when the layout is about to change. */
  app.settled = () => {
    seen.disconnect();
    gsap.killTweensOf(items);
    gsap.set(items, { clearProps: "transform,opacity" });
  };
}

/**
 * Ties a scrolling area to its content. Sets --sc (0 to 1 over the first 72px) for the shrinking title,
 * --pr (0 to 1) for reading progress, and drifts pictures inside their frames.
 */
export function onScroll(area: HTMLElement, reduce: boolean, owner: HTMLElement = area) {
  let queued = false;
  const run = () => {
    queued = false;
    const y = area.scrollTop,
      room = area.scrollHeight - area.clientHeight;
    owner.style.setProperty("--sc", Math.min(1, Math.max(0, y / 72)).toFixed(3));
    owner.style.setProperty("--pr", room > 0 ? Math.min(1, y / room).toFixed(4) : "0");
    if (reduce) return;
    const top = area.getBoundingClientRect().top,
      h = area.clientHeight;
    area.querySelectorAll<HTMLElement>(".fr").forEach((f) => {
      const r = f.getBoundingClientRect();
      if (r.bottom < top || r.top > top + h) return;
      f.style.setProperty("--dy", (((r.top + r.height / 2 - top) / h - 0.5) * -14).toFixed(2) + "%");
    });
    const im = area.classList.contains("det") && area.querySelector<HTMLElement>(".im");
    if (im) im.style.transform = `translateY(${Math.min(y, 400) * 0.42}px) scale(${1 + Math.min(y, 400) / 2600})`;
  };
  area.addEventListener(
    "scroll",
    () => {
      if (!queued) requestAnimationFrame(run);
      queued = true;
    },
    { passive: true },
  );
  requestAnimationFrame(run);
}

/** A highlight that follows the pointer over anything glossy. */
export function shine(e: PointerEvent) {
  const el = (e.target as Element).closest?.<HTMLElement>(".p-btn, .wg, .gl, .tiles a, .pick button");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
  el.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
}
