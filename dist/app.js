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
  progress.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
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

/* Active section in the nav, with a sliding underline. */
const sectionLinks = [...nav.querySelectorAll('a[href^="#"]')];
const indicator = nav.querySelector('.nav-indicator');
function moveIndicator(link) {
  if (!link) { indicator.style.setProperty('--o', 0); return; }
  const navBox = nav.getBoundingClientRect();
  const box = link.getBoundingClientRect();
  indicator.style.setProperty('--x', `${box.left - navBox.left + 12}px`);
  indicator.style.setProperty('--w', ((box.width - 24) / 100).toFixed(3));
  indicator.style.setProperty('--o', 1);
}
if ('IntersectionObserver' in window) {
  const visible = new Set();
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id));
    const current = sectionLinks.find(link => visible.has(link.hash.slice(1)));
    sectionLinks.forEach(link => link === current ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
    moveIndicator(current);
  }, { rootMargin: '-90px 0px -55% 0px' });
  sectionLinks.forEach(link => { const target = document.querySelector(link.hash); if (target) sectionObserver.observe(target); });
  addEventListener('resize', () => moveIndicator(sectionLinks.find(link => link.hasAttribute('aria-current'))));
}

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

/* Timeline rule draws down when it enters. */
const timeline = document.querySelector('[data-timeline]');
if (timeline && 'IntersectionObserver' in window) {
  new IntersectionObserver((entries, observer) => entries.forEach(entry => {
    if (entry.isIntersecting) { timeline.classList.add('is-drawn'); observer.disconnect(); }
  }), { rootMargin: '0px 0px -20% 0px' }).observe(timeline);
} else if (timeline) timeline.classList.add('is-drawn');

/* Figures count up once, with tabular numerals so nothing shifts. */
const counters = [...document.querySelectorAll('[data-count]')];
function format(value, decimals) {
  return value.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
function runCounter(el) {
  const target = parseFloat(el.dataset.count);
  const decimals = Number(el.dataset.decimals || 0);
  const suffix = el.dataset.suffix || '';
  const final = el.textContent;
  const start = performance.now();
  const duration = 1100;
  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(2, -10 * t);
    el.textContent = t < 1 ? format(target * eased, decimals) + suffix : final;
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
if (motionOK() && 'IntersectionObserver' in window && counters.length) {
  const counterObserver = new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    counters.forEach((el, i) => setTimeout(() => runCounter(el), i * 90));
    observer.disconnect();
  }, { threshold: 0.4 });
  counterObserver.observe(counters[0].closest('.metrics-grid'));
}

/* Signature: a sample travels the four-product pipeline once, lighting each stage. */
const pipeline = document.querySelector('[data-pipeline]');
if (pipeline) {
  const steps = [...pipeline.querySelectorAll('.pipeline-step')];
  const body = pipeline.querySelector('.pipeline-body');
  const replay = pipeline.querySelector('.pipeline-replay');
  let timers = [];
  let playing = false;
  function measure() {
    const nodes = steps.map(step => step.querySelector('.pipeline-node').getBoundingClientRect());
    const top = body.getBoundingClientRect().top;
    const first = nodes[0].top + nodes[0].height / 2 - top;
    const last = nodes[nodes.length - 1].top + nodes[nodes.length - 1].height / 2 - top;
    pipeline.style.setProperty('--rail-top', `${first}px`);
    pipeline.style.setProperty('--rail-h', `${last - first}px`);
    return nodes.map(node => node.top + node.height / 2 - top - first);
  }
  function play() {
    if (playing || !motionOK()) return;
    playing = true;
    timers.forEach(clearTimeout);
    const offsets = measure();
    const run = 2400;
    const total = offsets[offsets.length - 1] || 1;
    pipeline.style.setProperty('--run', `${run}ms`);
    pipeline.classList.add('is-armed');
    pipeline.classList.remove('is-playing');
    steps.forEach(step => step.classList.remove('is-lit'));
    void pipeline.offsetWidth;
    pipeline.classList.add('is-playing');
    /* Light each stage as the token reaches it, following the same ease-out curve. */
    const easeInverse = p => p >= 1 ? 1 : -Math.log2(1 - p) / 10;
    steps.forEach((step, i) => {
      const at = Math.min(1, easeInverse(Math.min(.999, offsets[i] / total))) * run;
      timers.push(setTimeout(() => step.classList.add('is-lit'), Math.max(60, at)));
    });
    timers.push(setTimeout(() => { playing = false; }, run + 200));
  }
  measure();
  addEventListener('resize', measure);
  replay.addEventListener('click', () => { playing = false; play(); });
  if (motionOK()) {
    pipeline.classList.add('is-armed');
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => setTimeout(play, 650));
    pipeline.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') play(); });
  } else {
    replay.hidden = true;
  }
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

