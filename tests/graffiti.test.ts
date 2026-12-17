import test from 'node:test';
import assert from 'node:assert/strict';
import { ART_ASPECT, COMMUNITY_SLOTS, LIMITS, ORIGINALS, SLOTS, artSchema, inkWeight, publishSchema } from '../src/lib/graffiti.ts';
import { radiusAt } from '../src/lib/teapot-art.ts';

const dot = { v: 1, strokes: [{ ink: 0, nib: 1, points: [0.5, 0.5, 0.5] }] };
const ok = (value: unknown) => artSchema.safeParse(value).success;
const withStroke = (stroke: object) => ({ v: 1, strokes: [{ ink: 0, nib: 1, points: [0.5, 0.5, 0.5], ...stroke }] });

test('a single tap is a drawing: one stroke of one point', () => {
  assert.ok(ok(dot));
});

test('empty drawings, unknown versions and extra fields are refused', () => {
  assert.equal(ok({ v: 1, strokes: [] }), false);
  assert.equal(ok(withStroke({ points: [] })), false);
  assert.equal(ok({ ...dot, v: 2 }), false);
  assert.equal(ok({ ...dot, svg: '<svg onload=alert(1)>' }), false);
  assert.equal(ok(withStroke({ color: '#fff' })), false);
  for (const value of [null, 'M0 0', [], 7]) assert.equal(ok(value), false);
});

test('coordinates and pressure are finite, within 0 and 1, and come in threes', () => {
  for (const points of [[1.01, 0.5, 0.5], [-0.1, 0, 0], [0.5, 0.5], [0.5, 0.5, 0.5, 0.5], ['0.5', 0.5, 0.5], [null, 0.5, 0.5]]) assert.equal(ok(withStroke({ points })), false, JSON.stringify(points));
  assert.equal(ok(JSON.parse('{"v":1,"strokes":[{"ink":0,"nib":0,"points":[1e999,0.5,0.5]}]}')), false);
});

test('only the inks and nibs on offer', () => {
  for (const stroke of [{ ink: 3 }, { ink: -1 }, { ink: 0.5 }, { nib: 3 }, { nib: 'fat' }]) assert.equal(ok(withStroke(stroke)), false);
});

test('stroke and point counts are capped for the whole drawing', () => {
  const stroke = (n: number) => ({ ink: 0, nib: 0, points: Array(n * 3).fill(0.5) });
  assert.ok(ok({ v: 1, strokes: [stroke(LIMITS.points)] }));
  assert.equal(ok({ v: 1, strokes: [stroke(LIMITS.points + 1)] }), false);
  assert.equal(ok({ v: 1, strokes: [stroke(LIMITS.points / 2), stroke(LIMITS.points / 2 + 1)] }), false);
  assert.equal(ok({ v: 1, strokes: Array(LIMITS.strokes + 1).fill(stroke(1)) }), false);
});

test('the fullest allowed drawing, at stored precision, fits the body limit', () => {
  const each = LIMITS.points / LIMITS.strokes;
  const art = artSchema.parse({ v: 1, strokes: Array.from({ length: LIMITS.strokes }, () => ({ ink: 2, nib: 2, points: Array(each * 3).fill(0.987654321) })) });
  const bytes = Buffer.byteLength(JSON.stringify({ key: crypto.randomUUID(), title: 'Ш'.repeat(40), art }));
  assert.ok(bytes <= LIMITS.bodyBytes, `${bytes} bytes`);
  assert.ok(bytes > LIMITS.bodyBytes * 0.7, `the limit is not far looser than it needs to be (${bytes} bytes)`);
});

test('titles are short plain text', () => {
  const title = (value: unknown) => publishSchema.safeParse({ key: crypto.randomUUID(), title: value, art: dot });
  assert.equal(title('  Kettle   blues! ').data?.title, 'Kettle blues!');
  for (const bad of ['', ' ', 'x'.repeat(41), '<b>hi</b>', 'a‮b', 'a\nb', 4]) assert.equal(title(bad).success, false, String(bad));
  assert.equal(publishSchema.safeParse({ key: 'not-a-key', title: 'Fine', art: dot }).success, false);
});

test('missing pressure draws at the ordinary width; a pen presses thinner and fatter', () => {
  assert.equal(inkWeight(0.5), 1);
  assert.ok(inkWeight(0) > 0 && inkWeight(0) < 1 && inkWeight(1) > 1);
});

test('the twenty originals have stable ids, names and a place of their own', () => {
  assert.equal(ORIGINALS.length, 20);
  assert.equal(new Set(ORIGINALS.map((o) => o.id)).size, 20);
  for (const o of ORIGINALS) { assert.match(o.id, /^original-[a-z]+$/); assert.ok(o.title.length >= 2); assert.ok(SLOTS[o.id]); }
});

test('community spots keep the artboard’s proportions on the clay, and never share clay with each other', () => {
  assert.equal(COMMUNITY_SLOTS.length, 8);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  for (const id of COMMUNITY_SLOTS) {
    const s = SLOTS[id], height = s.top - s.bottom, width = s.width * radiusAt((s.top + s.bottom) / 2);
    assert.ok(Math.abs(width / height / ART_ASPECT - 1) < 0.02, `${id} is ${(width / height).toFixed(3)}`);
    assert.ok(s.bottom >= 0.2 && s.top <= 1.39, `${id} stays on the body`);
    for (const other of COMMUNITY_SLOTS) {
      if (other === id) continue;
      const o = SLOTS[other];
      assert.ok(Math.abs(wrap(s.angle - o.angle)) >= (s.width + o.width) / 2 || s.bottom >= o.top || o.bottom >= s.top, `${id} overlaps ${other}`);
    }
  }
});
