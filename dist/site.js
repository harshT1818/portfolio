/* Shared by every page: theme, toast, header, mobile menu, reveals, workflows and contents rails.
   Loaded before app.js (home) and before each page's own script. */
const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const motionOK = () => !reduceMotion.matches;

/* Theme: a circular reveal from the toggle where View Transitions exist. */
const themeButton = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
function syncTheme() {
  const dark = root.dataset.theme === 'dark';
  themeButton.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
  themeMeta.content = dark ? '#1a1614' : '#f7f1e8';
}
function applyTheme(next) {
  root.dataset.theme = next;
  try { localStorage.setItem('harsh-theme', next); } catch {}
  syncTheme();
}
themeButton.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  if (!document.startViewTransition || !motionOK()) { applyTheme(next); return; }
  const box = themeButton.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(() => applyTheme(next));
  transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: '::view-transition-new(root)' }
    );
  }).catch(() => {});
});
syncTheme();

/* Toast and one-click email copy. */
const email = 'harshlthaker18@gmail.com';
const toast = document.querySelector('.toast');
const toastText = toast.querySelector('.toast-text');
let toastTimer;
function showToast(message) {
  toastText.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}
document.querySelectorAll('[data-copy-email]').forEach(button => button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email);
    showToast('Email copied: ' + email);
  } catch {
    showToast('Copy didn’t work. Email: ' + email);
  }
}));

/* Header: border once scrolled, a hairline reading-progress bar. */
const header = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const progress = document.querySelector('.scroll-progress span');
let scrollQueued = false;
function onScroll() {
  scrollQueued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('is-scrolled', scrollY > 8);
  progress?.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
  if (hero && motionOK() && scrollY < 1400) hero.style.setProperty('--sy', Math.round(scrollY));
}
addEventListener('scroll', () => { if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* Mobile menu. */
const nav = document.querySelector('#site-nav');
const menuButton = document.querySelector('.menu-toggle');
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuButton.focus(); }
});
document.addEventListener('click', event => {
  if (nav.classList.contains('is-open') && !nav.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
});

/* Scroll reveals: armed only for content below the fold, so nothing visible is hidden. */
const revealTargets = [...document.querySelectorAll('[data-reveal], [data-reveal-group]')];
if (motionOK() && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    entry.target.classList.remove('is-armed');
    revealObserver.unobserve(entry.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  revealTargets.forEach(target => {
    if (target.getBoundingClientRect().top < innerHeight * 0.9) return;
    if (target.matches('[data-reveal-group]')) [...target.children].forEach((child, i) => child.style.setProperty('--i', Math.min(i, 5)));
    target.classList.add('is-armed');
    revealObserver.observe(target);
  });
}

/* Workflows: steps enter in order when scrolled into view, then a highlight runs through them once. */
const flows = [...document.querySelectorAll('[data-flow]')];
flows.forEach(flow => [...flow.children].forEach((step, i) => step.style.setProperty('--i', i)));
function runFlow(flow) {
  flow.classList.remove('is-run');
  void flow.offsetWidth;
  flow.classList.add('is-run');
}
if (motionOK() && 'IntersectionObserver' in window) {
  const flowObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const flow = entry.target;
    flow.classList.add('is-on');
    flow.classList.remove('is-armed');
    setTimeout(() => runFlow(flow), flow.children.length * 140 + 350);
    flowObserver.unobserve(flow);
  }), { rootMargin: '0px 0px -15% 0px' });
  flows.forEach(flow => { flow.classList.add('is-armed'); flowObserver.observe(flow); });
  if (finePointer.matches) {
    document.querySelectorAll('[data-flow-host]').forEach(host => host.addEventListener('pointerenter', () => {
      const flow = host.querySelector('[data-flow]');
      if (flow?.classList.contains('is-on')) runFlow(flow);
    }));
  }
}

/* Contents rail: marks the section being read. Used by the home dialog and the case-study pages. */
function trackToc(list, sections, scroller = null) {
  const links = [...list.querySelectorAll('a')];
  let marker = list.querySelector('.toc-marker');
  if (!marker) {
    marker = document.createElement('li');
    marker.className = 'toc-marker';
    marker.setAttribute('aria-hidden', 'true');
    list.append(marker);
  }
  const setCurrent = link => {
    if (!link) return;
    links.forEach(l => l === link ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
    marker.style.setProperty('--y', `${link.offsetTop}px`);
    marker.style.setProperty('--h', `${link.offsetHeight}px`);
  };
  setCurrent(links[0]);
  if (!('IntersectionObserver' in window)) return null;
  const seen = new Set();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? seen.add(entry.target.id) : seen.delete(entry.target.id));
    const first = sections.find(s => seen.has(s.id));
    if (first) setCurrent(links.find(l => l.hash === `#${first.id}`));
  }, { root: scroller, rootMargin: scroller ? '0px 0px -60% 0px' : '-100px 0px -55% 0px' });
  sections.forEach(s => observer.observe(s));
  return observer;
}
const pageToc = document.querySelector('[data-page-toc]');
if (pageToc) trackToc(pageToc, [...pageToc.querySelectorAll('a')].map(a => document.querySelector(a.hash)).filter(Boolean));
