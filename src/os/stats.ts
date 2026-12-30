/**
 * Anonymous visitor counts. Nothing is sent until STATS_CODE is filled in,
 * and only the live site counts: not a local copy, and not an automated browser.
 */
import { STATS_CODE } from "@/constants/portfolioData";

import { SITE_URL } from "./content";

const live = !!STATS_CODE && location.origin === new URL(SITE_URL).origin && !navigator.webdriver;

function send(data: Record<string, string>) {
  if (!live) return;
  const query = new URLSearchParams({ ...data, rnd: Math.random().toString(36).slice(2, 7) });
  navigator.sendBeacon?.(`https://${STATS_CODE}.goatcounter.com/count?${query}`);
}

let first = true;
/** A page: home, projects, blog or a post. */
export function countPage(path: string, title: string) {
  send({ p: path, t: title, ...(first && document.referrer ? { r: document.referrer } : {}) });
  first = false;
}

/** Something a visitor did, such as opening the resume. */
export const countEvent = (name: string) => send({ p: name, t: name, e: "true" });
