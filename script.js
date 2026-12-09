'use strict';

/* ---------- Utilidades ---------- */
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const conv = (n, map) => String(n).split('').map(d => map[d]).join('');
const sub = n => conv(n, SUB);
const sup = n => conv(n, SUP);
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = arr => arr[rnd(0, arr.length - 1)];
const fmt = n => String(n).replace('.', ',');
const $ = id => document.getElementById(id);

function shuffle(arr) {
  const r = [...arr];
  for (let i = r.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/* Acepta: 3/2, 1.5, 1,5, 6, etc. */
function parseNumber(text) {
  const s = text.trim().replace(/\s+/g, '').replace(/,/g, '.');
  const re = /^-?\d+(\.\d+)?$/;
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length === 2 && re.test(parts[0]) && re.test(parts[1]) && Number(parts[1]) !== 0) {
      return Number(parts[0]) / Number(parts[1]);
    }
    return NaN;
  }
  return re.test(s) ? Number(s) : NaN;
}

const num = o => ({ kind: 'num', labels: [null], fraction: false, ...o });

/* ---------- Generadores de preguntas ---------- */
const TOPIC_NAMES = {
  logpot: 'Logaritmos y potencias',
  seq: 'Secuencias',
  ondas: 'Ondas',
  mult: 'Multiplicaciones'
};

// base → exponente máximo para logaritmos enteros (log₂(64) = 6 sí sale)
const LOG_MAX = { 2: 6, 3: 4, 4: 3, 5: 3, 10: 3 };

// Logaritmos con respuesta fraccionaria sencilla
const LOG_FRAC = [
  { b: 4, x: 2, a: '1/2' }, { b: 4, x: 8, a: '3/2' }, { b: 4, x: 32, a: '5/2' },
  { b: 9, x: 3, a: '1/2' }, { b: 9, x: 27, a: '3/2' },
  { b: 16, x: 4, a: '1/2' }, { b: 25, x: 5, a: '1/2' }
];

function genLog() {
  if (Math.random() < 0.28) {
    const f = pick(LOG_FRAC);
    const [n, d] = f.a.split('/').map(Number);
    const value = n / d;
    return num({
      topic: TOPIC_NAMES.logpot,
      key: `log${f.b}_${f.x}`,
      text: `¿Cuánto es log${sub(f.b)}(${f.x})?`,
      answers: [value],
      shows: [`${f.a} (= ${fmt(value)})`],
      fraction: true,
      explain: `${f.b} elevado a ${f.a} es ${f.x}, así que log${sub(f.b)}(${f.x}) = ${f.a}.`
    });
  }
  const b = pick(Object.keys(LOG_MAX).map(Number));
  const k = rnd(1, LOG_MAX[b]);
  const x = b ** k;
  return num({
    topic: TOPIC_NAMES.logpot,
    key: `log${b}_${x}`,
    text: `¿Cuánto es log${sub(b)}(${x})?`,
    answers: [k],
    explain: `${b}${sup(k)} = ${x}, así que log${sub(b)}(${x}) = ${k}.`
  });
}

function genPow() {
  const b = rnd(2, 10);
  const max = (b <= 5 || b === 10) ? 4 : 3; // siempre dentro de 1–4 y calculable de cabeza
  const e = rnd(1, max);
  const v = b ** e;
  return num({
    topic: TOPIC_NAMES.logpot,
    key: `pow${b}_${e}`,
    text: `¿Cuánto es ${b}${sup(e)}?`,
    answers: [v],
    explain: e === 1 ? `${b}¹ = ${b}.` : `${b}${sup(e)} = ${Array(e).fill(b).join(' × ')} = ${v}.`
  });
}

