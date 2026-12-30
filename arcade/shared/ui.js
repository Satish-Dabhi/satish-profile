/* Shared by the arcade games: dialogs, messages, content. Exposes window.P.
   The games run in a frame inside SatishOS and use its projects and character. */
(() => {
const os = window.parent !== window && window.parent.SATISH_OS;
if (!os) return location.replace('../../');
const {me, social, about, projects} = os.content, D = {me, social, about, projects}, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const img = url => url;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ext = 'target="_blank" rel="noopener noreferrer"';
const chips = a => `<ul class="p-chips">${a.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const X = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>';
let dlg, closeCb;
function open(html, label, onClose) {
  if (!dlg) {
    dlg = el('<dialog class="p-dlg" tabindex="-1"></dialog>'); document.body.append(dlg);
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('.p-x')) return dlg.close();
      const p = e.target.closest('[data-project]'); if (p) project(+p.dataset.project, closeCb);
    });
    dlg.addEventListener('close', () => { const c = closeCb; closeCb = null; c && c(); os.os.settle(); });
  }
  closeCb = onClose || null;
  dlg.setAttribute('aria-label', label);
  dlg.innerHTML = `<button class="p-x" aria-label="Close">${X}</button>` + html;
  if (!dlg.open) { dlg.showModal(); dlg.focus(); if (window.gsap && !reduce) gsap.fromTo(dlg, {y: 40}, {y: 0, duration: .45, ease: 'expo.out', clearProps: 'transform'}); }
  dlg.scrollTop = 0;
  os.os.settle();
}
const links = p => {
  const own = p.github !== D.social.github;
  return `<div class="p-acts">${p.demo !== '#' ? `<a class="p-btn main" href="${esc(p.demo)}" ${ext}>${/play\.google/.test(p.demo) ? 'Open on Google Play' : 'Open the project'}</a>` : ''}<a class="p-btn line" href="${esc(p.github)}" ${ext}>${own ? 'View the code' : 'GitHub profile'}</a></div>`;
};
const projectHTML = p => `<h2>${esc(p.title)}</h2><p>${esc(p.description)}</p>${chips(p.technologies)}${links(p)}`;
function project(id, cb) { const p = D.projects.find(p => p.id === id); open(`<img class="p-hero" src="${img(p.image)}" alt=""><div class="p-in">${projectHTML(p)}</div>`, p.title, cb); }
const projectList = a => `<ul class="p-list">${a.map(p => `<li><button data-project="${p.id}"><img src="${img(p.image)}" alt="" loading="lazy"><span>${esc(p.title)}<small>${esc(p.category)}: ${esc(p.technologies.slice(0,3).join(', '))}</small></span></button></li>`).join('')}</ul>`;
const contactHTML = () => `<div class="p-acts"><a class="p-btn main" href="${D.social.email}">Email Satish</a><a class="p-btn line" href="${D.me.resumeUrl}" ${ext}>Resume</a><a class="p-btn line" href="${D.social.linkedin}" ${ext}>LinkedIn</a><a class="p-btn line" href="${D.social.github}" ${ext}>GitHub</a></div><p>${esc(D.me.email)}<br>${esc(D.me.phone)}<br>${esc(D.me.location)}</p>`;
const P = window.P = {
  D, reduce, img, el, esc, open, project, projectHTML, projectList, contactHTML,
  close: () => dlg && dlg.open && dlg.close(), isOpen: () => !!(dlg && dlg.open),
  contact: (title = 'Get in touch', cb) => open(`<div class="p-in"><h2>${esc(title)}</h2>${contactHTML()}</div>`, title, cb),
  toast(m) {
    let t = document.querySelector('.p-toast'); if (!t) { t = el('<div class="p-toast" role="status"></div>'); document.body.append(t); }
    t.textContent = m; clearTimeout(t._t);
    gsap.killTweensOf(t); gsap.to(t, {opacity: 1, duration: .15}); t._t = setTimeout(() => gsap.to(t, {opacity: 0, duration: .3}), 2600);
  },
  satish: pose => os.drawSatish(pose)
};
document.addEventListener('visibilitychange', () => window.gsap && gsap.ticker[document.hidden ? 'sleep' : 'wake']());
})();
