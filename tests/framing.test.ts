import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, fitTurntable, type Frame, type Window } from '../src/lib/framing.ts';

// Points are in the camera's basis: x right, y up, z toward the camera.
const project = (p: number[], f: Frame) => [(p[0] - f.x) / (f.distance - p[2]), (p[1] - f.y) / (f.distance - p[2])];
const cube = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));

test('fit places every point inside the window, touching it on the binding side', () => {
  const window: Window = { left: -0.2, right: 0.3, bottom: -0.15, top: 0.25 };
  const points = [...cube, [2, 0.5, 0.3], [-0.4, 1.6, -0.8]];
  const frame = fit(points.flat(), window);
  let touches = 0;
  for (const p of points) {
    const [u, v] = project(p, frame);
    assert.ok(u >= window.left - 1e-9 && u <= window.right + 1e-9 && v >= window.bottom - 1e-9 && v <= window.top + 1e-9);
    if (Math.abs(u - window.left) < 1e-6 || Math.abs(u - window.right) < 1e-6 || Math.abs(v - window.bottom) < 1e-6 || Math.abs(v - window.top) < 1e-6) touches++;
  }
  assert.ok(touches >= 2, 'tight: no closer camera would fit');
});

test('a wider window brings a wide set closer', () => {
  const wide = [[-3, 0, 0], [3, 0, 0], [0, 1, 0]];
  assert.ok(fit(wide.flat(), { left: -0.4, right: 0.4, bottom: -0.2, top: 0.2 }).distance < fit(wide.flat(), { left: -0.2, right: 0.2, bottom: -0.2, top: 0.2 }).distance);
});

test('turntable framing holds the entire rotating pot and fixed cup without camera breathing', () => {
  const window: Window = { left: -0.25, right: 0.25, bottom: -0.18, top: 0.18 };
  const view: [number, number, number] = [0.12, 0.36, 1];
  const length = Math.hypot(...view);
  view[0] /= length; view[1] /= length; view[2] /= length;
  const right: [number, number, number] = [view[2], 0, -view[0]];
  const rightLength = Math.hypot(...right);
  right[0] /= rightLength; right[2] /= rightLength;
  const up: [number, number, number] = [-view[1] * right[2], view[2] * right[0] - view[0] * right[2], view[1] * right[0]];
  const turning = [2, 0.5, 0, -1.7, 0.2, 0.3, 0.8, 1.8, -0.5];
  const fixed = [2.6, 0, 1.1, 3.2, 0.8, 1.1];
  const axes = { right, up, view };
  const frame = fitTurntable(turning, fixed, axes, window);
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let i = 0; i < 360; i++) {
    const yaw = i * Math.PI / 180;
    for (const source of [turning, fixed]) for (let k = 0; k < source.length; k += 3) {
      const [x, y, z] = source.slice(k, k + 3);
      const world = source === turning ? [x * Math.cos(yaw) + z * Math.sin(yaw), y, -x * Math.sin(yaw) + z * Math.cos(yaw)] : [x, y, z];
      const p = [dot(world, right), dot(world, up), dot(world, view)];
      const [u, v] = project(p, frame);
      assert.ok(u >= window.left - 1e-9 && u <= window.right + 1e-9 && v >= window.bottom - 1e-9 && v <= window.top + 1e-9,
        `point ${k / 3} at ${i}° must stay in frame`);
    }
  }
  assert.ok(frame.distance < 25, 'the steady view should still fill the available area');
});

