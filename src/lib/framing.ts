// Camera framing as plain maths. Points are in the camera's basis: x right, y up, z toward the camera.
// A window is the part of the screen the set may use, as slopes of the view (tan of the angle off-centre).
export type Window = { left: number; right: number; bottom: number; top: number };
export type Frame = { distance: number; x: number; y: number }; // where the camera sits, in the same basis
export type Vec3 = readonly [number, number, number];
export type CameraBasis = { right: Vec3; up: Vec3; view: Vec3 };

// The closest camera that keeps every point inside the window. For one axis, a point p projects to
// (p - c) / (D - z); requiring a ≤ that ≤ b for all points gives D directly, and c as the middle of what's allowed.
function axis(points: ArrayLike<number>, i: number, a: number, b: number) {
  let high = -Infinity, low = Infinity;
  for (let k = 0; k < points.length; k += 3) { const p = points[k + i], z = points[k + 2]; high = Math.max(high, p + b * z); low = Math.min(low, p + a * z); }
  return { need: (high - low) / (b - a), centre: (d: number) => (high - b * d + low - a * d) / 2 };
}
// `points` is a flat list of x, y, z triples.
export function fit(points: ArrayLike<number>, window: Window): Frame {
  const h = axis(points, 0, window.left, window.right), v = axis(points, 1, window.bottom, window.top);
  const distance = Math.max(h.need, v.need);
  return { distance, x: h.centre(distance), y: v.centre(distance) };
}

// Fit an object that may turn through any yaw beside a fixed object. Each turning vertex traces a circle in
// the x/z plane; the extrema of each screen-space constraint can be found exactly from that circle. The camera
// therefore stays put while the visitor turns the teapot, instead of zooming and sliding at every angle.
// home: the resting yaw and the slope the resting set's lowest point should sit on. Centring the whole swept envelope
// leaves slack under the resting pot, so the camera's height is chosen, within what still holds every yaw, to set the
// resting set down on that line (just above the frame's foot, where the actions start).
export function fitTurntable(turning: ArrayLike<number>, fixed: ArrayLike<number>, basis: CameraBasis, window: Window, home?: { yaw: number; bottom: number }): Frame {
  const constraint = (axis: Vec3, slope: number, high: boolean) => {
    const dx = axis[0] + slope * basis.view[0], dy = axis[1] + slope * basis.view[1], dz = axis[2] + slope * basis.view[2];
    const horizontal = Math.hypot(dx, dz);
    let extreme = high ? -Infinity : Infinity;
    for (let i = 0; i < turning.length; i += 3) {
      const value = turning[i + 1] * dy + (high ? 1 : -1) * Math.hypot(turning[i], turning[i + 2]) * horizontal;
      extreme = high ? Math.max(extreme, value) : Math.min(extreme, value);
    }
    for (let i = 0; i < fixed.length; i += 3) {
      const value = fixed[i] * dx + fixed[i + 1] * dy + fixed[i + 2] * dz;
      extreme = high ? Math.max(extreme, value) : Math.min(extreme, value);
    }
    return extreme;
  };
  const hHigh = constraint(basis.right, window.right, true), hLow = constraint(basis.right, window.left, false);
  const vHigh = constraint(basis.up, window.top, true), vLow = constraint(basis.up, window.bottom, false);
  const distance = Math.max((hHigh - hLow) / (window.right - window.left), (vHigh - vLow) / (window.top - window.bottom));
  const x = (hHigh - window.right * distance + hLow - window.left * distance) / 2;
  const lowest = vHigh - window.top * distance, highest = vLow - window.bottom * distance; // the camera heights that hold every yaw
  if (!home) return { distance, x, y: (lowest + highest) / 2 };
  // The resting set's lowest point on the home line: min over its vertices of (y + q z), less q D.
  const q = home.bottom, cos = Math.cos(home.yaw), sin = Math.sin(home.yaw), dot = (v: Vec3, a: number, b: number, c: number) => v[0] * a + v[1] * b + v[2] * c;
  let low = Infinity;
  for (let i = 0; i < turning.length; i += 3) {
    const wx = turning[i] * cos + turning[i + 2] * sin, wy = turning[i + 1], wz = -turning[i] * sin + turning[i + 2] * cos;
    low = Math.min(low, dot(basis.up, wx, wy, wz) + q * dot(basis.view, wx, wy, wz));
  }
  for (let i = 0; i < fixed.length; i += 3) low = Math.min(low, dot(basis.up, fixed[i], fixed[i + 1], fixed[i + 2]) + q * dot(basis.view, fixed[i], fixed[i + 1], fixed[i + 2]));
  return { distance, x, y: Math.min(highest, Math.max(lowest, low - q * distance)) };
}

// Where the cup stands on tall frames (the GLB's own Cup position is the one for wide frames): a little in from the side
// and only a little forward, so perspective doesn't make it the pot's rival (about 0.6 of the belly across). Pulled
// further in and forward it would give the pot more of a narrow frame, but it reads as large as the pot.
// tests/teapot-model.test.ts checks it clears the turning pot.
export const CUP_TALL = [3.33, 0, -0.78] as const;
// Where it stands on wide frames: beside the pot and set back a little (the pot's sweep below the cup's rim leaves it
// 3.33 units from the axis at least), so the set is narrower, the pot can be framed larger and the cup reads as its
// smaller companion behind it.
export const CUP_WIDE = [3.33, 0, -0.78] as const;

