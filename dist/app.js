/* Home page only. Shared behaviour (theme, menu, toast, reveals, workflows) is in site.js. */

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

/* One dialog for the secondary projects, field notes and the metrics method.
   Content lives in <template id="doc-*">. The three flagship case studies have their own pages in /work/. */
const dialog = document.querySelector('#story-dialog');
const dialogScroll = dialog.querySelector('.dialog-scroll');
const tocList = dialog.querySelector('#story-toc');
let opener;
let tocObserver;
function buildToc() {
  const sections = [...dialog.querySelectorAll('[data-toc]')];
  tocList.innerHTML = sections.map(s => `<li><a href="#${s.id}">${s.dataset.toc}</a></li>`).join('');
  tocList.querySelectorAll('a').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    dialog.querySelector(link.hash).scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
  }));
  tocObserver?.disconnect();
  tocObserver = trackToc(tocList, sections, dialogScroll);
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

/* Contact form: validate in the browser, then hand the message off.
   With no CONTACT_ENDPOINT the page can't send anything, so the form says so and opens the visitor's
   email app. Set an endpoint and the wording switches to a normal send. */
const contactForm = document.querySelector('#contact-form');
const contactStatus = document.querySelector('#form-status');
const CONTACT_ENDPOINT = '';
const contactCopy = document.querySelector('#form-copy');
if (CONTACT_ENDPOINT) {
  contactForm.querySelectorAll('[data-when-endpoint]').forEach(el => { el.textContent = el.dataset.whenEndpoint; });
}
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
  setFormStatus('Your email app should open with this message. It isn’t sent until you press send there. Nothing opened? Copy the message instead.', 'ok');
  contactCopy.hidden = false;
});

contactCopy.addEventListener('click', async () => {
  const text = `To: ${email}\n\n${contactForm.elements.message.value.trim()}\n\n${contactForm.elements.name.value.trim()}\n${contactForm.elements.email.value.trim()}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast('Message and address copied');
  } catch {
    showToast('Copy didn’t work. Email: ' + email);
  }
});
