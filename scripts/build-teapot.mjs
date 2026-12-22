// Editable source for public/models/teapot.glb: a squat, sculptural cobalt teapot with a separate disc lid, a
// folded ribbon handle and a tapered hollow spout, and its small flared cup (design/tea-editorial/ceramic-model-sheet.png).
// Run: node scripts/build-teapot.mjs   (re-run after changing any shape or glaze below)
//
// Named nodes are the interaction contract with the page:
//   Spout* → tea timer     BodyGlaze (including the handle), Lid → join the line     Cup* → the first five
// "HitSpout" and "HitSpoutTip" are invisible, deliberately fat volumes so the thin spout is easy to click.
// "Lid" is a group whose origin is the centre of the rim; the page lifts and tips it along the path in src/lib/lid.ts.
// "KnobTop", "SpoutLip" and "CupRim" mark where the three labels point.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { HANDLE_REACH, KNOB_PROFILE, LID_PROFILE, OPENING_R } from '../src/lib/lid.ts';
import { BODY_PROFILE } from '../src/lib/body-profile.mjs';
import { unifiedBody } from './unified-body.mjs';

const TAU = Math.PI * 2;

// ---- Glazes ---------------------------------------------------------------------------------
// A satin, slightly dry cobalt: broad soft highlights rather than sharp reflections. The page adds the fine grain.
const cobalt = new THREE.MeshPhysicalMaterial({ name: 'CobaltGlaze', color: '#2a47b2', roughness: 0.56, clearcoat: 0.16, clearcoatRoughness: 0.5 });
// The spout is an open tube; its bore must render from inside too.
const cobaltBore = cobalt.clone(); cobaltBore.name = 'CobaltGlazeBore'; cobaltBore.side = THREE.DoubleSide;
// Warm ivory: the inside of the pot and cup, the lid's underside, the pebble and the spout's lip.
const cream = new THREE.MeshPhysicalMaterial({ name: 'CreamGlaze', color: '#eee2c8', roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.6 });
const tea = new THREE.MeshPhysicalMaterial({ name: 'Tea', color: '#8a3c05', roughness: 0.42, clearcoat: 0, envMapIntensity: 0.12 });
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

// A tube whose radius varies along its length.
function sweep(curve, radius, tubular = 120, radial = 40) {
  const frames = curve.computeFrenetFrames(tubular, false), position = [], index = [], point = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular, r = radius(t); curve.getPointAt(t, point);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU, n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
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

// ---- Teapot: one squat body; base at y = 0, spout toward +x, handle toward −x -------------------------
const RIM_Y = 1.5;
const teapot = new THREE.Group(); teapot.name = 'Teapot';
// The rim turns over into a finished cream interior, down to the tea.
const TEA_Y = 1.06;
const INSIDE = [[0.56, RIM_Y], [0.52, RIM_Y - 0.004], [OPENING_R, 1.48], [OPENING_R, 1.43], [0.62, 1.34], [0.86, 1.22], [1.0, TEA_Y + 0.02], [1.04, TEA_Y - 0.06]];
teapot.add(mesh('BodyInside', revolve(INSIDE, { rows: 40 }), cream));
teapot.add(mesh('BodyTea', new THREE.CircleGeometry(1.0, 128).rotateX(-Math.PI / 2).translate(0, TEA_Y, 0), tea));

// Lid: a separate shallow disc seated on the rim with a hairline gap, origin at the rim's centre, and a pebble.
const lid = new THREE.Group(); lid.name = 'Lid'; lid.position.set(0, RIM_Y, 0);
// The underside is glazed cream like the inside of the pot, so the open lid looks finished from below.
const SKIRT = LID_PROFILE.findIndex(([r, y]) => r > 0.45 && y > -0.07);
lid.add(mesh('LidUnderside', revolve(LID_PROFILE.slice(0, SKIRT + 1), { rows: 24 }), cream));
lid.add(mesh('LidDome', revolve(LID_PROFILE.slice(SKIRT), { rows: 56 }), cobalt));
lid.add(mesh('LidKnob', revolve(KNOB_PROFILE, { segments: 96, rows: 40 }), cream));
lid.add(marker('KnobTop', 0, KNOB_PROFILE.at(-1)[1], 0));
teapot.add(lid);

// Spout: a broad root low on the belly, tapering in one clean rise to a small open tip above the rim, finished
// with an ivory lip. Its root is filleted into the body field below.
const spoutPath = curve([[0.95, 0.66], [1.4, 0.73], [1.78, 0.95], [2.0, 1.24], [2.13, 1.48], [2.22, 1.66]], 'catmullrom');
const spoutRadius = (t) => 0.13 + (0.36 - 0.13) * Math.pow(1 - t, 1.3);
teapot.add(mesh('Spout', sweep(spoutPath, spoutRadius, 96, 40), cobaltBore));
const lip = mesh('SpoutLip', new THREE.TorusGeometry(spoutRadius(1) - 0.006, 0.024, 20, 72), cream);
lip.position.copy(spoutPath.getPointAt(1)); lip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spoutPath.getTangentAt(1));
teapot.add(lip);
teapot.add(mesh('HitSpout', sweep(spoutPath, (t) => Math.max(0.32, spoutRadius(t) + 0.2), 24, 12), hit));
// The tube is open at the tip, so a sphere covers the lip itself: the most natural place to click the "nose".
const tipHit = mesh('HitSpoutTip', new THREE.SphereGeometry(0.4, 16, 12), hit); tipHit.position.copy(spoutPath.getPointAt(1)); teapot.add(tipHit);

