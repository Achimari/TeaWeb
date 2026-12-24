import test from 'node:test';
import assert from 'node:assert/strict';
import { bookSize, pageLabel, spreadStart, turnFrom } from '../src/lib/book-reader.ts';

// The reader's free area at the brief's sizes (DESIGN.md, The book reader), at a 16px root.
test('a wide room holds a 1.5:1 spread, at most 70rem wide', () => {
  assert.deepEqual(bookSize(1400, 748, 16), { two: true, width: 1120, height: 746 }); // 1440 × 900
  assert.deepEqual(bookSize(1069, 557, 16), { two: true, width: 835, height: 556 }); // 1100 × 700
  assert.deepEqual(bookSize(784, 1032, 16), { two: true, width: 784, height: 522 }); // 820 × 1180: the width decides
  assert.deepEqual(bookSize(1034, 478, 16), { two: true, width: 717, height: 478 }); // 1440 × 500: the height decides
});

test('where two pages would be cramped it is one bound page of 0.72:1', () => {
  assert.deepEqual(bookSize(370, 712, 16), { two: false, width: 370, height: 513 }); // 390 × 844
  assert.deepEqual(bookSize(300, 436, 16), { two: false, width: 300, height: 416 }); // 320 × 568
  assert.deepEqual(bookSize(407, 355, 16), { two: false, width: 255, height: 354 }); // 667 × 375: the height decides
});

test('large text asks for wider pages, so the same room holds one page', () => {
  assert.equal(bookSize(1400, 748, 16).two, true);
  assert.equal(bookSize(1400, 620, 32).two, false);
});

test('a spread starts on an odd page, so turning never skips or repeats a mark', () => {
  assert.equal(spreadStart(0, 2), 0); assert.equal(spreadStart(3, 2), 2); assert.equal(spreadStart(3, 1), 3);
  for (const perView of [1, 2]) {
    const seen: number[] = [];
    for (let at = 0; at < 21; at = turnFrom(at, perView, true)) for (let i = at; i < Math.min(21, at + perView); i++) seen.push(i);
    assert.deepEqual(seen, Array.from({ length: 21 }, (_, i) => i), `${perView} a view`);
  }
  assert.equal(turnFrom(2, 2, false), 0); assert.equal(turnFrom(1, 2, false), 0); assert.equal(turnFrom(0, 1, false), 0);
});

test('the page numbers say what is open', () => {
  assert.equal(pageLabel(0, 2, 20), 'Pages 1–2 of 20');
  assert.equal(pageLabel(0, 1, 20), 'Page 1 of 20');
  assert.equal(pageLabel(20, 2, 21), 'Page 21 of 21'); // an odd last page, the right leaf left blank
  assert.equal(pageLabel(0, 2, 1), 'Page 1 of 1');
});
