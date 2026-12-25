// The painted stoneware finish, made in the browser so it costs no download. A canvas atlas holds the cut-paper
// planes (cobalt, ultramarine, cyan, a little lemon) for the pot's wall, the cup's wall and the lid, laid out by
// angle and height, exactly the way the slots are (src/lib/teapot-art.ts). The shader adds what a kiln does: fine
// pigment speckle, throwing rings in the normal, glaze pooling above the foot, a bare clay foot ring, and a finish by
// region: a satin body, a glassier shoulder, handle and spout, a matte foot. The belly band the stickers use (0.36 to 1.24 high) is kept blue on blue, so every
// mark on it stays legible; cyan and lemon live on the shoulder, the lower belly, the lid, the spout and the cup.
import * as THREE from 'three';
import { BODY_PROFILE, RIM_Y } from './body-profile.mjs';

export const PALETTE = { cobalt: '#2259b4', ultramarine: '#153381', cyan: '#4baad9', lemon: '#e8d51e', clay: '#d3cbbb', liner: '#e6e7e1' };
const CUP_RIM = 1.26, LID_R = 0.86; // design/tea-editorial/painted-stoneware/blender/teapot_build.py
export type Finish = 'body' | 'spout' | 'lid' | 'knob' | 'cup' | 'liner' | 'cup-liner' | 'lip';
const MODE: Record<Finish, number> = { body: 0, spout: 1, lid: 2, knob: 3, cup: 4, liner: 5, 'cup-liner': 6, lip: 7 };
export function finishOf(name: string): Finish | null {
  return ({ BodyGlaze: 'body', Spout: 'spout', SpoutBore: 'lip', SpoutLip: 'lip', LidDome: 'lid', LidKnob: 'knob', CupGlaze: 'cup', BodyInside: 'liner', LidUnderside: 'liner', CupInside: 'cup-liner' } as const)[name] ?? null;
}

