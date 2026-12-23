import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Turn a pottery profile into a radius lookup. The profiles start with a flat base, so when
// several points have the same height the outermost point defines the visible wall.
function radiiAtRows(profile, count, worldY, step) {
  const points = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(2400);
  const radii = new Float32Array(count);
  for (let row = 0; row < count; row++) {
    const y = worldY(row), epsilon = 1e-5;
    let below = -Infinity, above = Infinity, lowerRadius = 0, upperRadius = 0;
    for (const p of points) {
      if (p.y <= y && p.y > below + epsilon) { below = p.y; lowerRadius = p.x; }
      else if (Math.abs(p.y - below) <= epsilon) lowerRadius = Math.max(lowerRadius, p.x);
      if (p.y >= y && p.y < above - epsilon) { above = p.y; upperRadius = p.x; }
      else if (Math.abs(p.y - above) <= epsilon) upperRadius = Math.max(upperRadius, p.x);
    }
    radii[row] = below === -Infinity ? upperRadius : above === Infinity ? lowerRadius
      : THREE.MathUtils.lerp(lowerRadius, upperRadius, Math.min(1, Math.max(0, (y - below) / Math.max(step * 0.01, above - below))));
  }
  return radii;
}

const smoothUnion = (a, b, width) => {
  const h = Math.max(width - Math.abs(a - b), 0) / width;
  return Math.min(a, b) - h * h * width * 0.25;
};

// For every cell of one z = 0 slice, the squared distance to a path lying in that plane and how far along it the
// nearest point is. A path in the plane means the 3D distance is just hypot(this, z).
function planarDistances(path, size, world, worldY, box) {
  const line = path.getSpacedPoints(180), near = new Float32Array(size * size).fill(100), along = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = world(x), py = worldY(y);
    if (px < box.left || px > box.right || py < box.bottom || py > box.top) continue;
    let best = Infinity, at = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1], dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.min(1, Math.max(0, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy)));
      const d = (px - a.x - t * dx) ** 2 + (py - a.y - t * dy) ** 2;
      if (d < best) { best = d; at = (i + t) / (line.length - 1); }
    }
    near[y * size + x] = best; along[y * size + x] = at;
  }
  return { near, along };
}

// A single glazed surface removes the overlapping shells that made dark crescents at the roots. The handle is a
// flat ribbon (thin in its own plane, broad across it) whose ends flow into the body like pulled clay; the spout's
// root is filleted into the belly the same way, and its open tube (a separate mesh) carries on from inside the fillet.
// ribbon(t) gives the ribbon's [half thickness, half breadth] along the handle; spout(t) the spout's radius.
// grid: the sampled cube (half its span and its centre height), and the boxes the handle and the spout's root lie in.
export function unifiedBody(bodyProfile, insideProfile, { handlePath, ribbon, spoutPath, spout, spoutReach = 0.34 }, { rimY, teaY },
  { size = 256, halfSpan = 2.62, centreY = 0.95, handleBox = { left: -2.62, right: -0.8, bottom: 0.15, top: 1.9 }, rootBox = { left: 0.7, right: 2.0, bottom: 0.05, top: 1.3 } } = {}) {
  const step = (halfSpan * 2) / size;
  const world = (i) => (i - size / 2) * step;
  const worldY = (i) => world(i) + centreY;
  const outer = radiiAtRows(bodyProfile, size, worldY, step);
  const inner = radiiAtRows(insideProfile, size, worldY, step);
  const handle = planarDistances(handlePath, size, world, worldY, handleBox);
  const root = planarDistances(spoutPath, size, world, worldY, rootBox);

  const cubes = new MarchingCubes(size, new THREE.MeshBasicMaterial(), false, false, 420000);
  cubes.isolation = 0;
  for (let z = 0; z < size; z++) {
    const pz = world(z), z2 = pz * pz, zOffset = z * size * size;
    for (let y = 0; y < size; y++) {
      const py = worldY(y), base = zOffset + y * size, row = y * size;
      for (let x = 0; x < size; x++) {
        const px = world(x), radial = Math.hypot(px, pz);
        const outside = Math.max(radial - outer[y], 0.012 - py, py - rimY);
        // Keep the cobalt inner wall behind the separately glazed cream interior. A small gap
        // prevents the two surfaces from fighting for the same pixels when the lid lifts.
        const cavity = Math.max(radial - Math.max(0.05, inner[y] + 0.02), teaY - 0.03 - py);
        let joined = Math.max(outside, -cavity);
        const cell = row + x;
        if (handle.near[cell] < 1) {
          const [a, b] = ribbon(handle.along[cell]);
          joined = smoothUnion(joined, (Math.sqrt(handle.near[cell] / (a * a) + z2 / (b * b)) - 1) * a, 0.12);
        }
        // Only the root: a capsule a hair inside the tube, so beyond the fillet the tube's own surface shows. Past
        // spoutReach it shrinks away steadily rather than stopping, so the field has no seam.
        if (root.near[cell] < 1) {
          const t = root.along[cell], fade = Math.max(0, t - spoutReach) * 3;
          joined = smoothUnion(joined, Math.sqrt(root.near[cell] + z2) - (spout(t) - 0.012) + fade, 0.16);
        }
        cubes.field[base + x] = -joined;
      }
    }
  }
  cubes.update();
  if (cubes.count / 3 >= 420000) throw new Error('Unified body exceeded its mesh budget');
  const position = cubes.geometry.getAttribute('position').array.slice(0, cubes.count * 3);
  const normal = cubes.geometry.getAttribute('normal').array.slice(0, cubes.count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.scale(halfSpan, halfSpan, halfSpan);
  geometry.translate(0, centreY, 0);
  const welded = mergeVertices(geometry, 1e-5);
  geometry.dispose(); cubes.geometry.dispose(); cubes.material.dispose();
  return welded;
}
