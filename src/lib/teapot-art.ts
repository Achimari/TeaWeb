// The pot's painted surface: slots bent around the shared body profile, and the marks currently on them.
import * as THREE from 'three';
import { BODY_PROFILE } from './body-profile.mjs';
import { SLOTS, type Art, type Slot } from './graffiti.ts';
import { renderMark } from './graffiti-paint.ts';

const profile = new THREE.SplineCurve(BODY_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)))
  .getSpacedPoints(2200).filter((p) => p.y >= 0.2 && p.y <= 1.39).sort((a, b) => a.y - b.y);

export function radiusAt(y: number) {
  let lo = 0, hi = profile.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >>> 1; if (profile[mid].y < y) lo = mid; else hi = mid; }
  const a = profile[lo], b = profile[hi];
  return THREE.MathUtils.lerp(a.x, b.x, (y - a.y) / (b.y - a.y));
}

// A point on a slot, in the pot's own frame: u runs left to right and v bottom to top as a viewer facing it reads it.
export function surfacePoint({ angle, width, bottom, top }: Slot, u: number, v: number, offset = 0.022): THREE.Vector3 {
  const y = bottom + v * (top - bottom), radius = radiusAt(y) + offset, at = angle + (u - 0.5) * width;
  return new THREE.Vector3(Math.sin(at) * radius, y, Math.cos(at) * radius);
}

// A patch of the body's surface, bent around the clay just above the glaze.
function patch(slot: Slot, offset: number) {
  const columns = 56, rows = 32, positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      positions.push(...surfacePoint(slot, u, v, offset).toArray());
      uvs.push(u, v);
    }
  }
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const a = row * (columns + 1) + column, b = a + 1, c = a + columns + 1, d = c + 1;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

export type Mark = { id: string; slot: string; art?: Art };
const LAYERS: Record<string, [offset: number, order: number]> = { 'original-front': [0.014, 1], 'original-back': [0.014, 1], 'original-side': [0.014, 1], 'original-stamp': [0.014, 1] };
const DRY = 0.88, WET = 0.12; // roughness: ink lands glossy and dries matte

// A canvas keeps no colour under clear pixels, so ordinary filtering mixes black into every edge and small marks come
// out thin and dirty. The texture is filtered premultiplied instead, and the ink's own colour recovered here.
function inkMaterial(map: THREE.Texture) {
  const material = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: DRY,
    metalness: 0, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec4 ink = texture2D(map, vMapUv);
      vec3 pure = clamp(ink.rgb / max(ink.a, 0.004), 0.0, 1.0);
      diffuseColor *= vec4(mix(pure / 12.92, pow((pure + 0.055) / 1.055, vec3(2.4)), step(0.04045, pure)), ink.a);`);
  };
  return material;
}

// The marks on the pot. set() brings the pot to a given list, touching only what changed; a held mark stays
// invisible (its ink is still in the air) until reveal() dries it onto the glaze.
export function createPotArt(teapot: THREE.Object3D, invalidate: () => void) {
  const prints = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>();
  const held = new Set<string>(), drying = new Map<string, number>();
  const remove = (id: string) => {
    const print = prints.get(id); if (!print) return;
    print.removeFromParent(); print.geometry.dispose(); print.material.map?.dispose(); print.material.dispose();
    prints.delete(id); drying.delete(id);
  };
  const api = {
    set(marks: Mark[]) {
      const wanted = new Map(marks.map((m) => [m.id, m]));
      for (const [id, print] of prints) if (wanted.get(id)?.slot !== print.userData.slot) remove(id);
      for (const { id, slot, art } of marks) {
        const place = SLOTS[slot], canvas = !prints.has(id) && place ? renderMark(id, art) : null;
        if (!canvas) continue;
        const map = new THREE.CanvasTexture(canvas);
        map.premultiplyAlpha = true; map.anisotropy = 8; // sRGB; decoded in inkMaterial
        const [offset, order] = LAYERS[slot] ?? [0.022, 2];
        const print = new THREE.Mesh(patch(place, offset), inkMaterial(map));
        print.name = `TeaPaint:${id}`; print.userData.slot = slot; print.renderOrder = order; print.frustumCulled = false;
        print.visible = !held.has(id);
        prints.set(id, print); teapot.add(print);
      }
      invalidate();
    },
    hold(id: string) { held.add(id); const print = prints.get(id); if (print) print.visible = false; invalidate(); },
    reveal(id: string, wet: boolean) {
      held.delete(id);
      const print = prints.get(id); if (!print) return;
      print.visible = true;
      if (wet) drying.set(id, 0); else { drying.delete(id); print.material.opacity = 1; print.material.roughness = DRY; }
      invalidate();
    },
    // Advances the drying ink; true while any is still wet.
    step(seconds: number) {
      for (const [id, t] of drying) {
        const next = Math.min(1, t + seconds / 0.45), { material } = prints.get(id)!;
        material.opacity = Math.min(1, next * 4 + 0.25); material.roughness = WET + (DRY - WET) * next * next;
        if (next === 1) drying.delete(id); else drying.set(id, next);
      }
      return drying.size > 0;
    },
    dispose() { for (const id of [...prints.keys()]) remove(id); },
  };
  return api;
}