function genSeq() {
  const start = rnd(30, 110);
  const step = rnd(5, 9);
  const n = rnd(2, 3);
  const answers = [];
  const steps = [];
  let cur = start;
  for (let i = 0; i < n; i++) {
    const prev = cur;
    cur += step;
    answers.push(cur);
    steps.push(`${prev} + ${step} = ${cur}`);
  }
  return num({
    topic: TOPIC_NAMES.seq,
    key: `seq${start}_${step}_${n}`,
    text: `Empieza en ${start}. Suma ${step} cada vez. Escribe los próximos ${n} números.`,
    labels: ['1.º', '2.º', '3.º'].slice(0, n),
    answers,
    explain: steps.join('; ') + '.'
  });
}

function genMul() {
  const t = rnd(1, 3);
  let a, b;
  if (t === 1) { a = rnd(6, 12); b = rnd(6, 12); }
  else if (t === 2) { a = rnd(12, 45); b = rnd(3, 9); }
  else { a = rnd(11, 25); b = rnd(11, 15); }
  if (Math.random() < 0.5) { const tmp = a; a = b; b = tmp; }
  const big = Math.max(a, b), small = Math.min(a, b);
  const p1 = Math.floor(big / 10) * 10 * small;
  const p2 = (big % 10) * small;
  const explain = (big < 10 || p2 === 0)
    ? `${a} × ${b} = ${a * b}.`
    : `${a} × ${b}: ${big} × ${small} = ${p1} + ${p2} = ${a * b}.`;
  return num({
    topic: TOPIC_NAMES.mult,
    key: `mul${a}x${b}`,
    text: `${a} × ${b}`,
    answers: [a * b],
    explain
  });
}

/* Banco fijo de ondas: ok = correcta, bad = distractores, why = explicación de una línea */
const WAVES = [
  { q: '¿Qué es la elongación en una onda?', ok: 'La distancia de un punto a su posición de equilibrio en un instante dado', bad: ['La distancia entre dos crestas consecutivas', 'El tiempo que tarda una oscilación completa', 'El número de oscilaciones por segundo'], why: 'La elongación mide cuánto se aleja un punto de su posición de equilibrio.' },
  { q: '¿Cómo se llama el punto más alto de una onda?', ok: 'Cresta', bad: ['Valle', 'Período', 'Longitud de onda'], why: 'La cresta es el punto de máxima elongación positiva.' },
  { q: '¿Cómo se llama el punto más bajo de una onda?', ok: 'Valle', bad: ['Cresta', 'Amplitud', 'Frecuencia'], why: 'El valle es el punto de máxima elongación negativa.' },
  { q: 'La elongación máxima medida desde la posición de equilibrio se llama…', ok: 'Amplitud', bad: ['Longitud de onda', 'Período', 'Frecuencia'], why: 'La amplitud es la elongación máxima de la onda.' },
  { q: '¿Cuál es la distancia vertical de una cresta a un valle en una onda sinusoidal?', ok: 'El doble de la amplitud', bad: ['La amplitud', 'La mitad de la amplitud', 'La longitud de onda'], why: 'Va de +A a −A, o sea 2A.' },
  { q: 'Si la amplitud de una onda es 3 cm, ¿cuál es la distancia vertical de cresta a valle?', ok: '6 cm', bad: ['3 cm', '1,5 cm', '9 cm'], why: 'Cresta a valle es 2A = 2 × 3 cm = 6 cm.' },
  { q: '¿Qué es la longitud de onda?', ok: 'La distancia entre dos crestas consecutivas', bad: ['La altura de la cresta', 'El tiempo de una oscilación', 'Las oscilaciones por segundo'], why: 'Es la distancia horizontal que abarca un ciclo completo.' },
  { q: '¿Qué es el período de una onda?', ok: 'El tiempo que tarda en completarse una oscilación', bad: ['La distancia entre dos valles', 'La altura máxima de la onda', 'El número de ondas por metro'], why: 'El período T es el tiempo de un ciclo completo.' },
  { q: '¿Qué mide la frecuencia de una onda?', ok: 'El número de oscilaciones por segundo', bad: ['La distancia entre dos crestas', 'La altura de la cresta', 'El tiempo de una oscilación'], why: 'La frecuencia cuenta cuántos ciclos ocurren en un segundo.' },
  { q: '¿En qué unidad se mide la frecuencia?', ok: 'Hertz (Hz)', bad: ['Metros (m)', 'Segundos (s)', 'Newton (N)'], why: '1 Hz equivale a una oscilación por segundo.' },
  { q: '¿Qué relación hay entre período (T) y frecuencia (f)?', ok: 'T = 1/f', bad: ['T = f', 'T = 2f', 'T = f²'], why: 'Son inversos: a mayor frecuencia, menor período.' },
  { q: 'Si el período es 0,5 s, ¿cuál es la frecuencia?', ok: '2 Hz', bad: ['0,5 Hz', '1 Hz', '4 Hz'], why: 'f = 1/T = 1/0,5 = 2 Hz.' },
  { q: 'Si la frecuencia es 5 Hz, ¿cuál es el período?', ok: '0,2 s', bad: ['5 s', '0,5 s', '2 s'], why: 'T = 1/f = 1/5 = 0,2 s.' },
  { q: '¿Qué funciones matemáticas se usan para representar una onda?', ok: 'Seno y coseno', bad: ['Logaritmo y exponencial', 'Tangente y raíz cuadrada', 'Solo funciones lineales'], why: 'Seno y coseno describen oscilaciones que se repiten.' },
  { q: 'En y = A·sen(ωt), ¿qué representa A?', ok: 'La amplitud', bad: ['El período', 'La frecuencia', 'La longitud de onda'], why: 'A multiplica al seno y fija la elongación máxima.' },
  { q: 'En y = A·sen(ωt), ¿cuánto vale y cuando t = 0?', ok: '0', bad: ['A', '−A', '1'], why: 'sen(0) = 0, por eso la elongación inicial es 0.' },
  { q: 'En y = A·cos(ωt), ¿cuánto vale y cuando t = 0?', ok: 'A', bad: ['0', '−A', 'A/2'], why: 'cos(0) = 1, por eso empieza en la cresta.' }
];

