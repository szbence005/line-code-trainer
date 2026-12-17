import test from 'node:test';
import assert from 'node:assert/strict';
import { CODES } from '../public/js/codes.js';

const bits = [...'10110001101'].map(Number);
const run = (name, prev) => CODES.find((c) => c.name.startsWith(name)).encode(bits, prev).join('');

test('matches the lecture examples', () => {
  assert.equal(run('NRZ-M', 1), '00100001001');
  assert.equal(run('NRZ-S', 0), '01110100011');
});

test('bi-phase codes keep their guaranteed transition', () => {
  for (const prev of [0, 1]) {
    for (const name of ['Bi-Phase-M', 'Bi-Phase-S']) {
      const s = run(name, prev);
      for (let i = 0; i < bits.length; i++) assert.notEqual(s[2 * i], i ? s[2 * i - 1] : String(prev));
    }
    for (const name of ['DBi-Phase-M', 'DBi-Phase-S']) {
      const s = run(name, prev);
      for (let i = 0; i < bits.length; i++) assert.notEqual(s[2 * i], s[2 * i + 1]);
    }
  }
});

test('4B/5B example from the handout', () => {
  const code = CODES.find((c) => c.name === '4B/5B');
  // code bits 10111 01001, sent with NRZ-M, starting high
  assert.equal(code.encode([...'10110001'].map(Number), 1).join(''), '0010110001');
});
