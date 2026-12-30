/** Titles and descriptions for each address. The build also uses this to write a real page for every one. */
import { SEO_DATA } from "@/constants/portfolioData";

import { content, SITE_URL } from "./content";
import type { Route } from "./engine";

export function seoFor({ app, post: slug }: Route) {
  const post = slug && content.blogs.find((b) => b.url === slug);
  if (post)
    return {
      title: `${post.title} - Satish Dabhi Blog`,
      description: post.excerpt,
      keywords: `${post.tags.join(", ")}, Satish Dabhi, Blog, Web Development`,
      url: `${SITE_URL}/blog/${post.url}`,
    };
  if (app === "blog")
    return {
      title: "Blog - Satish Dabhi",
      description: "Articles by Satish Dabhi on React, Node.js, React Native, TypeScript, Liferay and web hosting.",
      url: `${SITE_URL}/blog`,
    };
  if (app === "projects")
    return {
      title: "Projects - Satish Dabhi",
      description:
        "Explore all my MERN stack projects, mobile apps, and CMS solutions. React.js, Node.js, React Native applications and more.",
      url: `${SITE_URL}/projects`,
    };
  return {};
}

const day = (date: Date) => date.toISOString().slice(0, 10);

/** Every address the site has, for the page files and the sitemap. */
export function pages() {
  const today = day(new Date()),
    page = (path: string, route: Route, changed: string) => ({ path, changed, ...SEO_DATA, ...seoFor(route) });
  return [
    { path: "", changed: today, ...SEO_DATA },
    page("projects", { app: "projects" }, today),
    page("blog", { app: "blog" }, content.blogs.map((b) => b.date).sort().at(-1)!),
    ...content.blogs.map((b) => page(`blog/${b.url}`, { app: "blog", post: b.url }, b.date)),
  ];
}
