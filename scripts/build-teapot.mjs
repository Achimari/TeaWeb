// Editable source for public/models/teapot.glb: a hand-thrown stoneware teapot (round body on a turned foot ring, an
// open C handle, an S-rise spout with a real wall at its bore, a lid seated in its collar under a mushroom knob) and
// its matching cup (design/tea-editorial/painted-stoneware/ceramic-form-study.png). One model unit is about 50 mm.
// Run: node scripts/build-teapot.mjs   (re-run after changing any shape below)
//
// The painted glaze is not in this file: src/lib/glaze.ts paints it in the browser from each mesh's own position, so
// it costs no download. The materials here are its plain fallbacks, named for what the painter does with them.
//
// Named nodes are the interaction contract with the page:
//   Spout* → tea timer     BodyGlaze (including the handle), Lid → join the line     Cup* → Last five
// "HitSpout" and "HitSpoutTip" are invisible, deliberately fat volumes so the thin spout is easy to click.
// "Lid" is a group whose origin is the centre of the rim; the page lifts and tips it along the path in src/lib/lid.ts.
// "KnobTop", "SpoutLip" and "CupRim" mark where the three parts are pointed to.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { HANDLE_REACH, KNOB_PROFILE, LID_PROFILE, OPENING_R } from '../src/lib/lid.ts';
import { BODY_PROFILE, RIM_Y } from '../src/lib/body-profile.mjs';
import { unifiedBody } from './unified-body.mjs';

const TAU = Math.PI * 2;

// ---- Glazes (fallbacks; src/lib/glaze.ts paints the real finish) -------------------------------------------
const cobalt = new THREE.MeshPhysicalMaterial({ name: 'CobaltGlaze', color: '#2259b4', roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.45 });
// The spout is an open tube; its bore must render from inside too.
const cobaltBore = cobalt.clone(); cobaltBore.name = 'CobaltGlazeBore'; cobaltBore.side = THREE.DoubleSide;
// A pale liner glaze: the inside of the pot and cup and the lid's underside.
const cream = new THREE.MeshPhysicalMaterial({ name: 'LinerGlaze', color: '#e9e4d6', roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.5 });
const tea = new THREE.MeshPhysicalMaterial({ name: 'Tea', color: '#6b3108', roughness: 0.22, clearcoat: 0, envMapIntensity: 0.1 });
const hit = new THREE.MeshBasicMaterial({ name: 'Hit', transparent: true, opacity: 0 });

// A smooth surface of revolution through [radius, height] points. Normals are averaged across the seam and
// pointed straight up or down on the axis, so nothing pinches or shows a line. shape(x, y, theta) may push a
// vertex out or in (the cup's fluting).
function revolve(points, { segments = 160, rows = 72, shape } = {}) {
  const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const position = [], index = [];
  for (let j = 0; j <= segments; j++) {
    const theta = (j / segments) * TAU;
    for (let i = 0; i <= rows; i++) { const p = curve.getPointAt(i / rows), r = shape ? shape(p.x, p.y, theta) : p.x; position.push(Math.sin(theta) * r, p.y, Math.cos(theta) * r); }
  }
  for (let j = 0; j < segments; j++) for (let i = 0; i < rows; i++) {
    const a = j * (rows + 1) + i, b = a + rows + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1); // counter-clockwise when the profile climbs the outside, so normals face out
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index); geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal'), last = segments * (rows + 1);
  for (let i = 0; i <= rows; i++) {
    const n = new THREE.Vector3().fromBufferAttribute(normal, i).add(new THREE.Vector3().fromBufferAttribute(normal, last + i)).normalize();
    const onAxis = curve.getPointAt(i / rows).x < 1e-4;
    if (onAxis) n.set(0, Math.sign(n.y) || (i === 0 ? -1 : 1), 0);
    for (let j = 0; j <= segments; j++) {
      if (onAxis || j === 0 || j === segments) normal.setXYZ(j * (rows + 1) + i, n.x, n.y, n.z);
    }
  }
  return geometry;
}

// A tube whose radius varies along its length, over the stretch of the curve from `from` to `to`.
function sweep(curve, radius, tubular = 120, radial = 40, from = 0, to = 1) {
  const frames = curve.computeFrenetFrames(tubular, false), position = [], index = [], point = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    const t = from + (i / tubular) * (to - from), r = radius(t); curve.getPointAt(t, point);
    for (let j = 0; j <= radial; j++) {
      const f = Math.round((t * tubular)), a = (j / radial) * TAU, n = frames.normals[f].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[f].clone().multiplyScalar(Math.sin(a)));
      position.push(point.x + r * n.x, point.y + r * n.y, point.z + r * n.z);
    }
  }
  for (let i = 0; i < tubular; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index); geometry.computeVertexNormals();
  // Weld the ring seam's normals too.
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i <= tubular; i++) {
    const a = i * (radial + 1), b = a + radial;
    const n = new THREE.Vector3().fromBufferAttribute(normal, a).add(new THREE.Vector3().fromBufferAttribute(normal, b)).normalize();
    normal.setXYZ(a, n.x, n.y, n.z); normal.setXYZ(b, n.x, n.y, n.z);
  }
  return geometry;
}
const mesh = (name, geometry, material) => Object.assign(new THREE.Mesh(geometry, material), { name });
const marker = (name, x, y, z) => { const node = new THREE.Object3D(); node.name = name; node.position.set(x, y, z); return node; };
const curve = (points, type = 'centripetal') => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, type);