function genWave() {
  const i = rnd(0, WAVES.length - 1);
  const w = WAVES[i];
  return {
    kind: 'mc',
    topic: TOPIC_NAMES.ondas,
    key: `wave${i}`,
    text: w.q,
    choices: shuffle([w.ok, ...w.bad]),
    correct: w.ok,
    explain: w.why
  };
}

const GENERATORS = {
  logpot: () => (Math.random() < 0.4 ? genPow() : genLog()),
  seq: genSeq,
  ondas: genWave,
  mult: genMul
};

/* ---------- Estado ---------- */
const state = {
  topic: 'mixto', mode: 'libre', screen: 'setup', phase: 'answer',
  q: null, ok: 0, bad: 0, skip: 0, log: [], lastKey: null,
  deadline: 0, timerId: null, advanceId: null
};

function newQuestion() {
  const topics = state.topic === 'mixto' ? Object.keys(GENERATORS) : [state.topic];
  let q, tries = 0;
  do {
    q = GENERATORS[pick(topics)]();
    tries++;
  } while (q.key === state.lastKey && tries < 40);
  state.lastKey = q.key;
  return q;
}

/* ---------- Pantallas ---------- */
function show(screen) {
  state.screen = screen;
  ['setup', 'game', 'results'].forEach(id => { $(id).hidden = id !== screen; });
}

function updateStats() {
  $('okCount').textContent = `✓ ${state.ok}`;
  $('badCount').textContent = `✗ ${state.bad}`;
  $('skipCount').textContent = `↷ ${state.skip}`;
}

function startGame() {
  clearTimeout(state.advanceId);
  clearInterval(state.timerId);
  Object.assign(state, { ok: 0, bad: 0, skip: 0, log: [], lastKey: null });
  updateStats();
  const reto = state.mode === 'reto';
  $('timer').hidden = !reto;
  $('timebar').hidden = !reto;
  show('game');
  showQuestion();
  if (reto) { // el cronómetro empieza al aparecer la primera pregunta
    state.deadline = Date.now() + 60000;
    tick();
    state.timerId = setInterval(tick, 100);
  }
}

