import { CODES, TABLE_4B5B } from './codes.js';
import { drawBoard } from './board.js';

const $ = (id) => document.getElementById(id);
const randomBit = () => Math.round(Math.random());
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const is4b5b = (code) => code.name === '4B/5B';
// Show every code with two columns per bit, so the grid does not give it away.
const widen = (code, signal) => (code.perBit === 1 ? signal.flatMap((v) => [v, v]) : signal);
let task;
let mode = 'draw';

$('pool').innerHTML = CODES.map((c, i) =>
  `<label><input type="checkbox" value="${i}" checked> ${c.name}</label>`).join('');

function newTask() {
  const usable = (c) => mode !== 'identify' || !is4b5b(c);
  let pool = [...document.querySelectorAll('#pool input:checked')].map((el) => CODES[el.value]).filter(usable);
  if (!pool.length) pool = CODES.filter(usable);
  if (pool.length > 1 && task) pool = pool.filter((c) => c !== task.code);
  const code = pickOne(pool);
  const bits = Array.from({ length: code.length ?? 10 }, randomBit);
  const prev = code.usesPrev ? randomBit() : 0;
  const solution = code.encode(bits, prev);
  task = { mode, code, bits, prev, solution };
  reset();
}

function reset() {
  const { mode, code, bits, prev, solution } = task;
  task.answer = mode === 'draw' ? solution.map(() => null) : mode === 'read' ? bits.map(() => null) : null;
  task.checked = false;
  task.view = 'both';
  $('name').textContent = mode === 'identify' ? 'Which line code is this?' : code.name;
  $('bits').textContent = mode === 'read' ? '?' : bits.join('').match(/.{1,4}/g).join(' ');
  $('hint').textContent = mode !== 'identify' ? code.hint ?? '' : '';
  $('table').innerHTML = is4b5b(code) ? fourBitTable() : '';
  $('result').textContent = '';
  $('info').hidden = true;
  render();
}

function fourBitTable() {
  const row = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  const data = TABLE_4B5B.map((_, i) => i.toString(2).padStart(4, '0'));
  return [0, 8].map((s) => `<table>${row(data.slice(s, s + 8))}${row(TABLE_4B5B.slice(s, s + 8))}</table>`).join('');
}

function render() {
  const { mode, code, bits, prev, answer, solution, checked } = task;
  const identify = mode === 'identify';
  const signal = mode === 'draw' ? answer : identify ? widen(code, solution) : solution;
  const perLabel = identify ? 2 : is4b5b(code) ? 1 : code.perBit;
  const count = signal.length / perLabel;
  drawBoard($('board'), {
    levels: identify ? [1, 0, -1] : code.levels,
    labels: mode === 'read' || is4b5b(code) ? Array.from({ length: count }, (_, i) => i + 1) : bits,
    perLabel,
    signal,
    solution: mode === 'draw' && checked ? solution : null,
    view: task.view,
    prev: code.usesPrev && !identify ? prev : undefined,
    onPick: mode === 'draw' && !checked ? (step, level) => {
      if (task.answer[step] === level) return;
      task.answer[step] = level;
      $('result').textContent = '';
      render();
    } : null,
  });
  $('view').hidden = !(mode === 'draw' && checked);
  $('view').querySelectorAll('button').forEach((button) => {
    button.className = button.value === task.view ? 'selected' : '';
    button.setAttribute('aria-pressed', button.value === task.view);
    button.onclick = () => { task.view = button.value; render(); };
  });
  renderInput();
}

// Bit toggles for "read" mode, code buttons for "identify" mode.
function renderInput() {
  const { mode, answer, bits, checked } = task;
  const box = $('input');
  box.innerHTML = '';
  // In read mode the bit buttons sit exactly under their columns (4B/5B: 4 bits under 5 code bits).
  box.className = mode === 'read' ? 'bit-inputs' : 'actions';
  // 50 = left margin of the grid (48) plus its right edge (2), see board.js.
  const width = (Number($('board').firstElementChild.getAttribute('width')) - 50) / bits.length;
  const add = (text, onclick, className = '') => {
    const button = Object.assign(document.createElement('button'), { textContent: text, onclick, className, disabled: checked });
    if (mode === 'read') button.style.width = `${width}px`;
    box.append(button);
  };
  if (mode === 'read') {
    answer.forEach((bit, i) => add(bit ?? '?', () => {
      answer[i] = bit === 0 ? 1 : 0;
      $('result').textContent = '';
      renderInput();
    }, checked && bit !== bits[i] ? 'wrong' : ''));
  } else if (mode === 'identify') {
    CODES.filter((c) => !is4b5b(c)).forEach((c) => add(c.name, () => {
      task.answer = c;
      $('result').textContent = '';
      renderInput();
    }, answer === c ? 'selected' : ''));
  }
}

// Another code can produce the same picture for these bits; accept it too.
function fits(code) {
  const { bits, solution } = task;
  const target = widen(task.code, solution).join();
  return [0, 1].some((prev) => widen(code, code.encode(bits, prev)).join() === target);
}

function explain(i) {
  const { code, bits, prev, solution } = task;
  if (is4b5b(code)) {
    const codeBit = solution[i] === (i ? solution[i - 1] : prev) ? 0 : 1;
    return `Code bit ${i + 1} = ${codeBit}: ${code.why(codeBit)}.`;
  }
  const n = Math.floor(i / code.perBit);
  const expected = solution.slice(n * code.perBit, (n + 1) * code.perBit).join(' → ');
  return `Bit ${n + 1} = ${bits[n]}: ${code.why(bits[n])}. (${expected})`;
}

$('check').onclick = () => {
  const { mode, code, bits, answer, solution } = task;
  const result = $('result');
  if (answer === null || (Array.isArray(answer) && answer.includes(null))) {
    result.className = 'no';
    result.textContent = mode === 'draw' ? 'Set a level in every column first.'
      : mode === 'read' ? 'Set every bit first.' : 'Choose a code first.';
    return;
  }
  let ok, message = '';
  if (mode === 'identify') {
    ok = fits(answer);
    message = ok ? (answer === code ? '' : `${code.name} also gives this signal.`) : `It is ${code.name}.`;
  } else {
    const expected = mode === 'draw' ? solution : bits;
    const first = expected.findIndex((v, i) => v !== answer[i]);
    ok = first < 0;
    if (!ok) {
      // In read mode the index is a data bit; 4B/5B then has no single-bit rule.
      if (mode === 'draw') message = explain(first);
      else if (is4b5b(code)) message = `First wrong data bit: ${first + 1}. Decode NRZ-M, then look up each 5-bit group.`;
      else message = explain(first * code.perBit);
    }
  }
  task.checked = true;
  result.className = ok ? 'ok' : 'no';
  result.textContent = `${ok ? '✓' : '✗'} ${message}`;
  $('info').innerHTML = `<h2>${code.name}</h2><p>${code.rule}</p><p class="muted">${code.facts}</p>`;
  $('info').hidden = false;
  render();
};

$('clear').onclick = reset;
$('next').onclick = newTask;
function setMode(value) {
  mode = value;
  $('mode').querySelectorAll('button').forEach((button) => {
    button.className = button.value === mode ? 'selected' : '';
    button.setAttribute('aria-pressed', button.value === mode);
  });
  newTask();
}
$('mode').querySelectorAll('button').forEach((button) => {
  button.onclick = () => setMode(button.value);
});

setMode('draw');
