import test from 'node:test';
import assert from 'node:assert/strict';
import { BESIDE, REACH, ACROSS, edge, tear } from '../src/lib/tear.ts';

// The torn page: x is px from the set's frame's left edge (negative is toward the entry), y px down the segment.
// top: the 1000 px above the frame (y −1000 → 0), middle: beside the frame and its actions (stretched to their height),
// bottom: the 1000 px under the actions. across: the stacked layouts' shallow tear, left to right.
const xs = (points: [number, number][]) => points.map(([x]) => x);

test('beside the frame and its actions the edge, its fibres and its shadow stay in the gutter', () => {
  const { line, fibres } = edge('middle');
  for (const [x] of [...line, ...fibres]) {
    assert.ok(x >= BESIDE[0], `${x} reaches into the entry's text`);
    assert.ok(x <= BESIDE[1], `${x} reaches the frame's focus ring, a control or the turning set`);
  }
});

test('the three upright segments meet: one continuous edge from the top of the page to its foot', () => {
  const top = edge('top').line, middle = edge('middle').line, bottom = edge('bottom').line;
  assert.equal(top.at(-1)![1], 0); assert.equal(middle[0][1], 0); assert.equal(bottom[0][1], 0);
  assert.equal(top.at(-1)![0], middle[0][0]);
  assert.equal(middle.at(-1)![0], bottom[0][0]);
  assert.equal(top[0][1], -1000); assert.equal(middle.at(-1)![1], 1000); assert.equal(bottom.at(-1)![1], 1000);
});

test('the edge bends broadly where nothing is in its way: left above the frame, right below the actions', () => {
  const top = xs(edge('top').line), bottom = xs(edge('bottom').line);
  assert.ok(Math.min(...top) <= top.at(-1)! - 80, 'a broad bend toward the entry, above the frame');
  assert.ok(Math.min(...top) >= -REACH + 8, 'inside the room layer');
  assert.ok(Math.max(...bottom) >= bottom[0] + 60, 'a broad bend toward the set, under the actions');
});

test('the edge is torn, not drawn: it changes direction often, by small and large amounts', () => {
  for (const kind of ['top', 'middle', 'bottom'] as const) {
    const x = xs(edge(kind).line); let turns = 0;
    for (let i = 2; i < x.length; i++) if (Math.sign(x[i] - x[i - 1]) !== Math.sign(x[i - 1] - x[i - 2])) turns++;
    assert.ok(turns >= 20, `${kind}: ${turns} turns`);
  }
});

test('the stacked tear is shallow and runs the full width', () => {
  const { line, fibres } = edge('across');
  assert.equal(line[0][0], 0); assert.ok(line.at(-1)![0] >= 1100);
  for (const [, y] of [...line, ...fibres]) assert.ok(y >= ACROSS[0] && y <= ACROSS[1], `${y}`);
});

test('the paths are deterministic, closed and finite, so the first HTML and the page agree', () => {
  for (const kind of ['top', 'middle', 'bottom', 'across'] as const) {
    const a = tear(kind), b = tear(kind);
    assert.deepEqual(a, b);
    for (const d of [a.paper, a.fibres]) { assert.match(d, /^M[^MNa-df-z]*Z/); assert.doesNotMatch(d, /NaN|Infinity/); }
  }
});
