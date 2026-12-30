/* npm run check: no dependencies, finishes in about a second.
   1. JavaScript syntax  2. links, anchors, assets and duplicate ids  3. the lab and walkthrough rules */
const { execFile } = require('node:child_process');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const dist = path.resolve(__dirname, '../dist');
const files = fs.readdirSync(dist, { recursive: true }).map(f => path.join(dist, f)).filter(f => fs.statSync(f).isFile());
const show = f => path.relative(dist, f).replaceAll('\\', '/');
const problems = [];

/* 1. Syntax */
const syntax = Promise.all(files.filter(f => f.endsWith('.js')).map(f => new Promise(done => {
  execFile(process.execPath, ['--check', f], (error, _out, stderr) => { if (error) problems.push(`${show(f)}: ${stderr.trim()}`); done(); });
})));

/* 2. Pages */
const pages = files.filter(f => f.endsWith('.html'));
const idsOf = html => [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const icons = new Set(idsOf(fs.readFileSync(path.join(dist, 'icons.svg'), 'utf8')));
const resolve = (from, url) => {
  let target = path.resolve(url.startsWith('/') ? dist : path.dirname(from), '.' + (url.startsWith('/') ? url : '/' + url));
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
  return target;
};
for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  const ids = idsOf(html);
  new Set(ids.filter((id, i) => ids.indexOf(id) !== i)).forEach(id => problems.push(`${show(page)}: duplicate id "${id}"`));
  if ((html.match(/<h1[\s>]/g) || []).length > 1) problems.push(`${show(page)}: more than one h1`);
  if (/\b(TODO|TBD|FIXME|lorem ipsum)\b/i.test(html)) problems.push(`${show(page)}: placeholder text`);
  for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(url)) continue;
    const [file, hash] = url.split('#');
    const target = file ? resolve(page, file) : page;
    if (!fs.existsSync(target)) { problems.push(`${show(page)}: ${url} does not exist`); continue; }
    if (!hash) continue;
    const known = target.endsWith('icons.svg') ? icons : new Set(idsOf(fs.readFileSync(target, 'utf8')));
    if (!known.has(hash)) problems.push(`${show(page)}: ${url} has no matching id`);
  }
  for (const [, key] of html.matchAll(/data-doc="([^"]+)"/g)) if (!ids.includes(`doc-${key}`)) problems.push(`${show(page)}: no template for data-doc="${key}"`);
}

/* 3. Rules */
const test = (name, fn) => { try { fn(); } catch (error) { problems.push(`${name}: ${error.message}`); } };
const { LAB_ROWS, LAB_DEFAULTS, LAB_MIN, LAB_MAX, simulate, sweep } = require(path.join(dist, 'lab/lab-model.js'));
const at = (threshold, extra) => simulate({ ...LAB_DEFAULTS, threshold, ...extra });
test('lab: 60 distinct answers, and a wrong one always has a different correct label', () => {
  assert.equal(new Set(LAB_ROWS.map(r => r.text)).size, 60);
  LAB_ROWS.forEach(r => assert.equal(r.wrong, r.correct !== r.suggested));
});
test('lab: every answer is accepted or reviewed, never both', () => {
  for (let t = LAB_MIN; t <= LAB_MAX; t++) for (const reviewMulti of [true, false]) {
    const r = at(t, { reviewMulti });
    assert.equal(r.accepted.length + r.review.length, 60);
    assert.equal(r.missed.length + r.caught.length, LAB_ROWS.filter(x => x.wrong).length);
  }
});
test('lab: a higher threshold never means less review or more mistakes', () => {
  const { points } = sweep(LAB_DEFAULTS);
  points.slice(1).forEach((p, i) => assert(p.review >= points[i].review && p.missed <= points[i].missed));
});
test('lab: the ends accept everything and review everything', () => {
  assert.equal(at(LAB_MIN).accepted.length, 60);
  assert.equal(at(LAB_MAX).review.length, 60);
});
test('lab: minutes add up', () => {
  const r = at(80);
  assert.equal(r.totalMinutes, r.review.length * 20 / 60 + r.missed.length * 5);
});
test('lab: the page’s claim holds, reviewing multi-reason answers beats any threshold alone', () => {
  assert(sweep({ ...LAB_DEFAULTS, reviewMulti: true }).best.totalMinutes < sweep(LAB_DEFAULTS).best.totalMinutes);
});

const { SURVEY, visibleQuestions, checkAnswer, submitSurvey } = require(path.join(dist, 'work/focused-question-view/survey-model.js'));
const pathOf = answers => visibleQuestions(answers).map(q => q.id).join(' ');
test('survey: branches', () => {
  assert.equal(pathOf({}), 'mode change comment');
  assert.equal(pathOf({ mode: 'bus' }), 'mode wait days change comment');
  assert.equal(pathOf({ mode: 'bus', wait: 'long' }), 'mode wait cause days change comment');
  assert.equal(pathOf({ mode: 'car', wait: 'long' }), 'mode parking days change comment');
});
test('survey: hidden answers are held back and never block submission', () => {
  const r = submitSurvey({ mode: 'home', wait: 'long', days: '99', change: 'no' });
  assert.deepEqual([r.ok, r.sent, r.heldBack], [true, ['mode', 'change'], ['wait', 'days']]);
});
test('survey: submission finds the first missing answer on the path', () => {
  const r = submitSurvey({ mode: 'bus', wait: 'long', change: 'no' });
  assert.deepEqual([r.ok, r.firstInvalid, Object.keys(r.errors)], [false, 'cause', ['cause', 'days']]);
});
test('survey: number range', () => {
  const days = SURVEY.find(q => q.id === 'days');
  ['1', '7'].forEach(v => assert.equal(checkAnswer(days, v), ''));
  ['0', '8', '2.5', 'two', ' '].forEach(v => assert.notEqual(checkAnswer(days, v), ''));
});

syntax.then(() => {
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; return; }
  console.log(`Passed: ${files.filter(f => f.endsWith('.js')).length} scripts, ${pages.length} pages, lab and survey rules.`);
});
