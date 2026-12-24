import test from 'node:test';
import assert from 'node:assert/strict';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { statSync } from 'node:fs';

// The tea room (design/tea-editorial/tea-room): fixed scenery in the pot's own coordinates, separate from the pot.
const read = async (path: string) => {
  await MeshoptDecoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(path);
};
// World-space bounds of a named node's mesh.
const bounds = (document: Document, name: string) => {
  const node = document.getRoot().listNodes().find((n) => n.getName() === name);
  if (!node?.getMesh()) assert.fail(`${name} exists`);
  const m = node.getWorldMatrix(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of node.getMesh()!.listPrimitives()) {
    const position = primitive.getAttribute('POSITION')!;
    for (let i = 0; i < position.getCount(); i++) {
      const [x, y, z] = position.getElement(i, [0, 0, 0]);
      const w = [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]);
      w.forEach((v, k) => { min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v); });
    }
  }
  return { min, max };
};

test('the room has its named pieces, and none of the pot', async () => {
  const names = (await read('public/models/room.glb')).getRoot().listNodes().map((n) => n.getName());
  for (const name of ['TeaTable', 'Tabletop', 'Chair', 'Sideboard', 'WindowFrame', 'RoomWalls', 'RoomFloor']) assert.ok(names.includes(name), name);
  for (const name of ['BodyGlaze', 'Lid', 'Cup']) assert.equal(names.some((n) => n.startsWith(name)), false, `no ${name} in the room`);
});

test('the tabletop is the pot’s floor, y = 0, and runs under the pot and the cup', async () => {
  const top = bounds(await read('public/models/room.glb'), 'Tabletop');
  assert.ok(Math.abs(top.max[1]) < 0.02, `top at y ${top.max[1]}`);
  assert.ok(top.min[0] < -6 && top.max[0] > 7, 'wider than the set'); // the pot and cup span about x -4.5 to 6
  assert.ok(top.min[2] < -3 && top.max[2] > 2, 'deeper than the set');
});

test('the room stays light: a few thousand triangles and a quarter of a megabyte', async () => {
  const document = await read('public/models/room.glb');
  const triangles = document.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives()).reduce((sum, p) => sum + p.getIndices()!.getCount() / 3, 0);
  assert.ok(triangles <= 6_000, `${triangles} triangles`);
  assert.ok(statSync('public/models/room.glb').size <= 280_000, 'bytes');
});
