import { writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

// The concept's editable geometry study. The runtime model has its own exporter and interaction geometry.
const cobalt = new THREE.MeshPhysicalMaterial({
  name: 'Satin cobalt stoneware', color: '#303f8c', roughness: 0.53, clearcoat: 0.2, clearcoatRoughness: 0.55,
});
const ivory = new THREE.MeshStandardMaterial({ name: 'Warm porcelain', color: '#eee1c6', roughness: 0.62 });
const amber = new THREE.MeshStandardMaterial({ name: 'Amber tea', color: '#93470f', roughness: 0.22 });
const bore = ivory.clone();
bore.name = 'Porcelain bore';
bore.side = THREE.DoubleSide;

function addMesh(parent, name, geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function addMarker(parent, name, y) {
  const marker = new THREE.Object3D();
  marker.name = name;
  marker.position.y = y;
  parent.add(marker);
}

function profile(points, rows = 32, segments = 64) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  const samples = curve.getPoints(rows);
  for (const point of samples) point.x = Math.max(0, point.x);
  const geometry = new THREE.LatheGeometry(samples, segments);
  normalizeProfile(geometry, rows);
  return geometry;
}

function normalizeProfile(geometry, rows) {
  const normals = geometry.getAttribute('normal');
  for (let i = 0; i < normals.count; i++) {
    const length = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
    if (length < 1e-8) normals.setXYZ(i, 0, i % (rows + 1) === 0 ? -1 : 1, 0);
  }
  geometry.normalizeNormals();
}

function sweep(path, shape, from = 0, to = 1) {
  const along = 48;
  const around = 24;
  const frames = path.computeFrenetFrames(along, false);
  const position = [];
  const indices = [];
  const point = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    const t = THREE.MathUtils.lerp(from, to, i / along);
    path.getPointAt(t, point);
    const frame = Math.round(t * along);
    const [normalRadius, binormalRadius] = shape(t);
    for (let j = 0; j < around; j++) {
      const angle = j / around * Math.PI * 2;
      const vertex = point.clone()
        .addScaledVector(frames.normals[frame], normalRadius * Math.cos(angle))
        .addScaledVector(frames.binormals[frame], binormalRadius * Math.sin(angle));
      position.push(...vertex);
      if (i === along) continue;
      const current = i * around + j;
      const next = i * around + (j + 1) % around;
      indices.push(current, next, current + around, next, next + around, current + around);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const scene = new THREE.Scene();
const teapot = new THREE.Group();
teapot.name = 'Teapot';
scene.add(teapot);
addMesh(teapot, 'BodyGlaze', profile([
  [0, 0.02], [0.55, 0.02], [0.63, 0.032], [0.65, 0.07], [0.65, 0.15], [0.7, 0.18],
  [0.93, 0.23], [1.22, 0.37], [1.39, 0.55], [1.45, 0.78], [1.38, 1.01],
  [1.16, 1.21], [0.89, 1.32], [0.68, 1.37], [0.61, 1.38],
], 44), cobalt);
addMesh(teapot, 'BodyInside', profile([
  [0.61, 1.38], [0.56, 1.34], [0.58, 1.2], [0.89, 1.04], [1.1, 0.81],
  [1.07, 0.6], [0.72, 0.36], [0, 0.3],
]), ivory);

const lid = new THREE.Group();
lid.name = 'Lid';
lid.position.y = 1.38;
teapot.add(lid);
addMesh(lid, 'LidDome', profile([
  [0, -0.07], [0.52, -0.07], [0.55, -0.02], [0.64, -0.008], [0.69, 0.023],
  [0.665, 0.052], [0.54, 0.095], [0.28, 0.132], [0, 0.14],
]), cobalt);
const knob = addMesh(lid, 'LidKnob', new THREE.SphereGeometry(1, 40, 24), ivory);
knob.scale.set(0.237, 0.108, 0.18);
knob.position.set(-0.027, 0.22, 0.006);
knob.rotation.z = -0.115;
addMarker(lid, 'KnobTop', 0.328);

const curve = (points) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
const spoutPath = curve([[0.94, 0.61], [1.34, 0.66], [1.69, 0.86], [1.92, 1.17], [2.17, 1.42]]);
const spoutRadius = (t) => 0.112 + 0.18 * Math.pow(1 - t, 1.45);
addMesh(teapot, 'Spout', sweep(spoutPath, (t) => [spoutRadius(t), spoutRadius(t)]), cobalt);
addMesh(teapot, 'SpoutInside', sweep(spoutPath, (t) => [spoutRadius(t) - 0.025, spoutRadius(t) - 0.025], 0.65), bore);
const lip = addMesh(teapot, 'SpoutLip', new THREE.TorusGeometry(0.0995, 0.014, 12, 48), ivory);
lip.position.copy(spoutPath.getPointAt(1));
lip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spoutPath.getTangentAt(1));

const handlePath = curve([
  [-0.84, 1.18], [-1.15, 1.25], [-1.56, 1.43], [-1.87, 1.39], [-2.08, 1.18],
  [-2.13, 0.92], [-2.01, 0.65], [-1.76, 0.46], [-1.41, 0.38], [-1.08, 0.4],
]);
addMesh(teapot, 'HandleRibbon', sweep(handlePath, (t) => [
  0.175 + 0.095 * Math.sin(t * Math.PI), 0.059 + 0.03 * Math.sin(t * Math.PI),
]), cobalt);

const cup = new THREE.Group();
cup.name = 'Cup';
cup.position.set(2.72, 0, 1.45);
scene.add(cup);
const cupBody = profile([
  [0, 0.017], [0.253, 0.017], [0.28, 0.038], [0.279, 0.134], [0.295, 0.179],
  [0.379, 0.298], [0.475, 0.439], [0.558, 0.603], [0.603, 0.734], [0.599, 0.75],
], 46, 96);
const foot = cupBody.getAttribute('position');
for (let i = 0; i < foot.count; i++) {
  const x = foot.getX(i);
  const y = foot.getY(i);
  const z = foot.getZ(i);
  if (y < 0.036 || y > 0.171 || Math.hypot(x, z) < 0.23) continue;
  const strength = Math.sin((y - 0.036) / 0.135 * Math.PI);
  const scale = 1 + strength * 0.014 * Math.cos(32 * Math.atan2(x, z));
  foot.setX(i, x * scale);
  foot.setZ(i, z * scale);
}
cupBody.computeVertexNormals();
normalizeProfile(cupBody, 46);
addMesh(cup, 'CupGlaze', cupBody, cobalt);
addMesh(cup, 'CupInside', profile([
  [0.599, 0.75], [0.575, 0.756], [0.552, 0.738], [0.522, 0.643], [0.465, 0.503],
  [0.374, 0.344], [0.22, 0.229], [0, 0.213],
], 40, 96), ivory);
const surface = addMesh(cup, 'CupTea', new THREE.CircleGeometry(0.517, 64), amber);
surface.rotation.x = -Math.PI / 2;
surface.position.y = 0.621;
addMarker(cup, 'CupRim', 0.756);

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
const binary = await new GLTFExporter().parseAsync(scene, { binary: true });
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const document = await io.readBinary(new Uint8Array(binary));
await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const output = new URL('./ceramic-study.glb', import.meta.url);
const encoded = await io.writeBinary(document);
await writeFile(output, encoded);
console.log(`${output.pathname} (${encoded.byteLength.toLocaleString('en')} bytes)`);