// ---- Teapot: base at y = 0, spout toward +x, handle toward −x ------------------------------------------------
const teapot = new THREE.Group(); teapot.name = 'Teapot';
// The rim turns over into a glazed interior, down to the tea.
const TEA_Y = 1.2;
const INSIDE = [[0.73, RIM_Y], [0.62, RIM_Y - 0.004], [OPENING_R, RIM_Y - 0.02], [OPENING_R, RIM_Y - 0.07], [0.7, RIM_Y - 0.16], [0.95, RIM_Y - 0.3], [1.06, TEA_Y + 0.02], [1.1, TEA_Y - 0.06]];
teapot.add(mesh('BodyInside', revolve(INSIDE, { rows: 40 }), cream));
teapot.add(mesh('BodyTea', new THREE.CircleGeometry(1.06, 128).rotateX(-Math.PI / 2).translate(0, TEA_Y, 0), tea));

// Lid: a separate shallow disc seated on the collar with a hairline gap, origin at the rim's centre, and its knob.
const lid = new THREE.Group(); lid.name = 'Lid'; lid.position.set(0, RIM_Y, 0);
const SKIRT = LID_PROFILE.findIndex(([r, y]) => r > 0.5 && y > -0.07);
lid.add(mesh('LidUnderside', revolve(LID_PROFILE.slice(0, SKIRT + 1), { rows: 24 }), cream));
lid.add(mesh('LidDome', revolve(LID_PROFILE.slice(SKIRT), { rows: 56 }), cobalt));
lid.add(mesh('LidKnob', revolve(KNOB_PROFILE, { segments: 96, rows: 48 }), cobalt));
lid.add(marker('KnobTop', 0, KNOB_PROFILE.at(-1)[1], 0));
teapot.add(lid);

// Spout: a broad root low on the belly, then one continuous S-rise that tapers to a small open tip above the rim.
// Its last stretch has a liner tube inside it and a rounded lip between the two, so the bore has a real wall.
const spoutPath = curve([[0.95, 0.66], [1.42, 0.75], [1.8, 0.98], [2.04, 1.3], [2.2, 1.62], [2.33, 1.86], [2.42, 1.98]], 'catmullrom');
const spoutRadius = (t) => 0.105 + (0.36 - 0.105) * Math.pow(1 - t, 1.45);
const WALL = 0.034, BORE_FROM = 0.72;
teapot.add(mesh('Spout', sweep(spoutPath, spoutRadius, 112, 40), cobaltBore));
teapot.add(mesh('SpoutBore', sweep(spoutPath, (t) => spoutRadius(t) - WALL, 32, 32, BORE_FROM, 1), cobaltBore));
const lip = mesh('SpoutLip', new THREE.TorusGeometry(spoutRadius(1) - WALL / 2, WALL / 2, 16, 64), cobalt);
lip.position.copy(spoutPath.getPointAt(1)); lip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spoutPath.getTangentAt(1));
teapot.add(lip);
teapot.add(mesh('HitSpout', sweep(spoutPath, (t) => Math.max(0.32, spoutRadius(t) + 0.2), 24, 12), hit));
// The tube is open at the tip, so a sphere covers the lip itself: the most natural place to click the "nose".
const tipHit = mesh('HitSpoutTip', new THREE.SphereGeometry(0.4, 16, 12), hit); tipHit.position.copy(spoutPath.getPointAt(1)); teapot.add(tipHit);

// An open C handle pulled from the clay: high on the shoulder, out and round in one loop, back into the lower belly,
// with a clear eye. A nearly round section (a little broader across than in its own plane), thicker at the turn.
const handlePath = curve([
  [-1.28, 1.5], [-1.6, 1.62], [-1.98, 1.58], [-2.26, 1.34], [-2.36, 1.02], [-2.26, 0.7], [-2.0, 0.48], [-1.66, 0.4], [-1.34, 0.43],
]);
const ribbon = (t) => { const bow = Math.sin(t * Math.PI); return [0.118 + 0.022 * bow, 0.15 + 0.03 * bow]; };
teapot.add(mesh('BodyGlaze', unifiedBody(BODY_PROFILE, INSIDE, { handlePath, ribbon, spoutPath, spout: spoutRadius }, { rimY: RIM_Y, teaY: TEA_Y }), cobalt));