test('the resting set is set down on the home line, while every yaw still fits and the camera never moves with yaw', () => {
  const window: Window = { left: -0.3, right: 0.3, bottom: -0.16, top: 0.16 };
  const view: [number, number, number] = [0.12, 0.4, 1], length = Math.hypot(...view);
  view[0] /= length; view[1] /= length; view[2] /= length;
  const rl = Math.hypot(view[2], view[0]), right: [number, number, number] = [view[2] / rl, 0, -view[0] / rl];
  const up: [number, number, number] = [view[1] * right[2] - view[2] * right[1], view[2] * right[0] - view[0] * right[2], view[0] * right[1] - view[1] * right[0]];
  const axes = { right, up, view }, dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // A pot with a long arm at one side: its swept envelope is much wider than it is at rest.
  const turning = [1.5, 0, 0, -1.5, 0, 0, 0, 0, 1.5, 0, 0, -1.5, 2.5, 1.2, 0, 0, 2.2, 0], fixed = [3.2, 0, 1.4, 3.2, 1.2, 1.4];
  const home = { yaw: 0.4, bottom: window.bottom + 0.004 };
  const centred = fitTurntable(turning, fixed, axes, window), set = fitTurntable(turning, fixed, axes, window, home);
  assert.equal(set.distance, centred.distance); assert.equal(set.x, centred.x); // only the height is chosen
  const slopeAt = (yaw: number, source: number[], turns: boolean) => {
    let low = Infinity;
    for (let k = 0; k < source.length; k += 3) {
      const [x, y, z] = source.slice(k, k + 3), c = Math.cos(yaw), s = Math.sin(yaw);
      const world = turns ? [x * c + z * s, y, -x * s + z * c] : [x, y, z], p = [dot(world, right), dot(world, up), dot(world, view)];
      const [u, v] = project(p, set);
      assert.ok(u >= window.left - 1e-9 && u <= window.right + 1e-9 && v >= window.bottom - 1e-9 && v <= window.top + 1e-9, `in frame at ${yaw}`);
      low = Math.min(low, v);
    }
    return low;
  };
  for (let i = 0; i < 360; i += 3) { slopeAt((i * Math.PI) / 180, turning, true); slopeAt(0, fixed, false); }
  const rest = Math.min(slopeAt(home.yaw, turning, true), slopeAt(0, fixed, false));
  // Either exactly on the home line, or as low as the sweep allows.
  const lowest = Math.min(...Array.from({ length: 120 }, (_, i) => slopeAt((i * 3 * Math.PI) / 180, turning, true)), slopeAt(0, fixed, false));
  assert.ok(Math.abs(rest - home.bottom) < 1e-9 || Math.abs(lowest - window.bottom) < 1e-6, `rests at ${rest}, sweep low ${lowest}`);
  assert.ok(set.y >= centred.y - 1e-9, 'the camera only rises, to set the resting set lower in the frame');
});

// ---- The sun's shadow camera ------------------------------------------------------------------------------------
import { shadowFrustum, shadowRadius } from '../src/lib/framing.ts';
const SUN = SCENE_SUN; // the scene's own sun (framing.ts)
// The light's own basis, as three.js builds it for a camera at the light looking along the sun: z back toward the light.
function lightBasis(sun: readonly number[]) {
  const z = sun.map((c) => -c), x = [z[2], 0, -z[0]], lx = Math.hypot(...x), xn = x.map((c) => c / lx);
  const y = [z[1] * xn[2] - z[2] * xn[1], z[2] * xn[0] - z[0] * xn[2], z[0] * xn[1] - z[1] * xn[0]];
  return { x: xn, y, z };
}
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// A spout and a handle reaching 2.5 from the axis, a lid 2.4 high, and a cup set right and back.
const POT = [2.5, 1.1, 0.2, -2.4, 1.3, -0.1, 0.3, 2.4, 0.1, 1.48, 0.8, 0, 0, 0.01, 0.86];
const CUP = [3.33 + 0.78, 1.26, -0.78, 3.33 - 0.78, 0, -0.78, 3.33, 0.6, 0.02, 3.33, 1.0, -1.56];

test('the shadow camera holds the whole turning set, the cup and their shadows on the table, and no more', () => {
  const f = shadowFrustum(POT, CUP, SUN, 0.1), b = lightBasis(SUN);
  const inside = (p: number[]) => {
    const q = p.map((c, i) => c - f.target[i]), x = dot(q, b.x), y = dot(q, b.y);
    assert.ok(x >= f.left - 1e-6 && x <= f.right + 1e-6 && y >= f.bottom - 1e-6 && y <= f.top + 1e-6, `(${p.map((c) => c.toFixed(2))}) at ${x.toFixed(3)}, ${y.toFixed(3)}`);
    // Depth along the sun from the light, which stands 20 units back from the target: the point and where its shadow lands.
    const depth = 20 + dot(q, SUN), floor = p.map((c, i) => c - SUN[i] * (p[1] / SUN[1])), toFloor = 20 + dot(floor.map((c, i) => c - f.target[i]), SUN);
    assert.ok(depth >= f.near - 1e-6 && toFloor <= f.far + 1e-6, `depth ${depth.toFixed(2)}–${toFloor.toFixed(2)} in ${f.near.toFixed(2)}–${f.far.toFixed(2)}`);
  };
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < POT.length; i += 3) inside([POT[i] * c + POT[i + 2] * s, POT[i + 1], -POT[i] * s + POT[i + 2] * c]);
  }
  for (let i = 0; i < CUP.length; i += 3) inside(CUP.slice(i, i + 3));
  // Tight: on each side some point of the set comes within the margin (plus the sampling of the turn) of the edge.
  const sweep = Math.hypot(2.5, 0.2);
  assert.ok(f.right - f.left < 2 * sweep + 0.78 * 2 + 3.33 + 0.4, `width ${(f.right - f.left).toFixed(2)}`);
  assert.ok(f.right - f.left < 14 && f.top - f.bottom < 14, 'tighter than the old 14-unit square');
});

