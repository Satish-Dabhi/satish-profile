import "./os.css";

import { useEffect, useRef, useState } from "react";

import SEO from "@/components/SEO";

import { drawSatish } from "./character";
import { BASE, content, SITE_URL } from "./content";
import { createOS, type Route, type SatishOSHandle } from "./engine";

declare global {
  interface Window {
    /** Read by the arcade games in public/arcade, which run in frames inside the OS. */
    SATISH_OS?: { content: typeof content; drawSatish: typeof drawSatish; os: SatishOSHandle };
  }
}

/** Sections of the old one-page site, so links such as /#projects still work. */
const OLD_SECTIONS = ["about", "projects", "blog", "contact"];

function readRoute(): Route {
  const path = window.location.pathname.slice(BASE.length).replace(/^\/|\/$/g, "");
  const [section, slug] = path.split("/");
  if (!path) {
    const hash = window.location.hash.slice(1);
    return OLD_SECTIONS.includes(hash) ? { app: hash } : {};
  }
  if (path === "projects" || path === "blog") return { app: path };
  if (section === "blog" && slug) return { app: "blog", post: decodeURIComponent(slug) };
  return { missing: true };
}

function seoFor({ app, post: slug }: Route) {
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

/** The whole site. The engine draws inside one div; React only starts it, stops it and sets the page details. */
const SatishOS = () => {
  const root = useRef<HTMLDivElement>(null);
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    const os = createOS(root.current!, readRoute(), (next) =>
      setRoute((now) => (now.app === next.app && now.post === next.post ? now : next)),
    );
    window.SATISH_OS = { content, drawSatish, os };
    return () => {
      delete window.SATISH_OS;
      os.destroy();
    };
  }, []);

  return (
    <>
      <SEO {...seoFor(route)} />
      <div ref={root} className="sos" />
    </>
  );
};

export default SatishOS;
