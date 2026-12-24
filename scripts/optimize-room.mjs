// The Blender export of the tea room (design/tea-editorial/tea-room) made ready for the page: deduplicated, welded,
// pruned and meshopt-compressed (three's MeshoptDecoder reads it). The baked textures pass through as the WebP Blender
// wrote. Names and the node tree are kept. Run by scripts/export-room.sh.
//   node scripts/optimize-room.mjs <raw.glb> public/models/room.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { writeFileSync } from 'node:fs';

const [from, to = 'public/models/room.glb'] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const document = await io.read(from);
await document.transform(dedup(), weld(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const out = await io.writeBinary(document);
writeFileSync(to, out);
const root = document.getRoot(), triangles = root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0);
const textures = root.listTextures().map((t) => `${t.getName() || t.getURI()} ${t.getSize()?.join('×')} ${t.getMimeType()} ${t.getImage().byteLength} bytes`);
console.log(`${to} ${out.byteLength} bytes, ${triangles} triangles\n  ${root.listNodes().filter((n) => n.getMesh()).map((n) => n.getName()).join(', ')}\n  ${textures.join('\n  ')}`);