function tick() {
  const left = Math.max(0, state.deadline - Date.now());
  $('timer').textContent = Math.ceil(left / 1000);
  $('timefill').style.width = `${(left / 60000) * 100}%`;
  if (left <= 0) endGame(true);
}

function showQuestion() {
  clearTimeout(state.advanceId);
  const q = newQuestion();
  state.q = q;
  state.phase = 'answer';

  $('topicTag').textContent = q.topic;
  const qEl = $('question');
  qEl.textContent = q.text;
  qEl.classList.toggle('long', q.text.length > 40);

  $('feedback').hidden = true;
  $('next').hidden = true;
  $('skip').hidden = false;
  $('hint').hidden = false;

  const inputsEl = $('inputs');
  const choicesEl = $('choices');
  inputsEl.innerHTML = '';
  choicesEl.innerHTML = '';

  if (q.kind === 'num') {
    inputsEl.hidden = false;
    choicesEl.hidden = true;
    $('submit').hidden = false;
    q.labels.forEach((label, i) => {
      const wrap = document.createElement('label');
      wrap.className = 'field';
      if (label) {
        const span = document.createElement('span');
        span.textContent = label;
        wrap.appendChild(span);
      }
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = q.fraction ? 'text' : 'numeric';
      input.enterKeyHint = i < q.labels.length - 1 ? 'next' : 'done';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.maxLength = 8;
      input.setAttribute('aria-label', label ? `Respuesta ${label}` : 'Tu respuesta');
      wrap.appendChild(input);
      inputsEl.appendChild(wrap);
    });
    inputsEl.querySelector('input').focus();
  } else {
    inputsEl.hidden = true;
    choicesEl.hidden = false;
    $('submit').hidden = true;
    q.choices.forEach((text, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice';
      const k = document.createElement('span');
      k.className = 'k';
      k.textContent = i + 1;
      const t = document.createElement('span');
      t.textContent = text;
      b.append(k, t);
      b.addEventListener('click', () => chooseOption(i));
      choicesEl.appendChild(b);
    });
  }
}

/* ---------- Responder ---------- */
function correctText(q) {
  if (q.kind === 'mc') return q.correct;
  return (q.shows || q.answers.map(fmt)).join(', ');
}

function submitNum() {
  if (state.phase !== 'answer' || state.q.kind !== 'num') return;
  const inputs = [...$('inputs').querySelectorAll('input')];
  const empty = inputs.find(i => !i.value.trim());
  if (empty) {
    empty.classList.remove('shake');
    void empty.offsetWidth;
    empty.classList.add('shake');
    empty.focus();
    return;
  }
  const q = state.q;
  const results = inputs.map((inp, i) => {
    const v = parseNumber(inp.value);
    return !Number.isNaN(v) && Math.abs(v - q.answers[i]) < 1e-9;
  });
  inputs.forEach((inp, i) => {
    inp.disabled = true;
    inp.classList.add(results[i] ? 'ok' : 'bad');
  });
  finishAnswer(results.every(Boolean), inputs.map(i => i.value.trim()).join(', '));
}

function chooseOption(i) {
  if (state.phase !== 'answer' || state.q.kind !== 'mc') return;
  const q = state.q;
  const chosen = q.choices[i];
  [...$('choices').children].forEach((btn, idx) => {
    btn.disabled = true;
    if (q.choices[idx] === q.correct) btn.classList.add('ok');
    else if (idx === i) btn.classList.add('bad');
  });
  finishAnswer(chosen === q.correct, chosen);
}

function finishAnswer(correct, given) {
  state.phase = 'feedback';
  const q = state.q;
  if (correct) state.ok++; else state.bad++;
  state.log.push({ q, given, status: correct ? 'ok' : 'bad' });
  updateStats();

  const fb = $('feedback');
  fb.hidden = false;
  fb.className = `feedback ${correct ? 'ok' : 'bad'}`;
  if (correct) {
    $('fbTitle').textContent = '✓ ¡Correcto!';
    $('fbText').textContent = '';
  } else {
    $('fbTitle').textContent = `✗ Respuesta correcta: ${correctText(q)}`;
    $('fbText').textContent = q.explain;
  }

  $('submit').hidden = true;
  $('skip').hidden = true;
  $('hint').hidden = true;
  $('next').hidden = false;
  if (correct) state.advanceId = setTimeout(nextQuestion, 800);
}

