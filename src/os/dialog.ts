import gsap from "gsap";

import { content, el, projectHTML, quickViewHTML } from "./content";

const CLOSE_ICON =
  '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>';

/** The one modal dialog: Quick view, and a project opened from it. */
export function createDialog(root: HTMLElement, reduce: boolean) {
  const dialog = el('<dialog class="p-dlg" tabindex="-1"></dialog>') as HTMLDialogElement;
  root.append(dialog);

  function open(html: string, label: string) {
    dialog.setAttribute("aria-label", label);
    dialog.innerHTML = `<button class="p-x" aria-label="Close">${CLOSE_ICON}</button>${html}`;
    if (!dialog.open) {
      dialog.showModal();
      dialog.focus();
      if (!reduce) gsap.fromTo(dialog, { y: 40 }, { y: 0, duration: 0.45, ease: "expo.out", clearProps: "transform" });
    }
    dialog.scrollTop = 0;
  }

  dialog.addEventListener("click", (e) => {
    const target = e.target as Element;
    if (target === dialog || target.closest(".p-x")) return dialog.close();
    const button = target.closest<HTMLElement>("[data-project]");
    const project = button && content.projects.find((p) => p.id === Number(button.dataset.project));
    if (project)
      open(
        `<img class="p-hero" src="${project.image}" alt=""><div class="p-in">${projectHTML(project)}</div>`,
        project.title,
      );
  });

  return {
    quickView: () => open(quickViewHTML(), "Quick view"),
    close: () => dialog.close(),
    isOpen: () => dialog.open,
  };
}
