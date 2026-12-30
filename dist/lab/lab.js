/* Decision Lab interface. Data and arithmetic are in lab-model.js. */
(() => {
  const app = document.querySelector('#lab-app');
  if (!app) return;
  const $ = selector => app.querySelector(selector);
  const input = { threshold: $('#lab-threshold'), reviewSeconds: $('#lab-review'), fixMinutes: $('#lab-fix'), reviewMulti: $('#lab-multi') };
  const out = name => $(`[data-out="${name}"]`);
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const minutes = n => `${Number(n.toFixed(1))} min`;
  let filter = 'missed';
  let last;

  const settings = () => ({ threshold: +input.threshold.value, reviewSeconds: +input.reviewSeconds.value, fixMinutes: +input.fixMinutes.value, reviewMulti: input.reviewMulti.checked });

  function cells(row, values, heading = true) {
    values.forEach((value, i) => {
      const cell = document.createElement(i === 0 && heading ? 'th' : 'td');
      if (i === 0 && heading) cell.scope = 'row';
      cell.append(value);
      row.append(cell);
    });
    return row;
  }
  const tr = () => document.createElement('tr');

  /* Step charts, drawn at the real pixel width so the labels stay readable on a phone. */
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (name, attrs, text) => {
    const el = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const CHARTS = {
    review: { max: 60, ticks: [0, 20, 40, 60], unit: n => `${n} to review` },
    missed: { max: 15, ticks: [0, 5, 10, 15], unit: n => plural(n, 'mistake') },
  };
  function drawChart(key) {
    const box = $(`[data-chart="${key}"]`);
    const { max, ticks, unit } = CHARTS[key];
    const w = Math.max(240, box.clientWidth), h = 200, left = 30, right = 14, top = 26, bottom = 30;
    const x = t => left + (t - LAB_MIN) / (LAB_MAX - LAB_MIN) * (w - left - right);
    const y = v => top + (1 - v / max) * (h - top - bottom);
    const { points } = last.sweep;
    const now = points.find(p => p.threshold === last.s.threshold);
    const svg = svgEl('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': `${unit(now[key])} at a threshold of ${now.threshold}%. ${unit(points[0][key])} at ${LAB_MIN}%, ${unit(points[points.length - 1][key])} at ${LAB_MAX}%.` });
    ticks.forEach(t => svg.append(svgEl('line', { class: 'grid', x1: left, x2: w - right, y1: y(t), y2: y(t) }), svgEl('text', { x: left - 8, y: y(t) + 4, 'text-anchor': 'end' }, t)));
    [50, 60, 70, 80, 90, 100].forEach(t => svg.append(svgEl('text', { x: x(t), y: h - 8, 'text-anchor': t === 100 ? 'end' : 'middle', dx: t === 100 ? 8 : 0 }, `${t}%`)));
    const path = points.map((p, i) => i ? `H${x(p.threshold)}V${y(p[key])}` : `M${x(p.threshold)} ${y(p[key])}`).join('');
    svg.append(svgEl('path', { class: 'area', d: `${path}V${y(0)}H${x(LAB_MIN)}Z` }), svgEl('path', { class: 'line', d: path }));
    svg.append(svgEl('line', { class: 'now', x1: x(now.threshold), x2: x(now.threshold), y1: top, y2: y(0) }), svgEl('circle', { class: 'dot', cx: x(now.threshold), cy: y(now[key]), r: 6 }));
    /* The label sits above the plot, on the threshold line, so it never covers the data. */
    const anchor = now.threshold > 85 ? 'end' : now.threshold < 65 ? 'start' : 'middle';
    svg.append(svgEl('text', { class: 'value', x: x(now.threshold), y: 14, 'text-anchor': anchor }, unit(now[key])));
    const hover = svgEl('line', { class: 'hover', y1: top, y2: y(0), visibility: 'hidden' });
    svg.append(hover);
    const tip = document.createElement('div');
    tip.className = 'lab-tip';
    tip.hidden = true;
    box.replaceChildren(svg, tip);
    svg.addEventListener('pointermove', event => {
      const px = event.clientX - svg.getBoundingClientRect().left;
      const t = Math.min(LAB_MAX, Math.max(LAB_MIN, Math.round(LAB_MIN + (px - left) / (w - left - right) * (LAB_MAX - LAB_MIN))));
      const p = points[t - LAB_MIN];
      hover.setAttribute('x1', x(t)); hover.setAttribute('x2', x(t)); hover.setAttribute('visibility', 'visible');
      tip.hidden = false;
      const strong = document.createElement('strong');
      strong.textContent = unit(p[key]);
      tip.replaceChildren(strong, ` at ${t}%`);
      tip.style.left = `${Math.min(w - tip.offsetWidth, Math.max(0, x(t) - tip.offsetWidth / 2))}px`;
    });
    svg.addEventListener('pointerleave', () => { hover.setAttribute('visibility', 'hidden'); tip.hidden = true; });
  }

  function drawRows() {
    const { r } = last;
    const rows = filter === 'all' ? LAB_ROWS : r[filter];
    const body = $('#lab-rows');
    body.replaceChildren(...rows.map(item => {
      const accepted = r.accepted.includes(item);
      const status = document.createElement('span');
      status.className = 'lab-status';
      status.dataset.status = accepted ? (item.wrong ? 'missed' : 'accepted') : 'review';
      status.textContent = accepted ? (item.wrong ? `Accepted, but wrong. Should be ${item.correct}` : 'Accepted') : item.wrong ? `Reviewed and changed to ${item.correct}` : 'Reviewed, no change needed';
      return cells(tr(), [item.text, item.suggested, `${item.confidence}%`, status]);
    }));
    if (!rows.length) {
      const cell = document.createElement('td');
      cell.colSpan = 4;
      cell.textContent = filter === 'missed' ? 'No mistakes are accepted with these settings.' : filter === 'review' ? 'Nothing goes to review with these settings.' : 'Nothing is accepted without review with these settings.';
      const row = tr();
      row.append(cell);
      body.append(row);
    }
    app.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  }

  let sayTimer;
  function update() {
    const s = settings();
    const r = simulate(s);
    last = { s, r, sweep: sweep(s) };
    const { best, points } = last.sweep;
    $('#lab-threshold-out').textContent = `${s.threshold}%`;
    $('#lab-review-out').textContent = `${s.reviewSeconds} sec`;
    $('#lab-fix-out').textContent = `${s.fixMinutes} min`;
    input.threshold.setAttribute('aria-valuetext', `${s.threshold}%`);
    input.reviewSeconds.setAttribute('aria-valuetext', `${s.reviewSeconds} seconds`);
    input.fixMinutes.setAttribute('aria-valuetext', plural(s.fixMinutes, 'minute'));

    out('accepted').textContent = r.accepted.length;
    out('accepted-sub').textContent = `of ${r.total} answers`;
    out('review').textContent = minutes(r.reviewMinutes);
    out('review-sub').textContent = `${plural(r.review.length, 'answer')}, ${r.review.length - r.caught.length} already right`;
    out('missed').textContent = r.missed.length;
    out('missed-sub').textContent = `${r.caught.length} more caught in review`;
    out('total').textContent = minutes(r.totalMinutes);
    out('total-sub').textContent = `${minutes(r.reviewMinutes)} review + ${minutes(r.fixTotal)} fixing`;

    const atBest = r.totalMinutes <= best.totalMinutes + 1e-9;
    const text = atBest
      ? `This is the lowest total effort for these assumptions: ${minutes(r.totalMinutes)}, with ${plural(r.missed.length, 'mistake')} accepted.`
      : `With these assumptions, the lowest total effort is ${minutes(best.totalMinutes)} at ${best.threshold}%. You’re at ${minutes(r.totalMinutes)}.`;
    /* Wait for the slider to settle, so a screen reader hears one sentence and not fifty. */
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { out('summary').textContent = text; }, 250);
    $('#lab-best').disabled = atBest;

    drawChart('review');
    drawChart('missed');
    $('#lab-sweep').replaceChildren(...points.filter(p => p.threshold % 5 === 0).map(p => cells(tr(), [`${p.threshold}%`, LAB_ROWS.length - p.review, p.review, p.missed, minutes(p.totalMinutes)])));
    $('#lab-types').replaceChildren(...Object.entries(LAB_TYPES).map(([type, label]) => {
      const count = list => list.filter(x => x.type === type).length;
      return cells(tr(), [label, count(LAB_ROWS), count(r.accepted), count(r.review), count(r.missed)]);
    }));
    drawRows();
  }

  $('#lab-form').addEventListener('input', update);
  $('#lab-form').addEventListener('submit', event => event.preventDefault());
  app.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.preset) { input.threshold.value = button.dataset.preset; update(); }
    if (button.dataset.filter) { filter = button.dataset.filter; drawRows(); }
    if (button.id === 'lab-best') {
      input.threshold.value = last.sweep.best.threshold;
      update();
      input.threshold.focus({ preventScroll: true });
    }
  });
  app.hidden = false;
  update();
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; drawChart('review'); drawChart('missed'); } });
})();