// ---- The atlas: three rows, each the full width so the angle wraps. Pot (half), cup (a quarter), lid (a quarter).
type Pt = [deg: number, h: number];
function mulberry(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function paintAtlas(width: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = width / 2;
  const ctx = canvas.getContext('2d')!, random = mulberry(7), W = width, H = width / 2;
  // A row maps [angle in degrees from the front, height] to pixels; top of the row is the top of the part.
  const row = (top: number, rowH: number, height: number) => ([deg, h]: Pt): [number, number] => [(deg / 360 + 0.5) * W, top + (1 - h / height) * rowH];
  // A cut plane with a torn gouache edge: each side broken into short steps that wander off the line, filled
  // nearly opaque, dragged through with a dry brush inside, and spattered a little past its edge.
  const plane = (to: (p: Pt) => [number, number], points: Pt[], colour: string, alpha = 0.86, rough = 2.2) => {
    const outline: [number, number][] = [];
    points.forEach((p, i) => {
      const [x0, y0] = to(p), [x1, y1] = to(points[(i + 1) % points.length]), length = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(2, Math.round(length / 5));
      let drift = 0;
      for (let s = 0; s < steps; s++) { const f = s / steps; drift = drift * 0.7 + (random() - 0.5) * rough; outline.push([x0 + (x1 - x0) * f - ((y1 - y0) / length) * drift, y0 + (y1 - y0) * f + ((x1 - x0) / length) * drift]); }
    });
    for (const shift of [-W, 0, W]) {
      const path = new Path2D(); outline.forEach(([x, y], i) => (i ? path.lineTo(x + shift, y) : path.moveTo(x + shift, y))); path.closePath();
      ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.fill(path);
      ctx.save(); ctx.clip(path); ctx.lineWidth = 1.2;
      for (let k = 0; k < 26; k++) { // dry-brush drag
        const [x, y] = outline[Math.floor(random() * outline.length)], angle = -0.5 + random() * 0.35;
        ctx.globalAlpha = 0.07 + random() * 0.07; ctx.strokeStyle = random() < 0.5 ? '#ffffff' : '#08133a';
        ctx.beginPath(); ctx.moveTo(x + shift, y); ctx.lineTo(x + shift + Math.cos(angle) * 220, y + Math.sin(angle) * 220); ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 0.28; ctx.strokeStyle = colour; ctx.lineWidth = 1.6; ctx.stroke(path); // pigment gathers at the cut edge
      ctx.fillStyle = colour;
      for (let k = 0; k < outline.length / 3; k++) { const [x, y] = outline[Math.floor(random() * outline.length)]; ctx.globalAlpha = 0.5 + random() * 0.4; ctx.beginPath(); ctx.arc(x + shift + (random() - 0.5) * 9, y + (random() - 0.5) * 9, 0.5 + random() * 1.1, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  };
  // A loaded brush stroke, fat at its start and lifting off to a point.
  const stroke = (to: (p: Pt) => [number, number], from: Pt, end: Pt, thick: number, colour: string) => {
    const [x0, y0] = to(from), [x1, y1] = to(end), dx = x1 - x0, dy = y1 - y0, length = Math.hypot(dx, dy), nx = -dy / length, ny = dx / length;
    const side = (f: number) => thick * (1 - f) ** 0.8 * (0.85 + 0.3 * random());
    const points: [number, number][] = [];
    for (let i = 0; i <= 24; i++) { const f = i / 24; points.push([x0 + dx * f + nx * side(f), y0 + dy * f + ny * side(f)]); }
    for (let i = 24; i >= 0; i--) { const f = i / 24; points.push([x0 + dx * f - nx * side(f) * 0.6, y0 + dy * f - ny * side(f) * 0.6]); }
    for (const shift of [-W, 0, W]) {
      ctx.fillStyle = colour; ctx.globalAlpha = 0.95; ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x + shift, y) : ctx.moveTo(x + shift, y))); ctx.fill();
      for (let k = 0; k < 14; k++) { const f = random(); ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(x0 + dx * f + shift + (random() - 0.5) * thick * 3, y0 + dy * f + (random() - 0.5) * thick * 3, 0.6 + random(), 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  };
  const { cobalt, ultramarine, cyan, lemon } = PALETTE;
  // Pot: a cobalt ground. The sticker band keeps to blue on blue; cyan and lemon on the shoulder and the lower belly.
  ctx.fillStyle = cobalt; ctx.fillRect(0, 0, W, H / 2);
  const pot = row(0, H / 2, RIM_Y);
  for (const [a, b, c, colour, alpha] of [
    [[-200, 1.8], [-110, 1.8], [-150, 0.95], ultramarine, 0.62], [[-70, 0.1], [10, 0.1], [-40, 1.0], ultramarine, 0.5],
    [[40, 1.8], [130, 1.8], [70, 0.82], ultramarine, 0.58], [[110, 0.1], [190, 0.1], [160, 0.9], ultramarine, 0.55],
    [[-120, 0.1], [-60, 0.1], [-112, 0.7], ultramarine, 0.45], [[-20, 1.8], [30, 1.8], [-8, 1.12], ultramarine, 0.5],
  ] as [Pt, Pt, Pt, string, number][]) plane(pot, [a, b, c], colour, alpha, 3);
  for (const [points, colour] of [
    [[[-175, 1.8], [-95, 1.8], [-128, 1.3]], cyan], [[[-45, 1.8], [35, 1.8], [10, 1.31], [-25, 1.36]], cyan],
    [[[65, 1.8], [150, 1.8], [128, 1.33]], cyan], [[[150, 1.8], [205, 1.8], [182, 1.4]], ultramarine],
    [[[-100, 1.8], [-40, 1.8], [-70, 1.34]], ultramarine], [[[5, 1.8], [80, 1.8], [40, 1.42]], ultramarine],
    [[[-150, 0.1], [-80, 0.1], [-108, 0.33]], cyan], [[[-15, 0.1], [70, 0.1], [40, 0.335]], cyan], [[[120, 0.1], [175, 0.1], [140, 0.32]], cyan],
    [[[30, 0.1], [100, 0.1], [92, 0.3]], ultramarine], [[[195, 0.1], [250, 0.1], [215, 0.34]], ultramarine],
  ] as [Pt[], string][]) plane(pot, points, colour, 0.88);
  stroke(pot, [-62, 1.62], [10, 1.42], 15, lemon); stroke(pot, [118, 1.58], [166, 1.38], 11, lemon); stroke(pot, [-150, 0.28], [-112, 0.17], 8, lemon);
  // Cup: no stickers go here, so it carries the collage whole: a cyan ground cut by cobalt and ultramarine.
  const cup = row(H / 2, H / 4, CUP_RIM);
  ctx.fillStyle = cyan; ctx.fillRect(0, H / 2, W, H / 4);
  for (const [points, colour] of [
    [[[-180, 1.3], [-100, 1.3], [-150, 0.45]], ultramarine], [[[-70, 1.3], [20, 1.3], [-10, 0.62]], cobalt], [[[40, 1.3], [110, 1.3], [95, 0.5]], ultramarine],
    [[[130, 1.3], [200, 1.3], [160, 0.7]], cobalt], [[[-120, 0.05], [-40, 0.05], [-55, 0.62]], cobalt], [[[-30, 0.05], [60, 0.05], [45, 0.5]], ultramarine],
    [[[80, 0.05], [170, 0.05], [120, 0.58]], cobalt], [[[-200, 0.05], [-130, 0.05], [-170, 0.5]], ultramarine],
  ] as [Pt[], string][]) plane(cup, points, colour, 0.86, 2.5);
  stroke(cup, [-34, 0.5], [40, 0.27], 11, lemon); stroke(cup, [150, 0.98], [205, 0.74], 8, lemon);
  // Lid, in polar form: angle across, centre at the top of its row, its edge at the bottom.
  const lid = ([deg, r]: Pt): [number, number] => [(deg / 360 + 0.5) * W, (3 * H) / 4 + (r / LID_R) * (H / 4)];
  ctx.fillStyle = cyan; ctx.fillRect(0, (3 * H) / 4, W, H / 4);
  for (const [points, colour] of [
    [[[-160, 0.8], [-60, 0.8], [-120, 0.05]], ultramarine], [[[-10, 0.8], [70, 0.8], [30, 0.2]], cobalt], [[[100, 0.8], [190, 0.8], [140, 0.12]], ultramarine],
  ] as [Pt[], string][]) plane(lid, points, colour, 0.86, 2.5);
  return soften(canvas);
}
// Pigment bleeds a little into the glaze: the crisp collage over a blurred copy of itself, two whole-canvas passes
// (a filter per plane cost seconds on software GL). Blue meets cyan in a controlled soft edge; the cuts still read.
function soften(crisp: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas'); out.width = crisp.width; out.height = crisp.height;
  const ctx = out.getContext('2d')!, k = crisp.width / 2048;
  const W = crisp.width, pass = (blur: number, alpha: number) => { ctx.filter = `blur(${(blur * k).toFixed(2)}px)`; ctx.globalAlpha = alpha; for (const x of [-W, 0, W]) ctx.drawImage(crisp, x, 0); };
  pass(4, 1); pass(0.7, 0.72); // the angle wraps, so each pass blurs across the seam from both sides
  return out;
}

// ---- The shader ---------------------------------------------------------------------------------------------------
const PROFILE_SAMPLES = 40;
const profileRadii = (() => {
  const curve = new THREE.SplineCurve(BODY_PROFILE.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(1600);
  return Array.from({ length: PROFILE_SAMPLES }, (_, i) => { const y = (i / (PROFILE_SAMPLES - 1)) * RIM_Y; return curve.reduce((best, p) => (Math.abs(p.y - y) < Math.abs(best.y - y) ? p : best)).x; });
})();
const hex = (c: string) => new THREE.Color(c); // sRGB in, linear out (three's colour management)
const COMMON = /* glsl */ `
uniform sampler2D uPaint; uniform float uMode; uniform float uProfile[${PROFILE_SAMPLES}];
uniform vec3 uCobalt, uUltra, uCyan, uLemon, uClay, uLiner, uSpeck;
varying vec3 vPaint;
float pHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float pNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pHash(i), pHash(i + vec3(1, 0, 0)), f.x), mix(pHash(i + vec3(0, 1, 0)), pHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(pHash(i + vec3(0, 0, 1)), pHash(i + vec3(1, 0, 1)), f.x), mix(pHash(i + vec3(0, 1, 1)), pHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// One dot or none in each cell of a 3D lattice: round flecks that sit on any surface. Antialiased over the pixel's own
// footprint, and where a fleck would be smaller than about a pixel (the page's actual size, a far turn) it gives way to
// its average tone, so the glaze doesn't sparkle with pinholes as it turns.
float pFleck(vec3 p, float density, float radius) {
  vec3 c = floor(p), l = fract(p);
  vec3 o = 0.3 + 0.4 * vec3(pHash(c + 1.3), pHash(c + 2.7), pHash(c + 5.1));
  float w = length(fwidth(p)) * 0.5 + 1e-4;
  float spot = step(1.0 - density, pHash(c)) * (1.0 - smoothstep(radius - w, radius + w, length(l - o)));
  return mix(spot, density * 3.1416 * radius * radius, smoothstep(0.3, 0.75, 2.0 * w));
}
// The angle round the part, without a seam: of the two cuts (behind, in front) use the one this pixel isn't on.
float pAround(vec2 xz) {
  float a = atan(xz.x, xz.y) / 6.2831853 + 0.5, b = fract(a + 0.5) - 0.5;
  return fwidth(a) <= fwidth(b) + 1e-5 ? a : b;
}
// The atlas, read through a slight wander so no cut edge is a ruled line: pigment soaks into the bisque unevenly.
vec3 pAtlas(float u, float v, float top, float bottom) {
  vec2 w = (vec2(pNoise(vPaint * 7.0), pNoise(vPaint * 7.0 + 11.0)) - 0.5) * vec2(0.006, 0.006) + (vec2(pNoise(vPaint * 23.0 + 3.0), pNoise(vPaint * 23.0 + 5.0)) - 0.5) * 0.0025;
  return texture2D(uPaint, vec2(u + w.x, clamp(v + w.y, top + 0.002, bottom - 0.002))).rgb;
}
float pRadius(float y) { float f = clamp(y / ${RIM_Y.toFixed(3)}, 0.0, 1.0) * ${(PROFILE_SAMPLES - 1).toFixed(1)}; int i = int(floor(f)); return mix(uProfile[i], uProfile[min(i + 1, ${PROFILE_SAMPLES - 1})], fract(f)); }
`;
const PAINT = /* glsl */ `
vec3 gP = vPaint; float gY = gP.y, gR = length(gP.xz), gN = pNoise(gP * vec3(5.0, 9.0, 5.0)), gFine = pNoise(gP * 38.0);
// Fired glaze over pigment: a satin body, a smoother, glassier shoulder where the glaze ran thick over the turn, glassy
// pools above the foot, smooth handle and spout, a matte bare foot.
vec3 gPaint = uCobalt; float gRough = 0.32 + 0.08 * gN, gRings = 0.0, gGlazed = 1.0;
int gMode = int(uMode + 0.5);
if (gMode == 0) {
  bool gHandle = gP.x < -0.4 && gR > pRadius(gY) + 0.05 && gY > 0.25;
  if (gHandle) {
    // the handle: cobalt over ultramarine, one lemon stroke along the outside of its upper turn
    gPaint = mix(uUltra, uCobalt, smoothstep(0.3, 0.7, pNoise(gP * vec3(3.0, 6.0, 9.0))));
    vec2 gQ = gP.xy - vec2(-1.84, 1.0); float gTurn = atan(gQ.y, gQ.x), gOut = length(gQ);
    float gLemon = step(1.7, gTurn) * step(gTurn, 2.55 + 0.1 * gFine) * step(0.6, gOut) * step(abs(gP.z), 0.07 + 0.03 * gFine);
    gPaint = mix(gPaint, uLemon, gLemon);
    gRough = 0.24 + 0.05 * gN;
  } else {
    gRings = 1.0;
    gPaint = pAtlas(pAround(gP.xz), (1.0 - gY / ${RIM_Y.toFixed(3)}) * 0.5, 0.0, 0.5);
    gRough = mix(0.34, 0.2, smoothstep(1.12, 1.5, gY)) + 0.07 * (gN - 0.5);
    float gPool = 1.0 - smoothstep(0.13, 0.24 + 0.03 * gN, gY); gPaint = mix(gPaint, uUltra, 0.45 * gPool); gRough -= 0.14 * gPool; // glaze runs down and gathers above the foot
    if (gY < 0.112 + 0.012 * gFine) { gPaint = uClay; gGlazed = 0.0; }
  }
} else if (gMode == 1) {
  gPaint = mix(uCobalt, uCyan, smoothstep(1.45, 2.0, gP.x + 0.2 * (gN - 0.5))); // cobalt at the root, cyan up the rise
  gRough = 0.26 + 0.05 * gN;
  gPaint = mix(gPaint, uUltra, (1.0 - smoothstep(0.0, 0.2, abs(gP.y - 1.05 - 0.6 * (gP.x - 1.4)) - 0.04 * gFine)) * step(1.5, gP.x) * 0.9);
} else if (gMode == 2) {
  gPaint = pAtlas(pAround(gP.xz), 0.75 + gR / ${LID_R} * 0.25, 0.75, 1.0);
  gPaint = mix(gPaint, uUltra, smoothstep(0.78, 0.85, gR)); // glaze thickens round the lid's edge
  gRough = 0.36 + 0.06 * gN; // a broad sheen across the dome under the coat's window, never a hot spot
} else if (gMode == 3) {
  gPaint = uCobalt;
  gRough = 0.22;
  if (gY > 0.448 + 0.01 * gFine) { gPaint = mix(uClay, uLiner, 0.4); gGlazed = 0.5; gRough = 0.62; } // wiped clean on top, as dipped knobs are
} else if (gMode == 4) {
  gRings = 1.0;
  gPaint = pAtlas(pAround(gP.xz), 0.5 + (1.0 - gY / ${CUP_RIM.toFixed(3)}) * 0.25, 0.5, 0.75);
  gRough = mix(0.34, 0.24, smoothstep(0.7, 1.15, gY)) + 0.06 * (gN - 0.5);
  float gPool = 1.0 - smoothstep(0.11, 0.2 + 0.03 * gN, gY); gPaint = mix(gPaint, uUltra, 0.4 * gPool); gRough -= 0.1 * gPool;
  gPaint = mix(gPaint, mix(uLemon, uLemon * 0.82, gFine), smoothstep(1.228, 1.244, gY + 0.008 * (gFine - 0.5) + 0.004 * (gN - 0.5))); // the one lemon rim, breaking soft
  if (gY < 0.1 + 0.01 * gFine) { gPaint = uClay; gGlazed = 0.0; }
} else if (gMode == 5) {
  gPaint = uLiner; gRough = 0.36 + 0.1 * gN;
} else if (gMode == 6) {
  gRings = 1.0; gPaint = uLiner; gRough = 0.2 + 0.06 * gN; // glazed inside: the wall above the tea catches the window too
  gPaint = mix(gPaint, uCobalt, smoothstep(1.1, 1.125, gY - 0.03 * (gN - 0.5))); // the cup was dipped: blue runs inside the rim
  gPaint = mix(gPaint, mix(uLemon, uLemon * 0.82, gFine), smoothstep(1.226, 1.242, gY + 0.008 * (gFine - 0.5)));
} else {
  gPaint = mix(uCobalt, uClay, 0.42); gRough = 0.55; // the spout's lip, where the glaze breaks thin over the edge
}
gPaint *= 0.93 + 0.12 * gN;
// pigment speckle: sparse, soft dark cobalt flecks under the glaze, a few pale ones; iron in the bare clay
float gDark = pFleck(gP * 46.0, gGlazed > 0.0 ? 0.05 : 0.16, gGlazed > 0.0 ? 0.2 : 0.24), gPale = pFleck(gP * 33.0 + 7.0, 0.018, 0.2);
gPaint = mix(gPaint, gGlazed > 0.0 ? uSpeck : vec3(0.08, 0.07, 0.06), (gGlazed > 0.0 ? 0.5 : 0.8) * gDark);
gPaint = mix(gPaint, uLiner, 0.35 * gPale * gGlazed);
if (gGlazed == 0.0) gRough = 0.86;
`;

// A fired glaze is a clear glassy skin over the pigment: a thin clearcoat carries the windows crisply over the whole
// glazed surface, over the satin sheen of the body beneath, and lifts off where the clay is bare (the foot, the knob's
// wiped top), so the clay and the stickers' matte ink stay distinct from the glaze.
const COAT: Record<Finish, number> = { body: 0.55, spout: 0.55, lid: 0.28, knob: 0.45, cup: 0.55, liner: 0.35, 'cup-liner': 0.4, lip: 0.2 };
// The near-flat lid and the knob face the sun's mirror angle: a slightly softer skin keeps its glint below white.
const COAT_ROUGH: Partial<Record<Finish, number>> = { lid: 0.17, knob: 0.15 };
// The atlas is shared by every painted mesh; each mesh says which finish it wears and where it sits in its part
// (`space`: the mesh's matrix in the frame of the pot, the lid or the cup, so the paint turns and lifts with it).
export function createGlaze(coarse: boolean) {
  const texture = new THREE.CanvasTexture(paintAtlas(coarse ? 1024 : 2048));
  texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.wrapS = THREE.RepeatWrapping; texture.anisotropy = 4;
  const colours = { uCobalt: hex(PALETTE.cobalt), uUltra: hex(PALETTE.ultramarine), uCyan: hex(PALETTE.cyan), uLemon: hex(PALETTE.lemon), uClay: hex(PALETTE.clay), uLiner: hex(PALETTE.liner), uSpeck: hex('#0d1a4d') };
  const api = {
    // A glaze material for a mesh, in place of the one it came with (keeping its name and sides).
    make(from: THREE.Material, finish: Finish, space: THREE.Matrix4) {
      const material = new THREE.MeshPhysicalMaterial({ name: from.name, side: from.side, clearcoat: COAT[finish], clearcoatRoughness: COAT_ROUGH[finish] ?? 0.08 });
      api.apply(material, finish, space);
      return material;
    },
    apply(material: THREE.MeshStandardMaterial, finish: Finish, space: THREE.Matrix4) {
      material.color.set('#ffffff'); material.metalness = 0; // dielectric: all the colour is in the paint
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { uPaint: { value: texture }, uMode: { value: MODE[finish] }, uProfile: { value: profileRadii }, uPaintSpace: { value: space },
          ...Object.fromEntries(Object.entries(colours).map(([k, v]) => [k, { value: v }])) });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uPaintSpace;\nvarying vec3 vPaint;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = (uPaintSpace * vec4(position, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}`)
          .replace('#include <color_fragment>', `#include <color_fragment>\n${PAINT}\ndiffuseColor.rgb *= gPaint;`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(gRough, 0.05, 1.0);')
          .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= gGlazed;\n#endif')
          // throwing rings: a slow ripple up the wall, never quite regular, and a fine unevenness all over; each fades
          // out where it would be finer than the pixels drawing it, so neither crawls as the pot turns
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 upView = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
float ringPhase = gY * (88.0 + 10.0 * pNoise(vec3(gY * 3.0, 0.0, 0.0))) + 6.0 * pNoise(gP * vec3(1.6, 4.0, 1.6));
float ringDepth = gRings * 0.035 * smoothstep(0.25, 0.75, pNoise(vec3(gP.x * 1.2, gY * 7.0, gP.z * 1.2))) * smoothstep(0.16, 0.34, gY) * (1.0 - smoothstep(0.9, 2.2, fwidth(ringPhase)));
float fineDepth = 0.035 * (1.0 - smoothstep(0.35, 0.9, length(fwidth(gP * 31.0))));
normal = normalize(normal + upView * (ringDepth * sin(ringPhase)) + (vec3(pNoise(gP * 31.0), pNoise(gP * 29.0 + 3.0), pNoise(gP * 33.0 + 7.0)) - 0.5) * fineDepth);`);
      };
      material.customProgramCacheKey = () => 'tea-glaze';
      material.needsUpdate = true;
    },
    dispose() { texture.dispose(); },
  };
  return api;
}
