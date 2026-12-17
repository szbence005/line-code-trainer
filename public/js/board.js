// SVG grid: one column per signal step, one row per level. Click or drag to draw.
const W = 36, H = 44, LEFT = 48, TOP = 40;

export function drawBoard(root, { levels, labels, perLabel, signal, solution, prev, view = 'both', onPick }) {
  const steps = signal.length;
  const x = (i) => LEFT + i * W;
  const y = (level) => TOP + levels.indexOf(level) * H + H / 2;
  const path = (values) => {
    let d = '', pen = false;
    values.forEach((level, i) => {
      if (level === null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i)} ${y(level)}H${x(i + 1)}`;
      pen = true;
    });
    return d;
  };

  let html = '';
  levels.forEach((level) => {
    html += `<text x="4" y="${y(level) + 4}">${level > 0 && levels.length > 2 ? '+' : ''}${level}</text>`;
    for (let i = 0; i < steps; i++) {
      const bad = solution && level === solution[i] && signal[i] !== solution[i];
      const input = onPick ? `data-step="${i}" data-level="${level}" tabindex="0" role="button" aria-label="step ${i + 1}, level ${level}"` : '';
      html += `<rect class="cell${onPick ? ' input' : ''}${bad ? ' bad' : ''}" x="${x(i)}" y="${y(level) - H / 2}" width="${W}" height="${H}" ${input}/>`;
    }
  });
  labels.forEach((label, i) => {
    html += `<text x="${x((i + 0.5) * perLabel)}" y="24" text-anchor="middle">${label}</text>`;
  });
  for (let i = 0; i <= labels.length; i++) {
    html += `<line class="bit" x1="${x(i * perLabel)}" x2="${x(i * perLabel)}" y1="${TOP}" y2="${TOP + levels.length * H}"/>`;
  }
  // Level before the first bit
  if (prev !== undefined) html += `<path class="prev" d="M${LEFT - 18} ${y(prev)}H${LEFT}"/>`;
  // Without a solution (before checking) the drawing is always shown.
  if (!solution || view !== 'correct') html += `<path class="signal" d="${path(signal)}"/>`;
  if (solution && view !== 'mine') html += `<path class="solution${view === 'both' ? ' faint' : ''}" d="${path(solution)}"/>`;
  root.innerHTML = `<svg width="${x(steps) + 2}" height="${TOP + levels.length * H + 2}">${html}</svg>`;

  const pick = (cell) => {
    if (cell?.dataset.step === undefined || !onPick) return;
    onPick(Number(cell.dataset.step), Number(cell.dataset.level));
  };
  // Assigned as properties on the container, so they survive redraws during a drag.
  root.onpointerdown = (e) => { if (e.button === 0) pick(e.target); };
  root.onpointermove = (e) => { if (e.buttons & 1) pick(document.elementFromPoint(e.clientX, e.clientY)); };
  root.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    const { step, level } = e.target.dataset;
    pick(e.target);
    root.querySelector(`[data-step="${step}"][data-level="${level}"]`)?.focus();
  };
}
