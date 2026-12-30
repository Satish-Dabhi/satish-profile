import "./os.css";

import { useEffect, useRef, useState } from "react";

import SEO from "@/components/SEO";

import { drawSatish } from "./character";
import { BASE, content } from "./content";
import { createOS, type Route, type SatishOSHandle } from "./engine";
import { seoFor } from "./seo";
import { countEvent, countPage } from "./stats";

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

  /* SEO is a child, so it has already set the title when this runs. */
  useEffect(() => countPage(window.location.pathname, document.title), [route]);

  useEffect(() => {
    const clicked = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || !root.current?.contains(link)) return;
      if (link.href === content.me.resumeUrl) countEvent("Resume");
      else if (link.protocol === "mailto:") countEvent("Email");
      else if (link.origin !== window.location.origin) countEvent(`Link: ${link.href}`);
    };
    document.addEventListener("click", clicked, true);
    return () => document.removeEventListener("click", clicked, true);
  }, []);

  return (
    <>
      <SEO {...seoFor(route)} />
      <div ref={root} className="sos" />
    </>
  );
};

export default SatishOS;
