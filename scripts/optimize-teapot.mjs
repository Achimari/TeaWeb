// The Blender export (design/tea-editorial/painted-stoneware/blender) made ready for the page: welded, deduplicated,
// decimated to a 0.05% surface error with the open rims locked, and meshopt-compressed (three's MeshoptDecoder reads it).
// Names, the node tree and its pivots, normals and materials pass through unchanged. Run by scripts/export-teapot.sh.
//   node scripts/optimize-teapot.mjs <raw.glb> public/models/teapot.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { writeFileSync } from 'node:fs';

const [from, to = 'public/models/teapot.glb', error = '0.0005'] = process.argv.slice(2);
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const document = await io.read(from);
await document.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: Number(error), lockBorder: true }), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const out = await io.writeBinary(document);
writeFileSync(to, out);
const triangles = document.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0);
const each = document.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => `${n.getName()} ${n.getMesh().listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0)}`);
console.log(`${to} ${out.byteLength} bytes, ${triangles} triangles\n  ${each.join(', ')}`);
