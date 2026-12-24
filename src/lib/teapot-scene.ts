// The teapot and cup on the tea room's table. Loaded lazily with three.js; renders only when something changes.
// The canvas is the whole room layer (globals.css: .room); the set is framed inside the frame (.turntable) as before, by
// one camera whose projection is the frame's own, with the canvas seen as an offset view of it (setViewOffset), so the
// set's framing is the same as when the canvas was the frame and the room around it is in the same 3D space.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CUP_TALL, CUP_WIDE, fitTurntable, type CameraBasis, type Window } from './framing';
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
  camera(): { position: [number, number, number]; frame: Rect; canvas: [number, number]; room: boolean };
  dispose(): void;
};

const FOV = 26;
export const ROOM = '/models/room.glb';
// The afternoon sun, low from behind left, through the room's window (design/tea-editorial/tea-room/room_build.py: SUN_DIR,
// turned Y-up): the direction its light travels. The baked room and the set's live shadows share it.
const SUN = new THREE.Vector3(0.162, -0.588, 0.793).normalize();
// The tabletop, in page units (room_build.py: TABLE): the set's shadows are drawn onto it, and nowhere else.
const TABLETOP = { x: [-13, 11], z: [-10.9, 3.1] } as const;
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

// What the glaze reflects: the tea room itself, roughly. Pale plaster all round, the sunlit oak below (a warm bounce
// that lifts the shadow side), and the room's one window, two tall panes up and behind the set on the left, where the
// room's window is (design/tea-editorial/tea-room: WINDOW, in page coordinates). The window shapes the main highlight;
// there is no studio spot.
function studio(): THREE.Scene {
  const room = new THREE.Scene(), dome = new THREE.SphereGeometry(10, 64, 32), position = dome.getAttribute('position'), colours: number[] = [];
  const top = new THREE.Color('#efebe4'), horizon = new THREE.Color('#d9d0c2'), floor = new THREE.Color('#a48c6e'), c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) / 10;
    (y > 0 ? c.copy(horizon).lerp(top, Math.pow(y, 0.6)) : c.copy(horizon).lerp(floor, Math.pow(-y, 0.5))).toArray(colours, i * 3);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  room.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // A flat panel facing the set, at a distance along a direction.
  const panel = (w: number, h: number, colour: THREE.Color, toward: THREE.Vector3, distance: number, offset = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }));
    const at = toward.clone().normalize().multiplyScalar(distance); m.position.copy(at); m.lookAt(0, at.y, 0);
    m.translateX(offset); room.add(m);
  };
  const pane = new THREE.Vector3(-0.22, 0.42, -0.88); // from the set to the middle of the room's window, up and behind left
  panel(1.7, 4.2, new THREE.Color(1.55, 1.52, 1.44), pane, 8, -1.0); // its two casements, a stile's width apart
  panel(1.7, 4.2, new THREE.Color(1.55, 1.52, 1.44), pane, 8, 1.0);
  // The bright side of the room: the sunlit plaster and the window's reveal, broad and soft, to the viewer's left.
  panel(7, 4, new THREE.Color(0.95, 0.92, 0.86), new THREE.Vector3(-0.9, 0.35, 0.3), 9);
  // The room behind the viewer: plaster in shade, a dim fill so the front of the forms never goes dull.
  panel(10, 5, new THREE.Color(0.62, 0.6, 0.57), new THREE.Vector3(0.3, 0.25, 1), 9);
  return room;
}
// The tea: dark amber where it is deep, warmer where it thins against the wall, and a bright meniscus line where it
// climbs the glaze. Near mirror smooth, so it takes the room's light as liquid does.
function teaSurface() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!, g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#1e0b03'); g.addColorStop(0.72, '#2a1104'); g.addColorStop(0.92, '#4e2207'); g.addColorStop(0.975, '#8a4a16'); g.addColorStop(1, '#b8742e');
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
// A soft dark pool on the floor right under a foot: the contact shadow a shadow map is too coarse to draw.
function contact(radius: number) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!, g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  // Darkest right under the foot ring, falling off fast: the piece sits on the floor rather than hovering over a haze.
  g.addColorStop(0, 'rgba(20,18,16,0.6)'); g.addColorStop(0.62, 'rgba(20,18,16,0.5)'); g.addColorStop(0.74, 'rgba(20,18,16,0.16)'); g.addColorStop(0.9, 'rgba(20,18,16,0.03)'); g.addColorStop(1, 'rgba(20,18,16,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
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
  // The room comes alongside; without it the set still stands, on the page's own colour.
  const roomLoading = loader.loadAsync(ROOM).then((gltf) => { performance.mark('tea:room'); return gltf; }, (error) => { console.warn('The tea room did not load.', error); return null; });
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
  // A 128 px bake without the pre-blur looks the same on the matte glaze and halves the startup bake.
  scene.environment = pmrem.fromScene(room, 0, 0.1, 100, { size: 128 }).texture;
  room.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); object.material.dispose(); } });
  performance.mark('tea:environment');
  // The sun: warm, low from behind left, through the window. It lays the set's soft shadows forward across the wood,
  // the way the bake lays the window's and the furniture's.
  const key = new THREE.DirectionalLight('#ffe4c4', 1.15);
  key.position.copy(SUN).multiplyScalar(-20); key.castShadow = true;
  key.shadow.mapSize.setScalar(coarse ? 1024 : 2048); key.shadow.radius = 14; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 4, far: 40 });
  scene.add(key);
  // The set's shadows fall only on the tabletop, which is in the sun's patch where the set stands: one light, one edge.
  const [tx0, tx1] = TABLETOP.x, [tz0, tz1] = TABLETOP.z;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(tx1 - tx0, tz1 - tz0), new THREE.ShadowMaterial({ color: '#3a230f', opacity: 0.3 }) /* warm and light: the room's bounce fills it */);
  shade.rotation.x = -Math.PI / 2; shade.position.set((tx0 + tx1) / 2, 0.001, (tz0 + tz1) / 2); shade.receiveShadow = true; shade.name = 'TableShade'; scene.add(shade);

  const [gltf, roomGltf] = await Promise.all([loading, roomLoading]).catch((error) => { renderer.dispose(); pmrem.dispose(); scene.environment?.dispose(); throw error; });
  // The room is baked: every surface already carries its light, so it is drawn as it is, and never picked or fitted.
  if (roomGltf) {
    roomGltf.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const baked = object.material as THREE.MeshStandardMaterial;
      object.material = new THREE.MeshBasicMaterial({ map: baked.map, toneMapped: false });
      baked.dispose(); object.matrixAutoUpdate = false; object.updateMatrix();
    });
    roomGltf.scene.name = 'Room'; scene.add(roomGltf.scene);
  }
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
    // Each part gets its own material copies, so a hover can light up one part only.
    object.material = (object.material as THREE.MeshStandardMaterial).clone();
    // The paint is laid out in the frame of the piece it belongs to (the pot, the lid, the cup), so it turns and lifts with it.
    const finish = finishOf(object.name), frame = [lid, cup].find((root) => root.getObjectById(object.id)) ?? teapot;
    if (object.name.endsWith('Tea')) planarUv(object.geometry);
    if (object.name.endsWith('Tea')) Object.assign(object.material, { color: new THREE.Color('#ffffff'), map: teaMap, roughness: 0.12, envMapIntensity: 0.22 });
    if (finish) glaze.apply(object.material as THREE.MeshStandardMaterial, finish, frame.matrixWorld.clone().invert().multiply(object.matrixWorld));
    if (!object.name.endsWith('Tea')) glow.get(partOf(object))!.push(object.material as THREE.MeshStandardMaterial); // lit tea reads as the wrong drink
  });
  scene.add(model);
  const potPool = contact(1.05); teapot.parent!.add(potPool);
  const cupPool = contact(0.52); scene.add(cupPool);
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
  const placeCup = (at: THREE.Vector3) => { cup.position.copy(at); cupPool.position.set(at.x, 0.002, at.z); cup.updateMatrixWorld(true); };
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
    camera: () => ({ position: camera.position.toArray() as [number, number, number], frame: { ...frameBox }, canvas: [canvas.clientWidth, canvas.clientHeight], room: Boolean(roomGltf) }),
    resize(box, insets) {
      const canvasWidth = canvas.clientWidth, canvasHeight = canvas.clientHeight, width = box.width, height = box.height;
      if (!canvasWidth || !canvasHeight || !width || !height) return;
      renderer.setSize(canvasWidth, canvasHeight, false);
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