function nextQuestion() {
  clearTimeout(state.advanceId);
  if (state.screen !== 'game' || state.phase !== 'feedback') return;
  showQuestion();
}

function skipQuestion() {
  if (state.phase !== 'answer') return;
  state.skip++;
  state.log.push({ q: state.q, given: null, status: 'skip' });
  updateStats();
  showQuestion();
}

/* ---------- Resultados ---------- */
function endGame(timeUp) {
  if (state.screen !== 'game') return;
  clearInterval(state.timerId);
  clearTimeout(state.advanceId);
  show('results');
  $('resTitle').textContent = timeUp ? '¡Tiempo!' : 'Resultados';
  $('resOk').textContent = state.ok;
  $('resBad').textContent = state.bad;
  $('resSkip').textContent = state.skip;

  const answered = state.ok + state.bad;
  $('resLine').textContent = answered
    ? `Acertaste ${Math.round((state.ok / answered) * 100)} % de las preguntas que respondiste.`
    : 'No respondiste ninguna pregunta esta vez.';

  const toReview = state.log.filter(e => e.status !== 'ok');
  $('reviewBtn').hidden = toReview.length === 0;
  $('reviewBtn').textContent = `Revisar mis errores (${toReview.length})`;
  $('review').hidden = true;

  const list = $('reviewList');
  list.innerHTML = '';
  toReview.forEach(e => {
    const li = document.createElement('li');
    const tag = document.createElement('div');
    tag.className = `tagline ${e.status}`;
    tag.textContent = e.status === 'bad' ? 'Error' : 'Saltada';
    const q = document.createElement('div');
    q.className = 'q';
    q.textContent = e.q.text;
    li.append(tag, q);
    if (e.status === 'bad') {
      const mine = document.createElement('p');
      mine.textContent = `Tu respuesta: ${e.given || '—'}`;
      li.appendChild(mine);
    }
    const right = document.createElement('p');
    right.textContent = `Correcta: ${correctText(e.q)}`;
    const why = document.createElement('p');
    why.textContent = e.q.explain;
    li.append(right, why);
    list.appendChild(li);
  });
}

/* ---------- Eventos ---------- */
document.querySelectorAll('.chips').forEach(group => {
  group.addEventListener('click', ev => {
    const chip = ev.target.closest('.chip');
    if (!chip) return;
    group.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(c === chip)));
    if (group.id === 'topics') state.topic = chip.dataset.value;
    else state.mode = chip.dataset.value;
  });
});

$('start').addEventListener('click', startGame);
$('submit').addEventListener('click', submitNum);
$('skip').addEventListener('click', skipQuestion);
$('next').addEventListener('click', nextQuestion);
$('finish').addEventListener('click', () => endGame(false));
$('again').addEventListener('click', startGame);
$('change').addEventListener('click', () => { show('setup'); });
$('reviewBtn').addEventListener('click', () => {
  const r = $('review');
  r.hidden = !r.hidden;
  if (!r.hidden) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.addEventListener('keydown', e => {
  if (state.screen !== 'game' || e.repeat) return;

  if (e.key === 'Enter') {
    if (state.phase === 'feedback') {
      e.preventDefault();
      nextQuestion();
    } else if (state.q.kind === 'num' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      const inputs = [...$('inputs').querySelectorAll('input')];
      const idx = inputs.indexOf(e.target);
      if (idx >= 0 && idx < inputs.length - 1) inputs[idx + 1].focus();
      else submitNum();
    }
  } else if (state.phase === 'answer' && state.q.kind === 'mc' && /^[1-4]$/.test(e.key)) {
    chooseOption(Number(e.key) - 1);
  }
});