/* Pointer spotlight on cards. */
if (finePointer.matches) {
  document.querySelectorAll('[data-spotlight]').forEach(card => card.addEventListener('pointermove', event => {
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - box.left}px`);
    card.style.setProperty('--my', `${event.clientY - box.top}px`);
  }));
}

const stories = {
  survey: {
    number: '01', label: 'PRODUCT & DEVELOPMENT · SURVEY PLATFORM',
    title: 'A focused flow for better timing data.',
    lead: 'The goal was accurate question-level time tracking, with a survey experience that still handled conditional logic, revisits, and different devices.',
    tags: ['Requirements', 'UX flows', 'Development'],
    role: 'I defined the requirements and UX flows, then developed the feature itself in React, JavaScript, and CSS — building the one-question-at-a-time flow, its navigation, and its timing behaviour, and carrying it through edge cases, QA, and launch.',
    decisions: [
      'Keep one question active at a time, with Previous / Next controls and a question navigation panel.',
      'Preserve answers when a question is revisited, and account for time spent across revisits.',
      'Respect display and skip logic so hidden questions cannot be reached through navigation.',
      'Validate required answers on final submission, then focus the first invalid question.',
      'Handle keyboard navigation, mobile swipe, long-question scrolling, feature flags, and backward compatibility.'
    ],
    outcome: 'The design connected focused navigation with question-level timing and defined how the flow should behave across revisits, hidden questions, and submission errors.',
    measures: [ ['Primary signal', 'Coverage and accuracy of question-level timing.'], ['Guardrails', 'Survey completion, navigation errors, and interviewer feedback.'] ],
    demo: true
  },
  audit: {
    number: '02', label: 'WORKFLOW AUTOMATION · AUDIT CRM',
    title: 'Bring structure to audit operations.',
    lead: 'Audits need to reach the right people, workloads need to stay visible, and exceptions need a clear path through the operation.',
    tags: ['Workflow definition', 'Allocation logic', 'Quality control'],
    role: 'I helped define and deliver automated workload distribution, allocation logic, auditor dashboards, exception handling, and operational tracking.',
    decisions: [
      'Define allocation behavior around the operational workflow.',
      'Give auditors and operations teams visibility into assigned work and progress.',
      'Treat exception handling as a core product workflow.',
      'Translate quality-control requirements into product behavior and delivery details.'
    ],
    outcome: 'The delivered capabilities included automated workload distribution, auditor dashboards, and exception tracking.',
    scale: 'In September 1–28, 2026, the supplied Audit CRM data reports 207,375 samples audited and a peak of 271 daily active auditors on September 25. These figures describe the product’s operating scale; they do not measure the incremental effect of this workflow change.',
    measures: [ ['Workflow efficiency', 'Allocation time and audit turnaround.'], ['Operational quality', 'Workload balance and exception resolution time.'] ]
  },
  ai: {
    number: '03', label: 'AI PRODUCT · SURVEY RESPONSE CLEANING',
    title: 'AI cleaning, from requirements to adoption.',
    lead: 'A live, adopted AI workflow for cleaning survey samples, including “other” cases and subjective responses.',
    tags: ['Requirements & wireframes', 'QA & adoption', 'Continuous improvement'],
    role: 'I owned requirements documentation, UI/UX wireframing, QA, and adoption. After adoption, I continued improving the workflow as project requirements changed.',
    decisionsHeading: 'My work across the lifecycle',
    decisions: [
      'Document requirements for the survey-response cleaning workflow.',
      'Translate requirements into UI/UX wireframes.',
      'Carry out QA for the workflow.',
      'Support adoption of the live capability.',
      'Make regular improvements based on updated project requirements after adoption.'
    ],
    outcome: 'The AI-cleaning capability is live and adopted for survey samples. Product work continues after adoption as project needs evolve.',
    scale: '66,992 AI-cleaned groups were reported for September 1–28, 2026. This is workflow volume, not a count of individual samples or a measured accuracy or time-saving result.',
    measures: [ ['Cleaning quality', 'Agreement with human-reviewed decisions on a defined evaluation set.'], ['Adoption & efficiency', 'Repeat usage, manual corrections, and time required to complete cleaning.'] ]
  },
  form: {
    number: '04', label: 'PRODUCT QUALITY · FIELD AGENT CREATION',
    title: 'A failed submission shouldn’t erase someone’s work.',
    lead: 'When the API rejected a field-agent creation request, the frontend cleared the entire form. A duplicate email or mobile number meant entering everything again.',
    tags: ['Frontend change', 'Error handling', 'Regression validation'],
    role: 'I made a hands-on frontend change and checked the behavior across validation errors, API rejections, and successful creation.',
    decisions: [
      'Return a success or failure result from the API action.',
      'Reset the form only after a successful creation response.',
      'Keep entered values intact when server-side validation rejects a request.',
      'Test frontend validation, API rejection, and successful creation separately.'
    ],
    outcome: 'Failed submissions retained the entered values. Users could correct the issue without re-entering the entire form.',
    measures: [ ['Recovery', 'Successful submission after an error.'], ['User effort', 'Repeat-entry time and form abandonment.'] ]
  }
};

/* Case-study dialog with a sticky contents rail. */
const dialog = document.querySelector('#story-dialog');
const dialogScroll = dialog.querySelector('.dialog-scroll');
const tocList = dialog.querySelector('#story-toc');
let opener;
let tocObserver;
const demoQuestions = [
  { title: 'What makes a product feel reliable?', answers: ['Predictable behavior', 'Clear feedback', 'Recovery when something goes wrong'] },
  { title: 'Where would you start with a complex workflow?', answers: ['Understand the user’s task', 'Map the failure paths', 'Define success clearly'] },
  { title: 'What matters after a release?', answers: ['Observe actual usage', 'Investigate friction', 'Learn and iterate'] }
];
let question = 0;
let selectedAnswers = [null, null, null];
function renderDemo() {
  const host = document.querySelector('#interactive-demo');
  if (!host) return;
  host.innerHTML = `<div class="demo-head"><span>Illustrative interaction</span><span>Question ${question + 1} of 3</span></div><div class="demo-progress"><span style="width:${(question + 1) / 3 * 100}%"></span></div><h4 id="demo-question">${demoQuestions[question].title}</h4><div aria-labelledby="demo-question" role="group">${demoQuestions[question].answers.map((answer, i) => `<button class="demo-answer" type="button" data-answer="${i}" aria-pressed="${selectedAnswers[question] === i}">${answer}</button>`).join('')}</div><div class="demo-nav"><button type="button" data-step="-1" ${question === 0 ? 'disabled' : ''}>Previous</button><span>Go back. Your answer stays.</span><button type="button" data-step="1" ${question === 2 ? 'disabled' : ''}>Next</button></div>`;
  host.querySelectorAll('[data-answer]').forEach(button => button.addEventListener('click', () => {
    selectedAnswers[question] = Number(button.dataset.answer);
    host.querySelectorAll('[data-answer]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  }));
  host.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
    const step = Number(button.dataset.step);
    question = Math.max(0, Math.min(2, question + step));
    renderDemo();
    const control = host.querySelector(`[data-step="${step}"]`);
    if (!control.disabled) control.focus(); else host.querySelector(`[data-step="${-step}"]`).focus();
  }));
}
function labelCase(label) {
  return label.split(' · ').map(part => {
    const lower = part.toLowerCase().replace(/\bai\b/g, 'AI').replace(/\bcrm\b/g, 'CRM');
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join(' · ');
}
function section(id, title, inner, extraClass = '') {
  return `<section class="story-section ${extraClass}" id="story-${id}" data-toc="${title}"><h3>${title}</h3>${inner}</section>`;
}
function moveTocMarker(link) {
  const marker = tocList.querySelector('.toc-marker');
  if (!marker || !link) return;
  marker.style.setProperty('--y', `${link.offsetTop}px`);
  marker.style.setProperty('--h', `${link.offsetHeight}px`);
}
function buildToc() {
  const sections = [...dialog.querySelectorAll('[data-toc]')];
  tocList.innerHTML = sections.map(s => `<li><a href="#${s.id}">${s.dataset.toc}</a></li>`).join('') + '<span class="toc-marker" aria-hidden="true"></span>';
  const links = [...tocList.querySelectorAll('a')];
  links.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    dialog.querySelector(link.hash).scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
  }));
  const setCurrent = link => {
    links.forEach(l => l === link ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
    moveTocMarker(link);
  };
  setCurrent(links[0]);
  tocObserver?.disconnect();
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  tocObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? seen.add(entry.target.id) : seen.delete(entry.target.id));
    const first = sections.find(s => seen.has(s.id));
    if (first) setCurrent(links.find(l => l.hash === `#${first.id}`));
  }, { root: dialogScroll, rootMargin: '0px 0px -60% 0px' });
  sections.forEach(s => tocObserver.observe(s));
}
function showStory(key, trigger) {
  const story = stories[key];
  if (!story) return;
  opener = trigger;
  const keys = Object.keys(stories);
  document.querySelector('#story-number').textContent = `Case study ${keys.indexOf(key) + 1} of ${keys.length} · ${labelCase(story.label)}`;
  let html = `<article class="story">`;
  html += section('context', 'Context', `<h2 id="story-title">${story.title}</h2><p class="story-lead">${story.lead}</p><div class="story-meta">${story.tags.map(tag => `<span>${tag}</span>`).join('')}</div>`, 'story-intro');
  html += section('role', 'My contribution', `<p>${story.role}</p>`);
  html += section('decisions', story.decisionsHeading || 'Decisions that mattered', `<ul>${story.decisions.map(d => `<li>${d}</li>`).join('')}</ul>`);
  html += section('outcome', 'What changed', `<p>${story.outcome}</p>`, 'outcome');
  if (story.scale) html += section('scale', 'Product scale', '<p class="scale-copy"></p>', 'product-scale');
  if (story.demo) html += section('demo', 'Try the interaction', '<p>A simplified illustration of navigation and answer retention.</p><div id="interactive-demo" class="demo"></div>');
  html += section('evaluate', 'How I’d evaluate it', `<div class="measurement">${story.measures.map(([name, detail]) => `<div><strong>${name}</strong><span>${detail}</span></div>`).join('')}</div><p class="evidence-note">Measurement criteria, not quantified results. Verified impact data will be added when available.</p>`);
  html += `</article>`;
  document.querySelector('#story-content').innerHTML = html;
  /* The intro heading reads as the article title, so the rail labels it without repeating it. */
  dialog.querySelector('#story-context > h3').remove();
  if (story.scale) dialog.querySelector('.scale-copy').textContent = story.scale;
  question = 0;
  selectedAnswers = [null, null, null];
  renderDemo();
  openDialog();
}
function openDialog() {
  dialog.classList.remove('is-closing');
  dialog.showModal();
  document.body.classList.add('dialog-open');
  dialogScroll.scrollTop = 0;
  buildToc();
  dialog.querySelector('.close-dialog').focus();
}
function closeDialog() {
  if (!dialog.open || dialog.classList.contains('is-closing')) return;
  if (!motionOK()) { dialog.close(); return; }
  dialog.classList.add('is-closing');
  dialog.addEventListener('animationend', () => { dialog.classList.remove('is-closing'); dialog.close(); }, { once: true });
}
/* Build notes, field notes and the metrics method live in <template>s and open in the same dialog. */
function showDoc(key, trigger) {
  const tpl = document.getElementById(`doc-${key}`);
  if (!tpl) return;
  opener = trigger;
  const data = tpl.dataset;
  const content = document.querySelector('#story-content');
  content.innerHTML = '<article class="story"><section class="story-section story-intro" id="doc-intro" data-toc="Overview"><h2 id="story-title"></h2><p class="story-lead"></p><div class="story-meta"></div></section></article>';
  const article = content.firstElementChild;
  article.querySelector('#story-title').textContent = data.title;
  article.querySelector('.story-lead').textContent = data.lead;
  const meta = article.querySelector('.story-meta');
  (data.tags ? data.tags.split('|') : []).forEach(tag => { const chip = document.createElement('span'); chip.textContent = tag; meta.append(chip); });
  article.append(tpl.content.cloneNode(true));
  document.querySelector('#story-number').textContent = data.label;
  openDialog();
}
document.querySelectorAll('[data-story]').forEach(button => button.addEventListener('click', () => showStory(button.dataset.story, button)));
document.querySelectorAll('[data-doc]').forEach(button => button.addEventListener('click', () => showDoc(button.dataset.doc, button)));
dialog.querySelector('.close-dialog').addEventListener('click', closeDialog);
dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
/* The dialog is modal, so it has to close before the contact anchor can scroll to the form. */
dialog.querySelector('.dialog-contact').addEventListener('click', event => {
  event.preventDefault();
  closeDialog();
  const go = () => document.querySelector('#contact').scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto' });
  if (dialog.open) dialog.addEventListener('close', go, { once: true }); else go();
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog();
});
dialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  tocObserver?.disconnect();
  opener?.focus({ preventScroll: true });
});