// A generous folded ribbon: it leaves the shoulder flat and broad, rises a little over it well outside the lid,
// loops wide and turns back into the lower belly. Thin in its own plane, broad across it, widest at the turn.
const handlePath = curve([
  [-0.84, 1.36], [-1.12, 1.48], [-1.5, 1.55], [-1.88, 1.47], [-2.12, 1.22], [-2.17, 0.94],
  [-2.05, 0.68], [-1.8, 0.5], [-1.5, 0.44], [-1.22, 0.46],
]);
const ribbon = (t) => { const bow = Math.sin(t * Math.PI); return [0.085 + 0.02 * (1 - bow), 0.2 + 0.06 * bow]; };
teapot.add(mesh('BodyGlaze', unifiedBody(BODY_PROFILE, INSIDE, { handlePath, ribbon, spoutPath, spout: spoutRadius }, { rimY: RIM_Y, teaY: TEA_Y }), cobalt));

// ---- Cup: small, upright and flared, on a fluted foot; ivory inside, open amber tea -------------------------
const cup = new THREE.Group(); cup.name = 'Cup'; cup.position.set(2.7, 0, 1.45);
const CUP_RIM = 0.78, FOOT = [0.035, 0.175]; // the fluted band
const flute = (r, y, theta) => (y < FOOT[0] || y > FOOT[1] || r < 0.25 ? r : r * (1 - 0.035 * Math.sin(((y - FOOT[0]) / (FOOT[1] - FOOT[0])) * Math.PI) * (0.5 - 0.5 * Math.cos(36 * theta))));
cup.add(mesh('CupGlaze', revolve([[0, 0.012], [0.27, 0.012], [0.296, 0.036], [0.3, 0.11], [0.304, 0.17], [0.33, 0.2], [0.41, 0.31], [0.5, 0.45], [0.58, 0.6], [0.625, 0.72], [0.636, 0.76], [0.624, CUP_RIM]], { segments: 216, rows: 72, shape: flute }), cobalt));
cup.add(mesh('CupInside', revolve([[0.624, CUP_RIM], [0.6, 0.77], [0.588, 0.72], [0.54, 0.61], [0.47, 0.48], [0.38, 0.35], [0.22, 0.245], [0, 0.23]], { segments: 128, rows: 48 }), cream));
cup.add(mesh('CupTea', new THREE.CircleGeometry(0.552, 96).rotateX(-Math.PI / 2).translate(0, 0.62, 0), tea)); // open, well below the rim, so the ivory wall shows all round
cup.add(marker('CupRim', 0, CUP_RIM, 0));
cup.add(mesh('HitCup', new THREE.CylinderGeometry(0.8, 0.48, 0.98, 24).translate(0, 0.48, 0), hit));

// The handle stays out of the lid's path: anything of it above HANDLE_REACH.top lies outside HANDLE_REACH.radius.
for (const [i, p] of handlePath.getSpacedPoints(200).entries()) {
  const [a] = ribbon(i / 200), r = Math.max(0, Math.abs(p.x) - a);
  if (p.y + a - RIM_Y > HANDLE_REACH.top && r < HANDLE_REACH.radius) throw new Error(`The handle at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) rises into the lid's path`);
}
// The cup must stay clear of whatever of the pot comes round at its height. far(p, t) is how far from the axis
// the part reaches there, and how low it hangs.
const parts = [
  ['spout', spoutPath, (p, t) => [Math.hypot(p.x, p.z) + spoutRadius(t), p.y - spoutRadius(t)]],
  ['handle', handlePath, (p, t) => { const [a, b] = ribbon(t); return [Math.hypot(Math.abs(p.x) + a, b), p.y - a]; }],
];
for (const [name, at, far] of parts) {
  // Only the parts low enough to meet the cup matter; the spout's tip passes high above it.
  const reach = Math.max(0, ...at.getSpacedPoints(200).map((p, i) => { const [r, low] = far(p, i / 200); return low < CUP_RIM ? r : 0; }));
  // The page also sets the cup at CUP_AT.tall on tall screens (src/lib/teapot-scene.ts).
  if (reach + 0.64 + 0.05 > Math.min(Math.hypot(cup.position.x, cup.position.z), Math.hypot(2.0, 2.4))) throw new Error(`The cup is close enough for the ${name} to hit it as the pot turns`);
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
