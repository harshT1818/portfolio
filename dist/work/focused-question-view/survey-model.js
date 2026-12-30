/* The rules behind the walkthrough: which questions are on the path, what is missing, what gets sent.
   No DOM in here, so scripts/check.cjs can test it with Node. The survey is made up. */
const SURVEY = [
  { id: 'mode', title: 'How did you get to work most often last week?', type: 'choice', required: true,
    options: { bus: 'Bus', car: 'My own car or bike', home: 'I worked from home' } },
  { id: 'wait', title: 'How long did you usually wait for the bus?', type: 'choice', required: true,
    showIf: a => a.mode === 'bus', rule: 'Q1 is “Bus”',
    options: { short: 'Under 5 minutes', medium: '5 to 15 minutes', long: 'More than 15 minutes' } },
  { id: 'cause', title: 'What caused the longest wait?', type: 'choice', required: true,
    showIf: a => a.mode === 'bus' && a.wait === 'long', rule: 'Q2 is “More than 15 minutes”',
    options: { traffic: 'Traffic', full: 'The bus was full', missing: 'The bus didn’t come' } },
  { id: 'parking', title: 'Where did you usually park?', type: 'choice', required: true,
    showIf: a => a.mode === 'car', rule: 'Q1 is “My own car or bike”',
    options: { office: 'At the office', street: 'On the street', paid: 'In a paid car park' } },
  { id: 'days', title: 'How many days did you travel to work?', type: 'number', required: true, min: 1, max: 7,
    showIf: a => a.mode === 'bus' || a.mode === 'car', rule: 'Q1 isn’t “I worked from home”' },
  { id: 'change', title: 'Do you expect this to change next month?', type: 'choice', required: true,
    options: { yes: 'Yes', no: 'No', unsure: 'Not sure' } },
  { id: 'comment', title: 'Is there anything you’d like to add?', type: 'text', required: false },
];

const isBlank = value => value === undefined || String(value).trim() === '';
const isVisible = (question, answers) => !question.showIf || question.showIf(answers);
const visibleQuestions = answers => SURVEY.filter(q => isVisible(q, answers));

/* Returns an error message, or '' when the answer is fine. */
function checkAnswer(question, value) {
  if (isBlank(value)) return question.required ? 'This question needs an answer.' : '';
  if (question.type === 'number') {
    const n = Number(value);
    if (!Number.isInteger(n) || n < question.min || n > question.max) return `Enter a whole number from ${question.min} to ${question.max}.`;
  }
  return '';
}

/* Only questions on the current path are checked or sent. Answers on a hidden path are kept aside. */
function submitSurvey(answers) {
  const visible = visibleQuestions(answers);
  const errors = Object.fromEntries(visible.map(q => [q.id, checkAnswer(q, answers[q.id])]).filter(([, message]) => message));
  const firstInvalid = visible.find(q => errors[q.id])?.id || null;
  const sent = visible.filter(q => !isBlank(answers[q.id])).map(q => q.id);
  const heldBack = SURVEY.filter(q => !isVisible(q, answers) && !isBlank(answers[q.id])).map(q => q.id);
  return { ok: !firstInvalid, errors, firstInvalid, sent, heldBack };
}

if (typeof module !== 'undefined') module.exports = { SURVEY, isVisible, visibleQuestions, checkAnswer, submitSurvey };
