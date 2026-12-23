import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// GLSL leaves smoothstep(edge0, edge1, x) undefined when edge0 >= edge1: a descending blend is 1 - smoothstep(low, high, x).
test('every smoothstep in the glaze shader has ascending edges', () => {
  const source = readFileSync(new URL('../src/lib/glaze.ts', import.meta.url), 'utf8');
  const calls = [...source.matchAll(/smoothstep\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,/g)];
  assert.ok(calls.length > 5, 'the shader was found');
  const reversed = calls.filter(([, a, b]) => Number(a) >= Number(b)).map(([call]) => call);
  assert.deepEqual(reversed, []);
});