test('the shadow’s softness is the same on every map size', () => {
  assert.equal(shadowRadius(1024) / 1024, shadowRadius(512) / 512, 'radius × texel is constant');
  for (const size of [512, 1024]) assert.ok(shadowRadius(size) <= 6, `few enough texels at ${size} that five taps leave no grain`);
});

// ---- The shadow receiver --------------------------------------------------------------------------------------
import { shadowFloor, SUN as SCENE_SUN } from '../src/lib/framing.ts';
// The point where a ray from the sun through p meets the table: p − SUN × (p.y / SUN.y).
const onFloor = (p: readonly number[], sun: readonly number[]) => [p[0] - sun[0] * (p[1] / sun[1]), p[2] - sun[2] * (p[1] / sun[1])];

test('the shadow receiver holds every shadow of the turning set and the cup, at every yaw, with the lid up or down', () => {
  // The lid open: knob tipped back and up over the pot's far side, its edge higher than it sits.
  const open = [...POT, -0.6, 2.9, 0.5, 0.9, 2.6, -0.4];
  for (const pot of [POT, open]) {
    const floor = shadowFloor(pot, CUP, SCENE_SUN, 0.3);
    const inside = (p: readonly number[], what: string) => {
      const [x, z] = onFloor(p, SCENE_SUN);
      assert.ok(x >= floor.x[0] + 0.3 - 1e-6 && x <= floor.x[1] - 0.3 + 1e-6 && z >= floor.z[0] + 0.3 - 1e-6 && z <= floor.z[1] - 0.3 + 1e-6, `${what} shadow (${x.toFixed(2)}, ${z.toFixed(2)}) outside x ${floor.x.map((v) => v.toFixed(2))} z ${floor.z.map((v) => v.toFixed(2))}`);
    };
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i < pot.length; i += 3) inside([pot[i] * c + pot[i + 2] * s, pot[i + 1], -pot[i] * s + pot[i + 2] * c], `pot at ${k * 3}°`);
    }
    for (let i = 0; i < CUP.length; i += 3) inside(CUP.slice(i, i + 3), 'cup');
  }
});

test('the receiver is fitted, not a fixed slab: it ends just past the farthest shadow and behind the set', () => {
  const floor = shadowFloor(POT, CUP, SCENE_SUN, 0.3);
  // The farthest forward a shadow reaches: the highest point on its widest circle, carried along the light.
  const reach = Math.max(...Array.from({ length: POT.length / 3 }, (_, i) => Math.hypot(POT[i * 3], POT[i * 3 + 2]) - POT[i * 3 + 1] * (SCENE_SUN[2] / SCENE_SUN[1])));
  assert.ok(Math.abs(floor.z[1] - (reach + 0.3)) < 1e-6, `front ${floor.z[1].toFixed(3)} for a reach of ${reach.toFixed(3)}`);
  assert.ok(floor.z[1] > 3.1, 'past the old tabletop front (z = 3.1), where the shadow used to stop in a straight line');
  assert.ok(floor.z[0] >= -2.6 - 0.3 - 1e-6, 'nothing behind the set: the light is behind it, so no shadow falls back');
});

test('the sun is behind the set and to its left, so shadows fall forward and a little right', () => {
  assert.ok(SCENE_SUN[1] < 0 && SCENE_SUN[2] > 0 && SCENE_SUN[0] > 0, 'travelling down, toward the viewer and to the right');
  assert.ok(Math.abs(Math.hypot(...SCENE_SUN) - 1) < 1e-9, 'a unit direction');
});

// The pale source of the twilight field stands high behind the set at the left: steep enough that a shadow is well
// under the piece's height (the spout's no longer runs out under the buttons), still from the back left.
test('the light is steep: shadows fall forward, shorter than the piece is tall', () => {
  const level = Math.hypot(SCENE_SUN[0], SCENE_SUN[2]), elevation = (Math.atan2(-SCENE_SUN[1], level) * 180) / Math.PI;
  assert.ok(elevation >= 52 && elevation <= 66, `elevation ${elevation.toFixed(1)}°`);
  assert.ok(SCENE_SUN[2] > SCENE_SUN[0], 'mostly toward the viewer, a little to the right');
  const floor = shadowFloor(POT, CUP, SCENE_SUN, 0);
  assert.ok(floor.z[1] < 3.6, `the farthest shadow ends ${floor.z[1].toFixed(2)} units in front of the pot's axis`);
});