/* Contact form: validate in the browser, then hand the message off. */
const contactForm = document.querySelector('#contact-form');
const contactStatus = document.querySelector('#form-status');
const CONTACT_ENDPOINT = '';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const FIELD_RULES = {
  name: value => !value ? 'Please enter your name.'
    : value.length < 2 ? 'Please use at least 2 characters.' : '',
  email: value => !value ? 'Please enter your email address.'
    : !EMAIL_PATTERN.test(value) ? 'Please enter a valid email address, like you@company.com.' : '',
  message: value => !value ? 'Please enter a message.'
    : value.length < 10 ? 'Please add a little more detail — at least 10 characters.' : '',
};

function setFormStatus(text, tone) {
  contactStatus.textContent = text;
  if (tone) contactStatus.dataset.tone = tone; else delete contactStatus.dataset.tone;
}

function validateField(name) {
  const field = contactForm.elements[name];
  const message = FIELD_RULES[name](field.value.trim());
  field.setAttribute('aria-invalid', message ? 'true' : 'false');
  document.querySelector(`#cf-${name}-error`).textContent = message;
  return !message;
}

Object.keys(FIELD_RULES).forEach(name => {
  const field = contactForm.elements[name];
  field.addEventListener('blur', () => validateField(name));
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') { validateField(name); setFormStatus(''); }
  });
});