// ---- Cup: about 78 mm across and 63 mm tall, on a low foot ring; a thick, rounded rim over a glazed wall ----------
const cup = new THREE.Group(); cup.name = 'Cup'; cup.position.set(3.3, 0, 0.6);
const CUP_RIM = 1.26, CUP_R = 0.78, CUP_TEA = 1.0;
const CUP_OUT = [[0, 0.012], [0.33, 0.012], [0.37, 0.03], [0.38, 0.075], [0.37, 0.1], [0.42, 0.125], [0.55, 0.2], [0.66, 0.33], [0.73, 0.5], [0.765, 0.72], [0.78, 0.96], [0.78, 1.14], [0.772, 1.22], [0.752, CUP_RIM]];
const CUP_IN = [[0.752, CUP_RIM], [0.722, 1.248], [0.715, 1.2], [0.712, 1.0], [0.685, 0.74], [0.62, 0.5], [0.5, 0.33], [0.3, 0.23], [0, 0.21]];
cup.add(mesh('CupGlaze', revolve(CUP_OUT, { segments: 160, rows: 72 }), cobalt));
cup.add(mesh('CupInside', revolve(CUP_IN, { segments: 128, rows: 48 }), cream));
const teaRadius = new THREE.SplineCurve(CUP_IN.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(400).reduce((best, p) => (Math.abs(p.y - CUP_TEA) < Math.abs(best.y - CUP_TEA) ? p : best)).x;
cup.add(mesh('CupTea', new THREE.CircleGeometry(teaRadius - 0.004, 96).rotateX(-Math.PI / 2).translate(0, CUP_TEA, 0), tea)); // well below the rim, so the wall shows all round
cup.add(marker('CupRim', 0, CUP_RIM, 0));
cup.add(mesh('HitCup', new THREE.CylinderGeometry(CUP_R + 0.04, 0.48, CUP_RIM + 0.06, 24).translate(0, (CUP_RIM + 0.06) / 2, 0), hit));

// The handle stays out of the lid's path: anything of it above HANDLE_REACH.top lies outside HANDLE_REACH.radius.
for (const [i, p] of handlePath.getSpacedPoints(200).entries()) {
  const [a] = ribbon(i / 200), r = Math.max(0, Math.abs(p.x) - a);
  if (p.y + a - RIM_Y > HANDLE_REACH.top && r < HANDLE_REACH.radius) throw new Error(`The handle at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) rises into the lid's path`);
}
// The cup must stay clear of whatever of the pot comes round at its height, its rim included. far(p, t) is how far
// from the axis the part reaches there, and how low it hangs. The page also sets the cup at CUP_TALL on tall frames.
const CUP_TALL = [2.9, 0, 1.7];
const parts = [
  ['spout', spoutPath, (p, t) => [Math.hypot(p.x, p.z) + spoutRadius(t), p.y - spoutRadius(t)]],
  ['handle', handlePath, (p, t) => { const [a, b] = ribbon(t); return [Math.hypot(Math.abs(p.x) + a, b), p.y - a]; }],
  ['body', curve(BODY_PROFILE), (p) => [p.x, p.y]],
];
for (const [name, at, far] of parts) {
  const reach = Math.max(0, ...at.getSpacedPoints(200).map((p, i) => { const [r, low] = far(p, i / 200); return low < CUP_RIM ? r : 0; }));
  for (const [x, , z] of [cup.position.toArray(), CUP_TALL]) if (reach + CUP_R + 0.05 > Math.hypot(x, z)) throw new Error(`The cup at (${x}, ${z}) is close enough for the ${name} to hit it as the pot turns`);
}

const scene = new THREE.Scene(); scene.add(teapot, cup);
scene.updateMatrixWorld(true);

// ---- Export, then weld, deduplicate, decimate and meshopt-compress (decoded by three's MeshoptDecoder) -----
// The curves above are generated far denser than they render. Decimating to a 0.05% surface error is invisible and
// cuts every triangle cost: download, draw, shadow pass and the hover raycast. lockBorder keeps the open rims exact.
globalThis.FileReader ??= class { readAsArrayBuffer(blob) { blob.arrayBuffer().then((buffer) => { this.result = buffer; this.onloadend?.(); this.onload?.(); }); } };
const glb = await new Promise((resolve, reject) => new GLTFExporter().parse(scene, resolve, reject, { binary: true }));
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const document = await io.readBinary(new Uint8Array(glb));
await MeshoptSimplifier.ready;
await document.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: 0.0005, lockBorder: true }), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
mkdirSync('public/models', { recursive: true });
const out = await io.writeBinary(document);
writeFileSync('public/models/teapot.glb', out);
let meshes = 0; scene.traverse((o) => { if (o.isMesh) meshes++; });
const triangles = document.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0);
console.log(`public/models/teapot.glb ${(out.byteLength / 1024).toFixed(0)} KB, ${meshes} meshes, ${triangles} triangles`);
const size = new THREE.Box3(); teapot.traverse((o) => { if (o.isMesh && !o.name.startsWith('Hit')) size.expandByObject(o); });
const mm = (v) => Math.round(v * 50);
console.log(`pot ${mm(size.max.x - size.min.x)} mm handle to spout, ${mm(size.max.y)} mm high to the knob, body ${mm(2 * Math.max(...BODY_PROFILE.map(([r]) => r)))} mm; cup ${mm(2 * CUP_R)} × ${mm(CUP_RIM)} mm`);
