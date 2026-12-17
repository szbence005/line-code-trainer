// Each encoder returns the signal levels, one entry per signal step.
// bits: array of 0/1, prev: level before the first bit (differential codes).

export const TABLE_4B5B = ['11110','01001','10100','10101','01010','01011','01110','01111',
  '10010','10011','10110','10111','11010','11011','11100','11101'];

const flipOn = (value) => (bits, prev) => {
  let level = prev;
  return bits.map((b) => (level = b === value ? 1 - level : level));
};

// Bi-Phase M/S: always toggle at the bit start, mid-bit toggle carries the value.
const biphase = (value) => (bits, prev) => {
  let level = prev;
  return bits.flatMap((b) => {
    const first = (level = 1 - level);
    if (b === value) level = 1 - level;
    return [first, level];
  });
};

// Differential Bi-Phase: always toggle mid-bit, start toggle carries the value.
const diffBiphase = (value) => (bits, prev) => {
  let level = prev;
  return bits.flatMap((b) => {
    if (b === value) level = 1 - level;
    const first = level;
    level = 1 - level;
    return [first, level];
  });
};

const ami = (mark) => (bits) => {
  let polarity = 1;
  return bits.map((b) => {
    if (b !== mark) return 0;
    const out = polarity;
    polarity = -polarity;
    return out;
  });
};

const encode4b5b = (bits, prev) => {
  const groups = bits.join('').match(/.{4}/g);
  const codeBits = [...groups.map((g) => TABLE_4B5B[parseInt(g, 2)]).join('')].map(Number);
  return flipOn(1)(codeBits, prev);
};

const TWO = [1, 0];
const THREE = [1, 0, -1];

export const CODES = [
  { name: 'NRZ-L', levels: TWO, perBit: 1, encode: (bits) => [...bits],
    rule: '1 is a high level, 0 is a low level, for the whole bit.',
    facts: '2 levels, 1 step per bit (100 %). Not self-clocking, not differential.' },
  { name: 'NRZ-M', levels: TWO, perBit: 1, usesPrev: true, encode: flipOn(1),
    rule: 'The level changes at the start of a 1. A 0 keeps the level.',
    facts: '100 %. Differential. Long runs of 0 lose the clock. Called NRZI in FDDI and 100BASE-FX.' },
  { name: 'NRZ-S', levels: TWO, perBit: 1, usesPrev: true, encode: flipOn(0),
    rule: 'The level changes at the start of a 0. A 1 keeps the level.',
    facts: '100 %. Differential. Long runs of 1 lose the clock. Called NRZI in USB.' },
  { name: 'Bi-Phase-L (Manchester)', levels: TWO, perBit: 2,
    encode: (bits) => bits.flatMap((b) => (b ? [1, 0] : [0, 1])),
    rule: 'Always a transition mid-bit: 1 falls (high to low), 0 rises.',
    facts: '50 %. Self-clocking, not differential. IEEE 802.3 (Ethernet) uses the opposite definition.' },
  { name: 'Bi-Phase-M', levels: TWO, perBit: 2, usesPrev: true, encode: biphase(1),
    rule: 'Transition at every bit start; a 1 adds a transition mid-bit.',
    facts: '50 %. Self-clocking, differential. Known as BMC in AES3 and S/PDIF.' },
  { name: 'Bi-Phase-S', levels: TWO, perBit: 2, usesPrev: true, encode: biphase(0),
    rule: 'Transition at every bit start; a 0 adds a transition mid-bit.',
    facts: '50 %. Self-clocking, differential. Known as FM0 in RFID.' },
  { name: 'DBi-Phase-M (Diff. Manchester)', levels: TWO, perBit: 2, usesPrev: true, encode: diffBiphase(0),
    rule: 'Always a transition mid-bit; a 0 adds a transition at the bit start.',
    facts: '50 %. Self-clocking, differential. Used in Token Ring (IEEE 802.5).' },
  { name: 'DBi-Phase-S', levels: TWO, perBit: 2, usesPrev: true, encode: diffBiphase(1),
    rule: 'Always a transition mid-bit; a 1 adds a transition at the bit start.',
    facts: '50 %. Self-clocking, differential. The second definition of Diff. Manchester.' },
  { name: 'RZ', levels: THREE, perBit: 2, encode: (bits) => bits.flatMap((b) => [b ? 1 : -1, 0]),
    rule: '1 is a positive pulse, 0 a negative pulse in the first half; then zero.',
    facts: '3 levels, 50 %. Self-clocking.' },
  { name: 'AMI', levels: THREE, perBit: 1, encode: ami(1), hint: 'First pulse: +',
    rule: '0 is zero level. 1 is a full-bit pulse, alternating positive and negative.',
    facts: '3 levels, 100 %. Long runs of 0 lose the clock. Used on T1 and E1.' },
  { name: 'mod. AMI', levels: THREE, perBit: 1, encode: ami(0), hint: 'First pulse: +',
    rule: '1 is zero level. 0 is a full-bit pulse, alternating positive and negative.',
    facts: '3 levels, 100 %. Long runs of 1 lose the clock. Called pseudoternary on the ISDN S0 bus.' },
  { name: '4B/5B', levels: TWO, perBit: 1.25, usesPrev: true, length: 8, encode: encode4b5b,
    hint: '4B → 5B → NRZ-M',
    rule: 'Each 4 data bits become a 5-bit code group, transmitted with NRZ-M (change on 1).',
    facts: '4 bits in 5 steps (80 %). NRZ-M underneath guarantees enough transitions.' },
];

// What a bit with value b does, used to explain the first wrong bit.
const change = (yes) => (yes ? 'change the level at the bit start' : 'keep the previous level');
const WHY = {
  'NRZ-L': (b) => `use the ${b ? 'high' : 'low'} level`,
  'NRZ-M': (b) => change(b === 1),
  'NRZ-S': (b) => change(b === 0),
  'Bi-Phase-L (Manchester)': (b) => (b ? 'fall (high to low) mid-bit' : 'rise (low to high) mid-bit'),
  'Bi-Phase-M': (b) => `change at the bit start${b ? ' and again mid-bit' : ', not mid-bit'}`,
  'Bi-Phase-S': (b) => `change at the bit start${b ? ', not mid-bit' : ' and again mid-bit'}`,
  'DBi-Phase-M (Diff. Manchester)': (b) => `change mid-bit${b ? ', not at the bit start' : ' and also at the bit start'}`,
  'DBi-Phase-S': (b) => `change mid-bit${b ? ' and also at the bit start' : ', not at the bit start'}`,
  RZ: (b) => `${b ? 'positive' : 'negative'} pulse in the first half, then zero`,
  AMI: (b) => (b ? 'full pulse with the opposite polarity of the last pulse' : 'stay at zero'),
  'mod. AMI': (b) => (b ? 'stay at zero' : 'full pulse with the opposite polarity of the last pulse'),
  '4B/5B': (b) => change(b === 1),
};
CODES.forEach((c) => { c.why = WHY[c.name]; });
