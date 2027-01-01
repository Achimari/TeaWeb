// Prints the pot's landmarks in its own frame (Y-up, the table at y = 0), for e2e/room.spec.ts: the spout's lip, the
// knob's top and the highest point of the handle.  node design/tea-editorial/tea-room/qa/abstract-study/landmarks.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read('public/models/teapot.glb');
const mul = (a, b) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const world = (n) => { let m = n.getMatrix(); for (let p = n.getParentNode(); p; p = p.getParentNode()) m = mul(p.getMatrix(), m); return m; };
const apply = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
for (const n of doc.getRoot().listNodes()) {
  const p = apply(world(n), [0, 0, 0]);
  console.log(n.getName().padEnd(16), p.map((v) => v.toFixed(3)).join(' '), n.getMesh() ? `mesh` : '');
  if (n.getMesh() && /handle|body|glaze/i.test(n.getName())) {
    const m = world(n); let top = null;
    for (const prim of n.getMesh().listPrimitives()) { const a = prim.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { const q = apply(m, a.getElement(i, [])); if (q[0] < Number(process.env.X ?? -1.75) && (!top || q[1] > top[1])) top = q; } }
    if (top) console.log('  highest point past x < -1.75:', top.map((v) => v.toFixed(3)).join(' '));
  }
}
