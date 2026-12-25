// The teapot and cup on the tea room's table. Loaded lazily with three.js; renders only when something changes.
// The canvas is the whole room layer (globals.css: .room); the set is framed inside the frame (.turntable) as before, by
// one camera whose projection is the frame's own, with the canvas seen as an offset view of it (setViewOffset), so the
// set is framed independently of the background image.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CUP_TALL, CUP_WIDE, fitTurntable, shadowFloor, shadowFrustum, shadowRadius, SUN as SUN_AT, type CameraBasis, type Window } from './framing';
import { HOME_YAW } from './rotation';
import { LID_HINGE, lidPose, settle, stepLid, type LidState } from './lid';
import { SLOTS } from './graffiti';
import { createPotArt, surfacePoint, type Mark } from './teapot-art';
import { createGlaze, finishOf } from './glaze';

export type Part = 'spout' | 'body' | 'cup';
export type Insets = { top: number; right: number; bottom: number; left: number };
// Where the frame is inside the canvas, in CSS px.
export type Rect = { left: number; top: number; width: number; height: number };
// Where a part's pin goes on screen, and whether the part is out of sight; and the outlines of the pot and the cup.
export type Box = { left: number; top: number; right: number; bottom: number };
export type Anchor = { x: number; y: number; hidden: boolean };
// A slot as it is on screen, cut into upright slices from its left edge to its right, in viewport pixels.
export type Slice = { x: number; top: number; bottom: number };
export type TeapotScene = {
  setArt(marks: Mark[]): void; // the marks on the pot; only what changed is drawn again
  holdArt(id: string): void; // keep a mark's decal unseen while its ink is in the air
  revealArt(id: string, wet: boolean): void; // show it, drying from glossy to matte if wet
  facing(slot: string): number; // the yaw that turns a slot to the viewer, in [−π, π]
  slotOnScreen(slot: string, yaw: number, slices: number): Slice[]; // where a slot is, or will be, at that yaw
  resources(): string; // geometries and textures held on the GPU, for leak checks
  setYaw(yaw: number): void;
  setLidOpen(open: boolean): void;
  setReducedMotion(reduced: boolean): void;
  setHighlight(part: Part | null): void;
  pick(clientX: number, clientY: number): Part | null;
  // The parts, the outlines of the pot (body, lid and handle) and the cup, and the floor between the pot's body and
  // the cup where the two share rows of the screen, in pixels.
  anchors(): { parts: Record<Part, Anchor>; pot: Box; full: Box; cup: Box; gap: number; ratio: number; belly: number; cupAcross: number };
  // ratio: the cup's apparent width across its belly over the pot's across its own, as projected now.
  resize(frame: Rect, insets: Insets): void; // the frame inside the canvas, and the part of the frame the set may use
  // The camera as framed now: its position (page units, Y-up) and the frame inside the canvas, for matching the
  // Blender room previews and checking the room's registration (design/tea-editorial/tea-room/README.md).
  camera(): { position: [number, number, number]; frame: Rect; canvas: [number, number] };
  dispose(): void;
};

const FOV = 26;
// Afternoon light through the garden window behind the set, from the left (framing.ts: SUN).
const SUN = new THREE.Vector3(...SUN_AT);
// How far the shadow receiver runs past the farthest shadow (framing.ts: shadowFloor): more than the soft edge is wide.
const FLOOR_MARGIN = 0.4;
// At most this many device pixels in the canvas's buffer: the room layer is larger than the old frame, so very large
// windows draw it a little under 2× rather than paying for every pixel (the set is a small part of it).
const MAX_PIXELS = 4.2e6;
// The widest circle of each revolved body, [radius, height] (src/lib/body-profile.mjs; CUP_OUT in design/tea-editorial/painted-stoneware/blender/teapot_build.py).
const POT_BELLY = [1.48, 0.83] as const, CUP_BELLY = [0.78, 1.05] as const;
const partOf = (object: THREE.Object3D): Part => {
  for (let node: THREE.Object3D | null = object; node; node = node.parent) {
    if (node.name.startsWith('Spout') || node.name.startsWith('HitSpout')) return 'spout';
    if (node.name === 'Cup') return 'cup';
  }
  return 'body';
};

