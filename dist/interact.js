/* Interaction layer, after aucadian.com.au: an inverting cursor with a fading trail, letter-roll
   hovers, magnetic controls, pointer tilt and a scroll-velocity marquee.
   Additive by design: the page is complete without this file and interact.css. */
(() => {
  const root = document.documentElement;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lively = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const forcedColors = matchMedia('(forced-colors: active)').matches;
  if (!lively) return;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ease = (dt, tau) => 1 - Math.exp(-dt / tau);

  /* 1. Letter roll: each character slides up and a copy rolls in behind it, staggered. */
  function splitRoll(el) {
    const node = [...el.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (!node || el.classList.contains('roll-link')) return;
    const raw = node.textContent;
    const text = raw.trim();
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = text;
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.setAttribute('aria-hidden', 'true');
    let i = 0;
    text.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (!part.trim()) { const gap = document.createElement('span'); gap.className = 'roll-sp'; roll.append(gap); return; }
      const word = document.createElement('span');
      word.className = 'roll-word';
      for (const ch of part) {
        const cell = document.createElement('span');
        cell.className = 'roll-ch';
        cell.style.setProperty('--i', i++);
        const face = document.createElement('span'); face.className = 'roll-face'; face.textContent = ch;
        const clone = document.createElement('span'); clone.className = 'roll-clone'; clone.textContent = ch;
        cell.append(face, clone);
        word.append(cell);
      }
      roll.append(word);
    });
    const parts = [];
    if (/^\s/.test(raw)) parts.push(' ');
    parts.push(label, roll);
    if (/\s$/.test(raw)) parts.push(' ');
    node.replaceWith(...parts);
    el.classList.add('roll-link');
  }
  document.querySelectorAll('.site-nav a, .btn, .text-link, .footer-links a, .footer-links button, .dialog-contact').forEach(splitRoll);

  /* 2. Marquee: speeds up with scroll velocity, reverses when scrolling up, and leans into the motion. */
  const track = document.querySelector('.marquee-track');
  const marquee = track?.getAnimations?.()[0];
  if (marquee) {
    let lastY = scrollY, lastT = performance.now(), rate = 1, target = 1, raf = 0;
    const setRate = r => (marquee.updatePlaybackRate ? marquee.updatePlaybackRate(r) : (marquee.playbackRate = r));
    const step = () => {
      raf = 0;
      rate += (target - rate) * 0.14;
      target += (1 - target) * 0.05;
      setRate(rate);
      track.style.setProperty('--mq-skew', `${clamp((rate - 1) * -2.2, -14, 14).toFixed(2)}deg`);
      if (Math.abs(rate - 1) > 0.01 || Math.abs(target - 1) > 0.01) raf = requestAnimationFrame(step);
      else { setRate(1); track.style.setProperty('--mq-skew', '0deg'); }
    };
    addEventListener('scroll', () => {
      const now = performance.now();
      const v = (scrollY - lastY) / Math.max(16, now - lastT);
      lastY = scrollY; lastT = now;
      target = (v < 0 ? -1 : 1) * (1 + Math.min(Math.abs(v) * 2.5, 6));
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });
  }

  if (!finePointer) return;

  /* 3. Magnetic controls and pointer tilt share one settle loop. */
  const springs = new Set();
  let springRaf = 0;
  function settle() {
    springRaf = 0;
    springs.forEach(s => {
      s.x += (s.tx - s.x) * 0.2;
      s.y += (s.ty - s.y) * 0.2;
      s.apply(s);
      if (Math.abs(s.tx - s.x) < 0.05 && Math.abs(s.ty - s.y) < 0.05) {
        s.x = s.tx; s.y = s.ty; s.apply(s);
        if (!s.tx && !s.ty) springs.delete(s);
      }
    });
    if (springs.size) springRaf = requestAnimationFrame(settle);
  }
  const wake = s => { springs.add(s); if (!springRaf) springRaf = requestAnimationFrame(settle); };

  document.querySelectorAll('.btn, .icon-button, .card-arrow, .scroll-cue').forEach(el => {
    const s = { x: 0, y: 0, tx: 0, ty: 0, apply: ({ x, y }) => { el.style.translate = x || y ? `${x.toFixed(2)}px ${y.toFixed(2)}px` : ''; } };
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      const cx = box.left + box.width / 2 - s.x;
      const cy = box.top + box.height / 2 - s.y;
      s.tx = clamp((e.clientX - cx) * 0.3, -10, 10);
      s.ty = clamp((e.clientY - cy) * 0.4, -8, 8);
      wake(s);
    });
    el.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; wake(s); });
  });

  document.querySelectorAll('.pipeline-wrap, .feature .frame').forEach(el => {
    el.classList.add('tilt');
    const s = { x: 0, y: 0, tx: 0, ty: 0, apply: ({ x, y }) => { el.style.setProperty('--rx', `${x.toFixed(2)}deg`); el.style.setProperty('--ry', `${y.toFixed(2)}deg`); } };
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      const nx = (e.clientX - box.left) / box.width - 0.5;
      const ny = (e.clientY - box.top) / box.height - 0.5;
      s.tx = clamp(ny * -10, -7, 7);
      s.ty = clamp(nx * 12, -8, 8);
      wake(s);
    });
    el.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; wake(s); });
  });

  /* Whole cards act on their main button, so the arrow cursor never promises a click that does nothing. */
  const primaryOf = host => host.matches('.feature-media') ? host.closest('.feature')?.querySelector('[data-doc]') : host.querySelector('[data-story], [data-doc]');
  document.querySelectorAll('.card, .note-card, .feature-media').forEach(host => { if (primaryOf(host) || host.matches('a[href]')) host.dataset.cursor = 'arrow'; });
  document.addEventListener('click', e => {
    const host = e.target.closest?.('[data-cursor="arrow"]');
    if (!host || host.matches('a[href]') || e.target.closest('a, button, input, textarea, select, label')) return;
    if (String(getSelection?.() || '')) return;
    primaryOf(host)?.click();
  });

  if (forcedColors) return;

  /* 4. Cursor: an inverting disc that eases after the pointer and leaves a fading streak.
     A dot by default, a lens over controls, an arrow disc over cards, hidden over fields and dialogs. */
  const SIZE = { dot: 10, lens: 48, arrow: 92, hide: 10 };
  const MAX = 92, TRAIL_MS = 260, W_WIDE = 13, W_THIN = 2;
  const cursor = document.createElement('div');
  cursor.className = 'cur';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<canvas class="cur-trail"></canvas><div class="cur-head"><span class="cur-disc"></span><svg class="icon cur-ico"><use href="#external"/></svg></div>';
  document.body.append(cursor);
  root.classList.add('cursor-on');
  const head = cursor.querySelector('.cur-head');
  const canvas = cursor.querySelector('.cur-trail');
  const ctx = canvas.getContext('2d');
  let vw = 0, vh = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    vw = innerWidth; vh = innerHeight;
    canvas.width = vw * dpr; canvas.height = vh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = [];
  };
  let px = 0, py = 0, x = 0, y = 0;
  let size = SIZE.dot, sizeT = SIZE.dot, alpha = 0, alphaT = 0, press = 0, pressT = 0;
  let mode = '', inside = false, raf = 0, last = 0, pts = [], width = W_WIDE, painted = false;

  function frame(now) {
    raf = 0;
    const dt = clamp((now - last) / 1000, 0.001, 0.1);
    last = now;
    size += (sizeT - size) * ease(dt, 0.075);
    alpha += (alphaT - alpha) * ease(dt, 0.08);
    press += (pressT - press) * ease(dt, 0.05);
    const follow = ease(dt, 0.055);
    x += (px - x) * follow;
    y += (py - y) * follow;
    const grown = clamp((size - SIZE.dot) / (MAX - SIZE.dot), 0, 1);
    head.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(size / MAX * (1 - 0.16 * press)).toFixed(4)})`;
    head.style.opacity = alpha.toFixed(3);

    const tail = pts[pts.length - 1];
    if (inside && mode !== 'hide' && (!tail || (x - tail.x) ** 2 + (y - tail.y) ** 2 >= 0.1)) pts.push({ x, y, t: now });
    while (pts.length && now - pts[0].t >= TRAIL_MS) pts.shift();
    if (pts.length > 2 || painted) {
      ctx.clearRect(0, 0, vw, vh);
      painted = false;
      if (pts.length > 2) {
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(255,255,255,.6)';
        ctx.shadowBlur = 18;
        const strength = alpha * (1 - 0.6 * grown);
        for (let i = 1; i < pts.length - 1; i++) {
          const a = pts[i - 1], b = pts[i], c = pts[i + 1];
          const fade = (1 - (now - b.t) / TRAIL_MS) ** 2 * strength;
          if (fade <= 0.005) continue;
          const speed = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, b.t - a.t);
          width += (W_WIDE - clamp((speed - 0.08) / 2.7, 0, 1) * (W_WIDE - W_THIN) - width) * 0.5;
          ctx.beginPath();
          ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
          ctx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2);
          ctx.lineWidth = width;
          ctx.strokeStyle = `rgba(255,255,255,${fade.toFixed(3)})`;
          ctx.stroke();
          painted = true;
        }
      }
      canvas.style.visibility = painted ? 'visible' : 'hidden';
    }
    const resting = !pts.length && !painted && Math.abs(px - x) + Math.abs(py - y) < 0.1 && Math.abs(sizeT - size) < 0.1 && Math.abs(alphaT - alpha) < 0.005 && Math.abs(pressT - press) < 0.005;
    if (!resting) raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const jump = () => { x = px; y = py; pts = []; };

  function modeFor(el) {
    if (!(el instanceof Element)) return 'dot';
    if (el.closest('dialog')) return 'hide';
    const target = el.closest('[data-cursor], input, textarea, select, iframe, a[href], button, [role="button"], summary, label');
    if (!target) return 'dot';
    if (target.dataset.cursor in SIZE) return target.dataset.cursor;
    return target.matches('input, textarea, select, iframe') ? 'hide' : 'lens';
  }
  function setMode(next) {
    if (next === mode) return;
    mode = next;
    cursor.dataset.mode = next;
    root.classList.toggle('cursor-solo', next === 'lens' || next === 'arrow');
    sizeT = SIZE[next];
    alphaT = inside && next !== 'hide' ? 1 : 0;
    run();
  }
  addEventListener('mousemove', e => {
    px = e.clientX; py = e.clientY;
    if (!inside || alpha < 0.02) jump();
    inside = true;
    setMode(modeFor(e.target));
    alphaT = mode === 'hide' ? 0 : 1;
    run();
  }, { passive: true });
  let scrollQueued = false;
  addEventListener('scroll', () => {
    if (scrollQueued || !inside) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; setMode(modeFor(document.elementFromPoint(px, py))); });
  }, { passive: true });
  addEventListener('mousedown', () => { pressT = 1; run(); }, { passive: true });
  addEventListener('mouseup', () => { pressT = 0; run(); }, { passive: true });
  const leave = () => { inside = false; alphaT = 0; root.classList.remove('cursor-solo'); mode = ''; run(); };
  root.addEventListener('mouseleave', leave, { passive: true });
  addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  addEventListener('resize', resize, { passive: true });
  resize();
})();
