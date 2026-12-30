/**
 * Everything SatishOS shows, built from src/constants.
 * Edit the text there; this file only adds HTML helpers.
 */
import { BLOG_DATA } from "@/constants/blogData";
import { ABOUT_DATA, PERSONAL_INFO, PROJECT_CATEGORIES, SOCIAL_LINKS } from "@/constants/portfolioData";
import { type Project, PROJECTS_DATA } from "@/constants/projctsData";

import avatar from "./img/satish.jpg";

export const SITE_URL = PERSONAL_INFO.profileUrl.replace(/\/$/, "");
/** "/satish-profile", taken from the Vite base path. */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export const content = {
  me: PERSONAL_INFO,
  social: SOCIAL_LINKS,
  about: ABOUT_DATA,
  avatar,
  categories: PROJECT_CATEGORIES,
  summary:
    "Satish builds web and mobile apps with React, React Native and Node.js, develops Liferay portals, and handles the hosting too.",
  projects: PROJECTS_DATA,
  blogs: BLOG_DATA,
};

export type { Project };
export type Post = (typeof content.blogs)[number];

export const EXTERNAL = 'target="_blank" rel="noopener noreferrer"';

export const esc = (text: unknown) =>
  String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Turns markup into an element. */
export function el(html: string): HTMLElement {
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  return template.content.firstElementChild as HTMLElement;
}

export const postPath = (post: Post) => `${BASE}/blog/${post.url}`;
/** A real link, so it can be shared or opened in a new tab. A plain click opens it inside the OS. */
export const postLink = (post: Post, inner: string) =>
  `<a href="${esc(postPath(post))}" data-post="${esc(post.url)}">${inner}</a>`;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

const chips = (items: string[]) => `<ul class="p-chips">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;

function projectLinks(p: Project) {
  const hasRepo = p.github !== SOCIAL_LINKS.github;
  const demo = p.demo
    ? `<a class="p-btn main" href="${esc(p.demo)}" ${EXTERNAL}>${/play\.google/.test(p.demo) ? "Open on Google Play" : "Open the project"}</a>`
    : "";
  const code = p.github
    ? `<a class="p-btn line" href="${esc(p.github)}" ${EXTERNAL}>${hasRepo ? "View the code" : "GitHub profile"}</a>`
    : "";
  return demo || code ? `<div class="p-acts">${demo}${code}</div>` : "";
}

export const projectHTML = (p: Project) =>
  `<h2>${esc(p.title)}</h2><p>${esc(p.description)}</p>${chips(p.technologies)}${projectLinks(p)}${(p.story ?? []).map((s) => `<h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>`).join("")}`;

export const postHTML = (b: Post) =>
  `<h2>${esc(b.title)}</h2><p class="meta">${formatDate(b.date)}, ${esc(b.readTime)}</p><div class="post">${b.content}</div>`;

export const postList = () =>
  `<ul class="posts">${content.blogs
    .map(
      (b) =>
        `<li>${postLink(b, `<img src="${b.image}" alt="" loading="lazy"><span>${esc(b.title)}<small>${formatDate(b.date)}, ${esc(b.readTime)}</small></span>`)}</li>`,
    )
    .join("")}</ul>`;

const contactHTML = () =>
  `<div class="p-acts"><a class="p-btn main" href="${SOCIAL_LINKS.email}">Email Satish</a><a class="p-btn line" href="${PERSONAL_INFO.resumeUrl}" ${EXTERNAL}>Resume</a><a class="p-btn line" href="${SOCIAL_LINKS.linkedin}" ${EXTERNAL}>LinkedIn</a><a class="p-btn line" href="${SOCIAL_LINKS.github}" ${EXTERNAL}>GitHub</a></div><p>${esc(PERSONAL_INFO.email)}<br>${esc(PERSONAL_INFO.phone)}<br>${esc(PERSONAL_INFO.location)}</p>`;

/** One plain page with everything, for visitors in a hurry. */
export const quickViewHTML = () =>
  `<div class="p-in"><h2>${esc(PERSONAL_INFO.name)}, ${esc(PERSONAL_INFO.title)}</h2><p>${content.summary}</p>${contactHTML()}
  <h3>Projects</h3><ul class="p-list">${content.projects.map((p) => `<li><button data-project="${p.id}"><img src="${p.image}" alt="" loading="lazy"><span>${esc(p.title)}<small>${esc(p.category)}: ${esc(p.technologies.slice(0, 3).join(", "))}</small></span></button></li>`).join("")}</ul>
  ${ABOUT_DATA.skills.map((s) => `<h3>${esc(s.title)}</h3><p style="margin-top:0">${esc(s.description)}</p>`).join("")}
  <h3>Tools</h3>${chips(ABOUT_DATA.technologies)}
  <h3>Writing</h3><ul class="p-list">${content.blogs.map((b) => `<li>${postLink(b, `<span>${esc(b.title)}<small>${esc(b.readTime)}</small></span>`)}</li>`).join("")}</ul></div>`;