contactForm.addEventListener('submit', async event => {
  event.preventDefault();
  const invalid = Object.keys(FIELD_RULES).filter(name => !validateField(name));
  if (invalid.length) {
    setFormStatus(`Please fix the ${invalid.length === 1 ? 'highlighted field' : `${invalid.length} highlighted fields`} above.`, 'error');
    contactForm.elements[invalid[0]].focus();
    return;
  }
  const sent = 'Thanks — your message has been sent. I usually reply within a couple of days.';
  // A person never sees this field, so anything in it came from a bot.
  if (contactForm.elements['cf-note'].value) { contactForm.reset(); setFormStatus(sent, 'ok'); return; }
  const payload = {
    name: contactForm.elements.name.value.trim(),
    email: contactForm.elements.email.value.trim(),
    message: contactForm.elements.message.value.trim(),
  };
  const submitButton = contactForm.querySelector('button[type="submit"]');
  if (CONTACT_ENDPOINT) {
    submitButton.disabled = true;
    setFormStatus('Sending…');
    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(response.status);
      contactForm.reset();
      Object.keys(FIELD_RULES).forEach(name => contactForm.elements[name].setAttribute('aria-invalid', 'false'));
      setFormStatus(sent, 'ok');
    } catch {
      setFormStatus(`That didn’t go through. Please email ${email} directly.`, 'error');
    } finally {
      submitButton.disabled = false;
    }
    return;
  }
  const subject = encodeURIComponent(`Portfolio enquiry from ${payload.name}`);
  const body = encodeURIComponent(`${payload.message}\n\n—\n${payload.name}\n${payload.email}`);
  window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  setFormStatus(`Opening your email app with this message ready to send. If nothing opens, write to ${email}.`, 'ok');
});
