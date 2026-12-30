/* Branching survey walkthrough. Rules live in survey-model.js; this file draws them.
   Everything stays in memory: nothing is stored or sent. */
(() => {
  const host = document.querySelector('#walkthrough-app');
  if (!host) return;
  const panel = host.querySelector('[data-question]');
  const steps = host.querySelector('[data-steps]');
  const rows = host.querySelector('[data-rows]');
  const message = host.querySelector('[data-message]');
  const answerText = (q, value) => isBlank(value) ? '' : q.options ? q.options[value] : String(value);
  const number = q => SURVEY.indexOf(q) + 1;
  const byId = id => SURVEY.find(q => q.id === id);
  let state;

  function reset() {
    state = { current: 'mode', answers: {}, seconds: {}, visits: { mode: 1 }, errors: {}, started: false, finished: false };
  }
  const say = text => { message.textContent = text; };
  const tick = task => host.querySelector(`[data-task="${task}"]`).classList.add('is-done');

  function drawSteps() {
    steps.innerHTML = SURVEY.map(q => {
      const open = isVisible(q, state.answers);
      const current = q.id === state.current && !state.finished;
      const status = !open ? 'skipped' : state.errors[q.id] ? 'needs an answer' : isBlank(state.answers[q.id]) ? 'not answered' : 'answered';
      return `<li><button type="button" data-go="${q.id}" data-status="${status}" ${current ? 'aria-current="step"' : ''} ${open && !state.finished ? '' : 'disabled'}><span aria-hidden="true">${number(q)}</span><span class="sr-only">Question ${number(q)}, ${status}</span></button></li>`;
    }).join('');
  }
  function drawRows() {
    rows.innerHTML = SURVEY.map(q => {
      const open = isVisible(q, state.answers);
      const value = answerText(q, state.answers[q.id]);
      const kept = !open && value;
      return `<tr class="${open ? '' : 'is-hidden'}"><th scope="row">Q${number(q)}</th><td>${open ? 'On path' : 'Skipped'}</td><td data-value></td><td data-time="${q.id}">${Math.round(state.seconds[q.id] || 0)}s</td></tr>`.replace('<td data-value></td>', `<td data-value>${kept ? '<em>Kept, won’t be sent</em>' : ''}</td>`);
    }).join('');
    /* Typed text goes in as text, never as markup. */
    rows.querySelectorAll('[data-value]').forEach((cell, i) => {
      const q = SURVEY[i];
      if (isVisible(q, state.answers)) cell.textContent = answerText(q, state.answers[q.id]) || '–';
      else if (!cell.textContent) cell.textContent = '–';
    });
  }
  function field(q) {
    const value = state.answers[q.id];
    const described = state.errors[q.id] ? 'aria-invalid="true" aria-describedby="wt-error"' : '';
    if (q.type === 'choice') return Object.entries(q.options).map(([key, label]) => `<label class="wt-option"><input type="radio" name="wt-${q.id}" value="${key}" ${value === key ? 'checked' : ''} ${described}><span>${label}</span></label>`).join('');
    if (q.type === 'number') return `<input class="wt-input" type="text" inputmode="numeric" maxlength="3" aria-labelledby="wt-title" ${described}>`;
    return `<textarea class="wt-input" rows="3" maxlength="200" aria-labelledby="wt-title" ${described}></textarea>`;
  }
  function drawQuestion(focus) {
    const q = byId(state.current);
    const path = visibleQuestions(state.answers);
    const at = path.indexOf(q);
    const error = state.errors[q.id] || '';
    panel.innerHTML = `<form novalidate><p class="wt-count">Question ${number(q)} · step ${at + 1} of ${path.length} on this path</p>
      <fieldset><legend id="wt-title" tabindex="-1">${q.title}${q.required ? '' : ' <span>(optional)</span>'}</legend>${field(q)}</fieldset>
      <p class="wt-error" id="wt-error">${error}</p>
      <div class="wt-nav"><button class="btn btn-sm" type="button" data-move="-1" ${at === 0 ? 'disabled' : ''}>Previous</button>${at === path.length - 1 ? '<button class="btn btn-sm btn-mint" type="submit">Submit Survey</button>' : '<button class="btn btn-sm btn-blue" type="button" data-move="1">Next</button>'}</div></form>`;
    const input = panel.querySelector('.wt-input');
    if (input) input.value = state.answers[q.id] || '';
    if (focus) (error ? panel.querySelector('input:checked, input, textarea') : panel.querySelector('legend')).focus({ preventScroll: true });
  }
  function draw(focus) { drawQuestion(focus); drawSteps(); drawRows(); }

  function go(id, note) {
    state.current = id;
    state.visits[id] = (state.visits[id] || 0) + 1;
    const q = byId(id);
    const back = state.visits[id] > 1 && !isBlank(state.answers[id]);
    if (back) tick('return');
    say(note || (back ? `Back on Q${number(q)}. The answer is still here, and its time keeps adding up.` : `Q${number(q)} is open. Its timer is running.`));
    draw(true);
  }
  function setAnswer(q, value) {
    const before = visibleQuestions(state.answers);
    state.answers[q.id] = value;
    delete state.errors[q.id];
    const after = visibleQuestions(state.answers);
    const gone = before.filter(x => !after.includes(x));
    const added = after.filter(x => !before.includes(x));
    const names = list => list.map(x => `Q${number(x)}`).join(', ');
    const kept = gone.filter(x => !isBlank(state.answers[x.id]));
    if (kept.length) tick('branch');
    const notes = [];
    if (added.length) notes.push(`${names(added)} joined the path.`);
    if (gone.length) notes.push(`${names(gone)} left the path${kept.length ? `. The answer to ${names(kept)} is kept, but won’t be sent` : ''}.`);
    say(notes.join(' ') || `Q${number(q)} saved.`);
    /* Refresh around the control the person is using, so focus and the caret stay where they are. */
    panel.querySelectorAll('[aria-invalid]').forEach(el => { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); });
    panel.querySelector('#wt-error').textContent = '';
    panel.querySelector('.wt-count').textContent = `Question ${number(q)} · step ${after.indexOf(q) + 1} of ${after.length} on this path`;
    drawSteps(); drawRows();
  }
  function finish(result) {
    state.finished = true;
    const list = ids => ids.map(id => { const li = document.createElement('li'); li.textContent = `Q${number(byId(id))}: ${answerText(byId(id), state.answers[id])}`; return li; });
    panel.innerHTML = '<div class="wt-done"><h3 tabindex="-1">Survey submitted</h3><p>Sent in this example (nothing left your browser):</p><ul data-sent></ul><div data-held hidden><p>Kept back, because the question was skipped:</p><ul></ul></div><button class="btn btn-sm btn-blue" type="button" data-restart>Start Again</button></div>';
    panel.querySelector('[data-sent]').append(...list(result.sent));
    if (result.heldBack.length) { const held = panel.querySelector('[data-held]'); held.hidden = false; held.querySelector('ul').append(...list(result.heldBack)); }
    say('Every required question on the path had a valid answer.');
    drawSteps(); drawRows();
    panel.querySelector('h3').focus({ preventScroll: true });
  }

  host.addEventListener('pointerdown', () => { state.started = true; });
  host.addEventListener('keydown', () => { state.started = true; });
  host.addEventListener('input', event => {
    const q = byId(state.current);
    if (event.target.matches('input, textarea')) setAnswer(q, event.target.value);
  });
  host.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.go) go(button.dataset.go);
    if (button.dataset.move) { const path = visibleQuestions(state.answers); go(path[path.indexOf(byId(state.current)) + Number(button.dataset.move)].id); }
    if ('restart' in button.dataset) { reset(); host.querySelectorAll('[data-task]').forEach(t => t.classList.remove('is-done')); say('Started again.'); draw(true); }
  });
  host.addEventListener('submit', event => {
    event.preventDefault();
    const path = visibleQuestions(state.answers);
    /* Enter in a text box moves on; it only submits from the last question. */
    if (state.current !== path[path.length - 1].id) { go(path[path.indexOf(byId(state.current)) + 1].id); return; }
    const result = submitSurvey(state.answers);
    state.errors = result.errors;
    if (result.ok) { finish(result); return; }
    tick('validate');
    const count = Object.keys(result.errors).length;
    go(result.firstInvalid, `Not submitted. ${count} ${count === 1 ? 'question needs' : 'questions need'} attention, so you’re on the first one.`);
  });
  /* Time belongs to the open question, and only while this tab is in view. */
  setInterval(() => {
    if (!state.started || state.finished || document.hidden) return;
    state.seconds[state.current] = (state.seconds[state.current] || 0) + 1;
    const cell = rows.querySelector(`[data-time="${state.current}"]`);
    if (cell) cell.textContent = `${state.seconds[state.current]}s`;
  }, 1000);

  reset();
  draw(false);
  host.hidden = false;
})();
