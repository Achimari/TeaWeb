import test from 'node:test';
import assert from 'node:assert/strict';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

test('the teapot handle is part of the body surface, with no overlapping attachment mesh', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const document = await io.read('public/models/teapot.glb');
  const nodes = document.getRoot().listNodes();
  const bodyNode = nodes.find((node) => node.getName() === 'BodyGlaze');
  const body = bodyNode?.getMesh();
  assert.ok(body && bodyNode, 'the visible cobalt body exists');

  const position = body.listPrimitives()[0].getAttribute('POSITION');
  assert.ok(position);
  const matrix = bodyNode.getWorldMatrix();
  let leftmost = Infinity;
  for (let i = 0; i < position.getCount(); i++) {
    const [x, y, z] = position.getElement(i, [0, 0, 0]);
    leftmost = Math.min(leftmost, matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]);
  }
  assert.ok(leftmost < -1.7, 'the body mesh includes the full handle loop');
  assert.equal(nodes.some((node) => node.getName() === 'Handle' || node.getName() === 'HandleShadow'), false,
    'there is no separate shell or shadow mesh cutting across the glazed body');
});

test('the model stays light enough to hover-raycast and draw every frame', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const document = await io.read('public/models/teapot.glb');
  const triangles = document.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives()).reduce((sum, primitive) => sum + primitive.getIndices()!.getCount() / 3, 0);
  assert.ok(triangles <= 50_000, `${triangles} triangles`);
});

// Every place for paint must lie on the bare belly: a point of a slot that is under the spout's fillet, the handle's
// roots or off the body is further from the glazed surface than the clay's own small undulation.
test('every slot lies on the bare glaze, clear of the spout’s root, the handle and the lid', async () => {
  const { SLOTS } = await import('../src/lib/graffiti.ts');
  const { surfacePoint } = await import('../src/lib/teapot-art.ts');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const document = await io.read('public/models/teapot.glb');
  const node = document.getRoot().listNodes().find((n) => n.getName() === 'BodyGlaze')!, primitive = node.getMesh()!.listPrimitives()[0];
  const position = primitive.getAttribute('POSITION')!, index = primitive.getIndices()!, m = node.getWorldMatrix();
  const vertex = (i: number) => { const [x, y, z] = position.getElement(i, [0, 0, 0]); return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; };
  const triangles: number[][][] = [];
  for (let i = 0; i < index.getCount(); i += 3) triangles.push([vertex(index.getScalar(i)), vertex(index.getScalar(i + 1)), vertex(index.getScalar(i + 2))]);
  const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Distance from p to triangle abc (Ericson, Real-Time Collision Detection 5.1.5).
  const distance = (p: number[], [a, b, c]: number[][]) => {
    const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
    const at = (q: number[]) => Math.hypot(...sub(p, q)), mix = (v: number, w: number) => [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w];
    if (d1 <= 0 && d2 <= 0) return at(a);
    const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return at(b);
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(mix(d1 / (d1 - d3), 0));
    const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return at(c);
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(mix(0, d2 / (d2 - d6)));
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return at(mix(1 - w, w)); }
    const denom = 1 / (va + vb + vc); return at(mix(vb * denom, vc * denom));
  };
  const near = (p: number[]) => { let best = Infinity; for (const t of triangles) { const [a] = t; if (Math.abs(a[0] - p[0]) < 0.2 && Math.abs(a[1] - p[1]) < 0.2 && Math.abs(a[2] - p[2]) < 0.2) best = Math.min(best, distance(p, t)); } return best; };
  for (const [id, slot] of Object.entries(SLOTS)) {
    let worst = 0;
    for (let u = 0; u <= 1; u += 0.125) for (let v = 0; v <= 1; v += 0.125) worst = Math.max(worst, near(surfacePoint(slot, u, v, 0).toArray()));
    assert.ok(worst < 0.025, `${id} leaves the bare glaze by ${worst.toFixed(3)}`);
  }
});

// The cup stands still while the pot turns under it: whatever of the pot comes round at the cup's height (spout, handle,
// belly) must stay clear of its wall, at both places the page sets it (the GLB's own, for wide frames, and CUP_TALL).
test('the cup clears the turning pot at both of its places', async () => {
  const { CUP_TALL, CUP_WIDE } = await import('../src/lib/framing.ts');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const document = await io.read('public/models/teapot.glb');
  const nodes = document.getRoot().listNodes(), cup = nodes.find((n) => n.getName() === 'Cup')!, teapot = nodes.find((n) => n.getName() === 'Teapot')!;
  let rim = 0, wall = 0, reach = 0;
  const [cx, , cz] = cup.getTranslation();
  const world = (m: number[], [x, y, z]: number[]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  for (const node of nodes.filter((n) => n.getMesh() && n.getName().startsWith('Cup'))) {
    const position = node.getMesh()!.listPrimitives()[0].getAttribute('POSITION')!, m = node.getWorldMatrix() as number[];
    for (let i = 0; i < position.getCount(); i++) { const [x, y, z] = world(m, position.getElement(i, [0, 0, 0])); rim = Math.max(rim, y); wall = Math.max(wall, Math.hypot(x - cx, z - cz)); }
  }
  const inPot = (n: typeof teapot) => { for (let p: typeof teapot | null = n; p; p = p.getParentNode()) if (p === teapot) return true; return false; };
  for (const node of nodes.filter((n) => n.getMesh() && !n.getName().startsWith('Hit') && inPot(n))) {
    const position = node.getMesh()!.listPrimitives()[0].getAttribute('POSITION')!, m = node.getWorldMatrix() as number[];
    for (let i = 0; i < position.getCount(); i++) { const [x, y, z] = world(m, position.getElement(i, [0, 0, 0])); if (y < rim + 0.02) reach = Math.max(reach, Math.hypot(x, z)); }
  }
  for (const [x, , z] of [cup.getTranslation(), CUP_TALL, CUP_WIDE]) assert.ok(Math.hypot(x, z) - wall - reach >= 0.05, `the cup at (${x}, ${z}) is ${(Math.hypot(x, z) - wall - reach).toFixed(3)} from the pot's sweep`);
});

// The lid tips back over the handle as it opens: nothing of the body may rise above HANDLE_REACH.top over the rim
// inside HANDLE_REACH.radius of the axis (the old generator refused to build; the Blender export is checked here).
test('the handle stays out of the lid’s path', async () => {
  const { HANDLE_REACH } = await import('../src/lib/lid.ts');
  const { RIM_Y } = await import('../src/lib/body-profile.mjs');
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const nodes = (await io.read('public/models/teapot.glb')).getRoot().listNodes(), body = nodes.find((n) => n.getName() === 'BodyGlaze')!;
  const position = body.getMesh()!.listPrimitives()[0].getAttribute('POSITION')!, m = body.getMatrix(); // meshopt scales the node
  let worst = -Infinity;
  for (let i = 0; i < position.getCount(); i++) {
    const [x, y, z] = position.getElement(i, [0, 0, 0]);
    const wx = m[0] * x + m[4] * y + m[8] * z + m[12], wy = m[1] * x + m[5] * y + m[9] * z + m[13], wz = m[2] * x + m[6] * y + m[10] * z + m[14];
    if (Math.hypot(wx, wz) < HANDLE_REACH.radius) worst = Math.max(worst, wy - RIM_Y);
  }
  assert.ok(worst <= HANDLE_REACH.top, `the body rises ${worst.toFixed(3)} over the rim inside the lid's path`);
});