// The room's window as the glaze sees it (public/room/oak-window.webp): a casement of two leaves, each with a transom,
// in cream-painted bars, the panes full of a sunlit green garden, bright sky breaking through the leaves near the top
// and the foliage darker below; its edge softening into the plaster as a window does in a satin reflection. Seeded, so every
// visit reflects the same garden. Drawn in sRGB; the panel's colour lifts it above white (HDR).
function casement(): THREE.CanvasTexture {
  const W = 384, H = 208, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  let seed = 11; const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  ctx.filter = 'blur(3px)';
  ctx.fillStyle = '#8f8a7e'; ctx.fillRect(10, 8, W - 20, H - 16); // the painted frame, lit from outside
  const panes = [[24, 20, 160, 52], [200, 20, 160, 52], [24, 82, 160, 106], [200, 82, 160, 106]];
  const garden = ctx.createLinearGradient(0, 20, 0, 188);
  garden.addColorStop(0, '#f3f4e6'); garden.addColorStop(0.3, '#c7cd9f'); garden.addColorStop(0.65, '#8e9a60'); garden.addColorStop(1, '#687244');
  for (const [x, y, w, h] of panes) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = garden; ctx.fillRect(x, y, w, h);
    for (let k = 0; k < 26; k++) { // clumps of leaves, and the sky between them
      const cx = x + random() * w, cy = y + random() * h, r = 6 + random() * 16, light = random() < 0.25 + 0.4 * (1 - (cy - 20) / 168);
      ctx.globalAlpha = 0.35 + random() * 0.3; ctx.fillStyle = light ? '#f7f8e8' : '#4f5d33';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  ctx.filter = 'none';
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
// What the glaze reflects: the tea room of the photograph, simplified, in linear light. Plaster and ceiling in the
// room's own soft shade, so the window stands out in the glaze the way a window does (several times brighter than the
// walls). One source, as in the room: the garden casement up and behind the set on the left, which lies along the
// shoulder, the lid and the tea, with the linen curtain beside it a dimmer glow down the left flank and the handle.
// The sunlit oak below is a warm bounce. On the shaded side, a large dim pale wall answers it, as a white reflector does
// beside a pot by a window: the cobalt turns into shadow but keeps its brush shapes. The room behind the viewer is in
// shade. Each reflection slides over the clay as the pot turns while the room stays put. There is no studio spot.
function studio(): { room: THREE.Scene; dispose(): void } {
  const room = new THREE.Scene(), dome = new THREE.SphereGeometry(10, 64, 32), position = dome.getAttribute('position'), colours: number[] = [];
  const ceiling = new THREE.Color(0.3, 0.285, 0.26), wall = new THREE.Color(0.36, 0.33, 0.29), oak = new THREE.Color(0.42, 0.29, 0.16), under = new THREE.Color(0.1, 0.075, 0.05), c = new THREE.Color();
  const ramp = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / 10, y = position.getY(i) / 10, z = position.getZ(i) / 10;
    (y > 0 ? c.copy(wall).lerp(ceiling, Math.pow(y, 0.8)) : c.copy(oak).lerp(under, Math.pow(-y, 0.5)))
      .multiplyScalar((1.25 - 0.75 * ramp(-0.6, 0.9, x)) * (1 - 0.3 * ramp(0.1, 1, z))).toArray(colours, i * 3);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  room.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // A flat panel facing the set, at a distance along a direction; added on top of the room behind it.
  const panel = (w: number, h: number, map: THREE.Texture, colour: THREE.Color, toward: THREE.Vector3, distance: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: colour, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const at = toward.clone().normalize().multiplyScalar(distance); m.position.copy(at); m.lookAt(0, at.y, 0); room.add(m);
  };
  const glass = casement(), sheer = curtain();
  panel(9, 4.9, glass, new THREE.Color(3.4, 3.3, 3.05), new THREE.Vector3(-0.32, 0.42, -0.85), 8); // the window, back left, where the sun comes from
  panel(3.6, 5.4, sheer, new THREE.Color(1.9, 1.82, 1.64), new THREE.Vector3(-0.97, 0.22, -0.08), 8); // its curtain, at the window's left: light along the left flank
  panel(6, 5, sheer, new THREE.Color(0.42, 0.41, 0.39), new THREE.Vector3(0.8, 0.12, 0.58), 8); // the reflector: soft fill on the shaded side
  return { room, dispose: () => { glass.dispose(); sheer.dispose(); room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); } }); } };
}
// Daylight through a linen curtain: a tall soft panel, brightest in the middle, fading to nothing at its edges.
function curtain(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'blur(9px)'; ctx.fillStyle = '#ffffff'; ctx.fillRect(14, 14, 36, 100); ctx.filter = 'none';
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
// The tea: dark amber where it is deep, warmer where it thins against the wall, and a fine bright meniscus where it
// climbs the glaze. Mirror smooth, so it carries the same window the glaze does, as liquid does.
function teaSurface() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!, g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#1a0902'); g.addColorStop(0.7, '#250e03'); g.addColorStop(0.9, '#46200a'); g.addColorStop(0.965, '#7a3f12'); g.addColorStop(0.985, '#b06d2a'); g.addColorStop(1, '#d9a35a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
// The model's discs carry no UVs (decimation drops them): lay one flat across the disc, centre at (0.5, 0.5).
function planarUv(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingBox(); const { min, max } = geometry.boundingBox!, position = geometry.getAttribute('position'), uv: number[] = [];
  for (let i = 0; i < position.count; i++) uv.push((position.getX(i) - min.x) / (max.x - min.x || 1), (position.getZ(i) - min.z) / (max.z - min.z || 1));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}
// The set's shadows on the oak: warm and light, as the room's bounce fills them, and lighter still the further they
// fall from a foot, as a window's soft shadows are (the pot's foot at the origin, the cup's where it stands): full
// close to the clay, a little over a third of that by 2.6 units out, so a long shadow falls away over the wood
// instead of laying a dark pool under the buttons.
function tableShadow(feet: { pot: THREE.Vector3; cup: THREE.Vector3 }) {
  const material = new THREE.ShadowMaterial({ color: '#3a230f', opacity: 0.32 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uPot: { value: feet.pot }, uCup: { value: feet.cup } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor; uniform vec3 uPot, uCup;')
      .replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', 'float away = min(length(vFloor - uPot.xz) - 0.9, length(vFloor - uCup.xz) - 0.4);\n\tgl_FragColor = vec4( color, opacity * ( 1.0 - 0.62 * smoothstep( 0.0, 2.6, away ) ) * ( 1.0 - getShadowMask() ) );');
  };
  return material;
}
// A dark pool on the floor right under a foot of this radius: the contact shadow a shadow map is too coarse to draw.
// Darkest out to the foot ring's edge, where the clay meets the wood, then gone within a few millimetres, so the piece
// sits on the table rather than hovering over a haze.
function contact(foot: number) {
  const radius = foot * 1.45, edge = foot / radius;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!, g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(26,18,10,0.62)'); g.addColorStop(edge * 0.97, 'rgba(26,18,10,0.66)'); g.addColorStop(edge * 1.04, 'rgba(26,18,10,0.34)');
  g.addColorStop(edge * 1.13, 'rgba(26,18,10,0.12)'); g.addColorStop(edge * 1.28, 'rgba(26,18,10,0.03)'); g.addColorStop(1, 'rgba(26,18,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  pool.position.y = 0.002; pool.renderOrder = -1; pool.name = 'Contact';
  return pool;
}

// onRender runs after every drawn frame; `settled` is true once the lid and the framing have stopped moving.
export async function createTeapotScene(canvas: HTMLCanvasElement, onRender: (settled: boolean) => void): Promise<TeapotScene> {
  // The model downloads and decodes while the renderer and the studio light are set up, not after.
  // performance marks (tea:*) time each step of the startup, for the readiness measurements in the README.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const loading = loader.loadAsync('/models/teapot.glb').then((gltf) => { performance.mark('tea:model'); return gltf; });
  loading.catch(() => {}); // awaited below; this only stops an early failure being reported as unhandled
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  // One buffer scale, fixed for the page's life (so a gesture never resizes it), capped at 2× everywhere: at 1.5× a
  // DPR-3 phone stretched each buffer pixel over two device pixels and the glaze went soft. The scene renders only on
  // demand, so the extra ~78% pixels cost only while it moves (measured: no change in gesture frame time, README).
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / Math.max(1, canvas.clientWidth * canvas.clientHeight))));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer), room = studio();
  // The window has to stay a window in the smoother glaze and the tea: a 256 px bake, without the pre-blur.
  scene.environment = pmrem.fromScene(room.room, 0, 0.1, 100, { size: 256 }).texture;
  room.dispose();
  performance.mark('tea:environment');
  // The sun through the window casts the set's shadows forward across the wood. Its camera is fitted to the set (and
  // refitted as the lid moves), and its filter radius scales with the map, so the edge is as soft on a phone's map as on
  // a desktop's, and clean: five taps over a few texels blend where fourteen dithered.
  const key = new THREE.DirectionalLight('#ffe4c4', 1.15), mapSize = coarse ? 512 : 1024;
  key.castShadow = true;
  key.shadow.mapSize.setScalar(mapSize); key.shadow.radius = shadowRadius(mapSize); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012;
  scene.add(key, key.target);
  // The set's shadows fall on the oak: an invisible receiver under the set, refitted with the shadow camera to hold
  // every shadow the set can cast at any yaw (framing.ts: shadowFloor), so none ends on a straight edge. The oak in
  // the photograph runs on to the bottom of the room, so the receiver never has to stop where the wood does.
  const feet = { pot: new THREE.Vector3(0, 0, 0), cup: new THREE.Vector3(...CUP_WIDE) };
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), tableShadow(feet));
  shade.position.y = 0.001; shade.receiveShadow = true; shade.name = 'TableShade'; scene.add(shade);

  const gltf = await loading.catch((error) => { renderer.dispose(); pmrem.dispose(); scene.environment?.dispose(); throw error; });
  const model = gltf.scene, teapot = model.getObjectByName('Teapot')!, cup = model.getObjectByName('Cup')!, lid = model.getObjectByName('Lid')!;
  const targets: THREE.Mesh[] = [], glow = new Map<Part, THREE.MeshStandardMaterial[]>([['spout', []], ['body', []], ['cup', []]]);
  const glaze = createGlaze(coarse), teaMap = teaSurface();
  model.updateMatrixWorld(true);
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    targets.push(object);
    // Hit volumes are invisible but still raycast, from either side (a ray can enter the spout's open end).
    if (object.name.startsWith('Hit')) { Object.assign(object.material, { colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); return; }
    object.castShadow = true; object.receiveShadow = true;
    // Each part gets its own materials, so a hover can light up one part only. The paint is laid out in the frame of
    // the piece it belongs to (the pot, the lid, the cup), so it turns and lifts with it.
    const finish = finishOf(object.name), frame = [lid, cup].find((root) => root.getObjectById(object.id)) ?? teapot;
    if (finish) object.material = glaze.make(object.material as THREE.Material, finish, frame.matrixWorld.clone().invert().multiply(object.matrixWorld));
    else object.material = (object.material as THREE.MeshStandardMaterial).clone();
    if (object.name.endsWith('Tea')) planarUv(object.geometry);
    // Its own envMap (the room's), so its envMapIntensity counts: three replaces it with scene.environmentIntensity
    // for a material that only borrows scene.environment.
    if (object.name.endsWith('Tea')) Object.assign(object.material, { color: new THREE.Color('#ffffff'), map: teaMap, roughness: 0.05, envMap: scene.environment, envMapIntensity: 0.18 });
    if (!object.name.endsWith('Tea')) glow.get(partOf(object))!.push(object.material as THREE.MeshStandardMaterial); // lit tea reads as the wrong drink
  });
  scene.add(model);
  const potPool = contact(0.87); teapot.parent!.add(potPool); // the foot rings' outer radii (body-profile.mjs; CUP_OUT)
  const cupPool = contact(0.38); scene.add(cupPool);
  const visible = targets.filter((t) => !t.name.startsWith('Hit'));

  const anchorPoints: Record<Part, THREE.Object3D> = { spout: teapot.getObjectByName('SpoutLip')!, body: teapot.getObjectByName('KnobTop')!, cup: cup.getObjectByName('CupRim')! };
  const rimHeight = anchorPoints.cup.position.y;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  const raycaster = new THREE.Raycaster();

  // ---- The lid: one path (src/lib/lid.ts), tipped over whichever edge faces the viewer's back left when it starts to open.
  const seat = lid.position.clone();
  let lidState: LidState = { t: 0, v: 0 }, lidTarget = 0, hinge = 0;
  lid.matrixAutoUpdate = false;
  const poseLid = (matrix: THREE.Matrix4, t: number, around: number) => {
    const { lift, tilt } = lidPose(t), m = new THREE.Matrix4();
    return matrix.makeTranslation(seat.x, seat.y, seat.z).multiply(m.makeRotationY(around)).multiply(m.makeTranslation(LID_HINGE.radius, LID_HINGE.y + lift, 0))
      .multiply(m.makeRotationZ(-tilt)).multiply(m.makeTranslation(-LID_HINGE.radius, -LID_HINGE.y, 0)).multiply(m.makeRotationY(-around));
  };
  poseLid(lid.matrix, 0, 0);

  // ---- Framing: one camera position for every turn angle. It changes only when the lid, available area or cup moves.
  const view = new THREE.Vector3(0.12, 0.4, 1).normalize(); // about 21.5° above the floor
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), view).normalize(), up = new THREE.Vector3().crossVectors(view, right);
  const cameraBasis: CameraBasis = { right: [right.x, right.y, right.z], up: [up.x, up.y, up.z], view: [view.x, view.y, view.z] };
  camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, view));
  // Vertices, sampled once: the pot's in its own frame, the lid's in the lid's frame, the cup's in the cup's.
  const sample = (root: THREE.Object3D, ...skip: THREE.Object3D[]) => {
    const out: number[] = [], v = new THREE.Vector3(), inverse = root.matrixWorld.clone().invert();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.name.startsWith('Hit')) return;
      for (let n: THREE.Object3D | null = object; n && n !== root; n = n.parent) if (skip.includes(n)) return;
      const position = object.geometry.getAttribute('position'), m = inverse.clone().multiply(object.matrixWorld);
      for (let i = 0; i < position.count; i += 3) out.push(...v.fromBufferAttribute(position, i).applyMatrix4(m).toArray());
    });
    return out;
  };
  model.updateMatrixWorld(true);
  const potPoints = sample(teapot, lid), lidPoints = sample(lid), cupPoints = sample(cup);
  const turningPoints = new Float32Array(potPoints.length + lidPoints.length);
  turningPoints.set(potPoints);
  const fixedPoints = new Float32Array(cupPoints.length);
  // The pot's body and handle, without its spout: its outline, and the edge the cup keeps its distance from.
  const bodyPoints = sample(teapot, lid, ...['Spout', 'SpoutBore', 'SpoutLip'].map((name) => teapot.getObjectByName(name)!));

  // Landscape screens set the cup beside the pot, almost level with it, so perspective never makes it the pot's rival
  // (about 0.58 of the belly across); tall screens bring it a little forward, so the set stays large.
  const CUP_AT = { wide: new THREE.Vector3(...CUP_WIDE), tall: new THREE.Vector3(...CUP_TALL) }; // tests/teapot-model.test.ts checks both clear the pot
  const placeCup = (at: THREE.Vector3) => { cup.position.copy(at); cupPool.position.set(at.x, 0.002, at.z); feet.cup.copy(at); cup.updateMatrixWorld(true); };
  let windowNow: Window | null = null, windowFrom: Window | null = null, windowTo: Window | null = null, insetsTo: Insets | null = null;
  let shift: LidState = { t: 1, v: 0 }; // progress from windowFrom to windowTo when the free area changes (a panel opens or closes)
  let reduced = false, lastSize = { width: 0, height: 0, frameWidth: 0, frameHeight: 0 }, frameBox: Rect = { left: 0, top: 0, width: 1, height: 1 };
  let frameDirty = true;

  // The closest framing of the whole turning set (lid wherever it is) plus the cup inside a free area.
  // The resting set sits on the line 2 px above the frame's foot, the closest the sweep allows (framing.ts).
  let homeBottom = -1;
  function fitFor(window: Window) {
    const p = new THREE.Vector3();
    for (let i = 0; i < lidPoints.length; i += 3) {
      p.fromArray(lidPoints, i).applyMatrix4(lid.matrix).toArray(turningPoints, potPoints.length + i);
    }
    for (let i = 0; i < cupPoints.length; i += 3) p.fromArray(cupPoints, i).applyMatrix4(cup.matrixWorld).toArray(fixedPoints, i);
    return fitTurntable(turningPoints, fixedPoints, cameraBasis, window, { yaw: HOME_YAW, bottom: Math.max(window.bottom, homeBottom) });
  }
  function frame() {
    const f = fitFor(windowNow!);
    camera.position.copy(right).multiplyScalar(f.x).addScaledVector(up, f.y).addScaledVector(view, f.distance);
    // The sun's shadow camera holds the set as it is now (the lid where it is), at every yaw, and its shadows.
    const s = shadowFrustum(turningPoints, fixedPoints, SUN_AT, 0.12);
    key.target.position.fromArray(s.target); key.position.copy(key.target.position).addScaledVector(SUN, -s.distance);
    Object.assign(key.shadow.camera, { left: s.left, right: s.right, top: s.top, bottom: s.bottom, near: s.near, far: s.far });
    key.shadow.camera.updateProjectionMatrix(); key.target.updateMatrixWorld(); key.shadow.needsUpdate = true;
    const floor = shadowFloor(turningPoints, fixedPoints, SUN_AT, FLOOR_MARGIN);
    shade.scale.set(floor.x[1] - floor.x[0], 1, floor.z[1] - floor.z[0]); shade.position.set((floor.x[0] + floor.x[1]) / 2, 0.001, (floor.z[0] + floor.z[1]) / 2);
    frameDirty = false;
  }

  // Springs advance by the time between animation frames (the rAF timestamps), so a slow frame still moves at the
  // right pace; a loop starting from rest takes one ordinary frame's step.
  let frameId = 0, lastFrame = 0, drawn = false;
  let wet = false; // ink still drying on the glaze
  const animating = () => wet || !settle(lidState, lidTarget) || !settle(shift, 1);
  const draw = (time?: number) => {
    frameId = 0;
    const seconds = time === undefined ? 0 : lastFrame ? Math.min(0.1, (time - lastFrame) / 1000) : 1 / 60;
    if (time !== undefined) lastFrame = time;
    if (!settle(lidState, lidTarget)) { lidState = reduced ? { t: lidTarget, v: 0 } : stepLid(lidState, lidTarget, seconds); frameDirty = true; }
    if (!settle(shift, 1)) { shift = reduced ? { t: 1, v: 0 } : stepLid(shift, 1, seconds); frameDirty = true; }
    if (windowFrom && windowTo) {
      const s = shift.t, mix = (key: keyof Window) => windowFrom![key] + (windowTo![key] - windowFrom![key]) * s;
      windowNow = { left: mix('left'), right: mix('right'), bottom: mix('bottom'), top: mix('top') };
    }
    wet = art.step(seconds);
    poseLid(lid.matrix, lidState.t, hinge);
    model.updateMatrixWorld(true);
    if (windowNow && frameDirty) frame();
    renderer.render(scene, camera);
    if (!drawn) { drawn = true; performance.mark('tea:first-render'); }
    const moving = animating();
    onRender(settle(lidState, lidTarget) && settle(shift, 1)); // drying ink moves nothing the callouts care about
    if (moving) request(); else lastFrame = 0;
  };
  const request = () => { if (!frameId) frameId = requestAnimationFrame(draw); };

  // Added after the hit targets were collected, so paint is never a click target and never hides a callout.
  const art = createPotArt(teapot, request);

  const project = (point: THREE.Vector3) => { const p = point.clone().project(camera); return { x: (p.x + 1) / 2 * canvas.clientWidth, y: (1 - p.y) / 2 * canvas.clientHeight }; };

  return {
    setArt: art.set, holdArt: art.hold, revealArt: art.reveal,
    facing(slot) { const turn = Math.atan2(view.x, view.z) - SLOTS[slot].angle; return Math.atan2(Math.sin(turn), Math.cos(turn)); },
    slotOnScreen(slot, yaw, slices) {
      const box = canvas.getBoundingClientRect(), turned = new THREE.Matrix4().makeRotationY(yaw).setPosition(teapot.position);
      const at = (u: number, v: number) => project(surfacePoint(SLOTS[slot], u, v).applyMatrix4(turned));
      return Array.from({ length: slices + 1 }, (_, i) => { const top = at(i / slices, 1), bottom = at(i / slices, 0); return { x: box.left + (top.x + bottom.x) / 2, top: box.top + top.y, bottom: box.top + bottom.y }; });
    },
    resources: () => `${renderer.info.memory.geometries} geometries, ${renderer.info.memory.textures} textures`,
    setYaw(yaw) { teapot.rotation.y = yaw; request(); },
    setLidOpen(open) {
      const next = open ? 1 : 0;
      if (next === lidTarget) return;
      if (open && lidState.t === 0) {
        // Tip it over the edge at the viewer's back left, so the opening faces the viewer and the lid is seen in profile.
        const away = right.clone().multiplyScalar(-Math.cos(0.55)).addScaledVector(new THREE.Vector3(view.x, 0, view.z).normalize(), -Math.sin(0.55));
        const local = away.applyAxisAngle(new THREE.Vector3(0, 1, 0), -teapot.rotation.y);
        // Never over the spout (+x) or the handle (−x): keep the hinge within 40° of the pot's sides, so the open lid
        // never stands right above either of them.
        const side = Math.atan2(-local.z, local.x), toward = Math.sin(side) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        const off = Math.atan2(Math.sin(side - toward), Math.cos(side - toward)), limit = (40 * Math.PI) / 180;
        hinge = toward + Math.max(-limit, Math.min(limit, off));
      }
      lidTarget = next; request();
    },
    setReducedMotion(next) { reduced = next; request(); },
    setHighlight(part) {
      for (const [name, materials] of glow) for (const material of materials) { material.emissive.set(name === part ? '#ffffff' : '#000000'); material.emissiveIntensity = name === part ? 0.035 : 0; }
      request();
    },
    pick(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      model.updateMatrixWorld(true);
      raycaster.setFromCamera(new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), camera);
      const hit = raycaster.intersectObjects(targets, false)[0];
      return hit ? partOf(hit.object) : null;
    },
    anchors() {
      const parts = {} as Record<Part, Anchor>;
      // The cup's pin is the right-hand edge of its rim as seen from the camera, clear of the tea.
      anchorPoints.cup.position.set(0, rimHeight, 0).addScaledVector(right, 0.72);
      cup.updateMatrixWorld(true);
      const outline = (points: number[], matrix: THREE.Matrix4, box: Box) => {
        const p = new THREE.Vector3();
        for (let i = 0; i < points.length; i += 9) {
          const q = project(p.fromArray(points, i).applyMatrix4(matrix));
          box.left = Math.min(box.left, q.x); box.right = Math.max(box.right, q.x); box.top = Math.min(box.top, q.y); box.bottom = Math.max(box.bottom, q.y);
        }
        return box;
      };
      const empty = (): Box => ({ left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
      for (const part of ['spout', 'body', 'cup'] as Part[]) {
        const world = anchorPoints[part].getWorldPosition(new THREE.Vector3());
        // A pin dims when its part has turned behind the pot: the first surface on the line of sight belongs to another part.
        raycaster.set(camera.position, world.clone().sub(camera.position).normalize());
        const first = raycaster.intersectObjects(visible, false)[0];
        const hidden = !!first && partOf(first.object) !== part && first.distance < camera.position.distanceTo(world) - 0.05;
        parts[part] = { ...project(world), hidden };
      }
      const pot = outline(lidPoints, lid.matrixWorld, outline(bodyPoints, teapot.matrixWorld, empty()));
      // Row by row (4 px rows): the pot's rightmost point and the cup's leftmost.
      const rows = (points: number[], matrix: THREE.Matrix4, pick: (a: number, b: number) => number) => {
        const out = new Map<number, number>(), p = new THREE.Vector3();
        for (let i = 0; i < points.length; i += 3) { const q = project(p.fromArray(points, i).applyMatrix4(matrix)), row = Math.floor(q.y / 4); out.set(row, out.has(row) ? pick(out.get(row)!, q.x) : q.x); }
        return out;
      };
      const potRows = rows(bodyPoints, teapot.matrixWorld, Math.max), cupRows = rows(cupPoints, cup.matrixWorld, Math.min);
      let gap = Infinity; for (const [row, x] of cupRows) if (potRows.has(row)) gap = Math.min(gap, x - potRows.get(row)!);
      // Apparent diameters: each revolved body's widest circle, measured across the screen through its centre.
      const across = (centre: THREE.Vector3, radius: number) => { const a = project(centre.clone().addScaledVector(right, -radius)), b = project(centre.clone().addScaledVector(right, radius)); return Math.hypot(b.x - a.x, b.y - a.y); };
      const belly = across(teapot.localToWorld(new THREE.Vector3(0, POT_BELLY[1], 0)), POT_BELLY[0]), cupAcross = across(cup.localToWorld(new THREE.Vector3(0, CUP_BELLY[1], 0)), CUP_BELLY[0]);
      // The whole pot as drawn, spout included (pot leaves the spout out: it is the edge the cup keeps clear of).
      const full = outline(lidPoints, lid.matrixWorld, outline(potPoints, teapot.matrixWorld, empty()));
      return { parts, pot, full, cup: outline(cupPoints, cup.matrixWorld, empty()), gap, ratio: cupAcross / belly, belly, cupAcross };
    },
    camera: () => ({ position: camera.position.toArray() as [number, number, number], frame: { ...frameBox }, canvas: [canvas.clientWidth, canvas.clientHeight] }),
    resize(box, insets) {
      const canvasWidth = canvas.clientWidth, canvasHeight = canvas.clientHeight, width = box.width, height = box.height;
      if (!canvasWidth || !canvasHeight || !width || !height) return;
      // Only a new size reallocates the drawing buffer: the fonts settling or the frame's insets changing re-fit, nothing more.
      if (canvasWidth !== lastSize.width || canvasHeight !== lastSize.height) renderer.setSize(canvasWidth, canvasHeight, false);
      // The frame's own projection, the canvas an offset view of it: the set's fit is in the frame's terms, as it was.
      frameBox = { ...box };
      camera.aspect = width / height; camera.setViewOffset(width, height, -box.left, -box.top, canvasWidth, canvasHeight);
      const tanV = Math.tan((FOV * Math.PI) / 360), tanH = tanV * camera.aspect;
      const windowOf = (i: Insets): Window => ({ left: -tanH * (1 - (2 * i.left) / width), right: tanH * (1 - (2 * i.right) / width), bottom: -tanV * (1 - (2 * i.bottom) / height), top: tanV * (1 - (2 * i.top) / height) });
      homeBottom = -tanV * (1 - (2 * (insets.bottom + 2)) / height);
      const next = windowOf(insets);
      // Landscape frames set the cup beside the pot; tall ones bring it forward, so the set stays large.
      placeCup((width - insets.left - insets.right) / (height - insets.top - insets.bottom) < 1.4 ? CUP_AT.tall : CUP_AT.wide);
      // A panel opening or closing glides the set to its new place; a window resize simply re-fits.
      const panelMoved = insetsTo && windowNow && canvasWidth === lastSize.width && canvasHeight === lastSize.height && width === lastSize.frameWidth && height === lastSize.frameHeight && (insets.left !== insetsTo.left || insets.right !== insetsTo.right || insets.top !== insetsTo.top || insets.bottom !== insetsTo.bottom);
      lastSize = { width: canvasWidth, height: canvasHeight, frameWidth: width, frameHeight: height }; insetsTo = insets;
      frameDirty = true;
      if (panelMoved && !reduced) { windowFrom = windowNow; windowTo = next; shift = { t: 0, v: 0 }; }
      else { windowFrom = windowTo = windowNow = next; shift = { t: 1, v: 0 }; }
      if (frameId) { cancelAnimationFrame(frameId); frameId = 0; }
      draw();
    },
    dispose() {
      cancelAnimationFrame(frameId);
      art.dispose(); glaze.dispose(); teaMap.dispose();
      scene.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); for (const m of [object.material].flat()) m.dispose(); } });
      scene.environment?.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