// The sun's shadow camera, fitted to the set rather than to a fixed square, so its texels are spent where shadows are.
// `turning` (the pot, lid wherever it is) turns about the y axis at any yaw; `fixed` (the cup) doesn't; both in world
// units with the table at y = 0. three.js points a directional light's shadow camera from the light toward its target:
// z back toward the light, x level. Across the light (x, y) the set's own outline bounds its shadow, which only slides
// along the light; in depth the box runs from the nearest point of the set to where the farthest shadow meets the table.
export type ShadowFrustum = { target: Vec3; distance: number; left: number; right: number; top: number; bottom: number; near: number; far: number };
export function shadowFrustum(turning: ArrayLike<number>, fixed: ArrayLike<number>, sun: Vec3, margin: number, distance = 20): ShadowFrustum {
  const z: Vec3 = [-sun[0], -sun[1], -sun[2]], level = Math.hypot(z[2], z[0]), x: Vec3 = [z[2] / level, 0, -z[0] / level];
  const y: Vec3 = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  // The extremes of a point turned through every yaw, along an axis: its height's share plus its circle's reach.
  const extent = (axis: Vec3, toFloor = false) => {
    const across = Math.hypot(axis[0], axis[2]);
    let low = Infinity, high = -Infinity;
    const take = (value: number, height: number) => { const v = value - (toFloor ? height / sun[1] : 0); low = Math.min(low, v); high = Math.max(high, v); };
    for (let i = 0; i < turning.length; i += 3) {
      const r = Math.hypot(turning[i], turning[i + 2]), h = turning[i + 1];
      take(h * axis[1] + r * across, h); take(h * axis[1] - r * across, h);
    }
    for (let i = 0; i < fixed.length; i += 3) take(fixed[i] * axis[0] + fixed[i + 1] * axis[1] + fixed[i + 2] * axis[2], fixed[i + 1]);
    return { low, high };
  };
  const ex = extent(x), ey = extent(y), occluders = extent(sun), shadows = extent(sun, true);
  // Centred across the light, standing on the table under that centre.
  const cx = (ex.low + ex.high) / 2, cy = (ey.low + ey.high) / 2, hx = (ex.high - ex.low) / 2 + margin, hy = (ey.high - ey.low) / 2 + margin;
  // The point whose light-space (x, y) is (cx, cy) on the table plane.
  const along = (cx * x[1] + cy * y[1]) / sun[1];
  const target: Vec3 = [cx * x[0] + cy * y[0] - along * sun[0], 0, cx * x[2] + cy * y[2] - along * sun[2]];
  const t = target[0] * sun[0] + target[1] * sun[1] + target[2] * sun[2];
  return { target, distance, left: -hx, right: hx, bottom: -hy, top: hy, near: Math.max(0.1, distance + occluders.low - t - margin), far: distance + Math.max(occluders.high, shadows.high) - t + margin };
}
// The PCF filter's radius in texels for a shadow map of this size: the same softness on the table at every size (it
// scales with the texel), and few enough texels that three's five rotated taps blend instead of dithering. The maps
// are 1024 (desktop) and 512 (coarse pointers): over the fitted camera that is a soft window edge of about 0.04 units.
export const SHADOW_RADIUS_1024 = 4.5;
export const shadowRadius = (mapSize: number) => SHADOW_RADIUS_1024 * (mapSize / 1024);

// The key light's direction of travel (unit, world units, Y-up): from the pale source of the twilight field, behind
// the set and to its left, down at about 62°, so the set's shadows fall forward toward the viewer and a little to the
// right, and are well under the piece's height: the spout's shadow no longer runs out under the buttons. The glaze's
// broad source lies along the same direction (teapot-scene.ts: studio), so the highlights and the shadows agree.
export const SUN: Vec3 = (() => { const v = [0.3, -1.38, 0.67], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l] as const; })();

// The table area that has to receive the set's shadows: every point of the turning set (at every yaw) and of the cup,
// carried down the light to the table (p − SUN × p.y / SUN.y), plus its own footprint, with a margin. A point at
// radius r and height h sweeps a circle of radius r whose centre the light moves by h along the sun's floor direction,
// so the bounds are exact without sampling the turn. The receiver is sized to this, so no shadow ends on a straight
// edge of it; the shadow camera (shadowFrustum) holds the same shadows.
export function shadowFloor(turning: ArrayLike<number>, fixed: ArrayLike<number>, sun: Vec3, margin: number): { x: [number, number]; z: [number, number] } {
  const ax = -sun[0] / sun[1], az = -sun[2] / sun[1]; // the floor shift per unit of height
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  const take = (x: number, z: number, r: number) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); };
  for (let i = 0; i < turning.length; i += 3) {
    const r = Math.hypot(turning[i], turning[i + 2]), h = Math.max(0, turning[i + 1]);
    take(0, 0, r); take(h * ax, h * az, r);
  }
  for (let i = 0; i < fixed.length; i += 3) {
    const h = Math.max(0, fixed[i + 1]);
    take(fixed[i], fixed[i + 2], 0); take(fixed[i] + h * ax, fixed[i + 2] + h * az, 0);
  }
  return { x: [x0 - margin, x1 + margin], z: [z0 - margin, z1 + margin] };
}
