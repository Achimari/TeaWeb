# The stoneware teapot in Blender

The source of `public/models/teapot.glb`. Everything here was modelled for TeaWeb: no stock models, scans, HDRIs, textures or downloaded assets. The painted glaze is not baked into the GLB: the page paints it at load (`src/lib/glaze.ts`). The glaze shader here is only for previews.

| File | What it is |
|---|---|
| `teaweb-teapot.blend` | The editable scene (Blender 5.3). Collections: **TeaWeb Export** (what ships), **TeaWeb Source** (hidden solids that the body's SDF union reads) and **TeaWeb Preview** (camera, paper floor, lights). |
| `teapot_build.py` | Builds every part from numbers. Re-running a stage replaces only that stage's objects. |
| `profiles.json` | The numbers the page and Blender share: the body profile, the rim height, the lid and knob profiles, the opening, the handle's reach and the lid hinge. Written by `scripts/teapot-profiles.mjs` from `src/lib/body-profile.mjs` and `src/lib/lid.ts`. Don't edit it by hand. |
| `previews/` | EEVEE renders at the page's camera direction (0.12, −1, 0.4): `clay-*` (neutral clay, for form) and `glaze-*` (painted cobalt, for the finish), at Home yaw −0.2 and an alternate yaw, plus the lid open. |

## Form

- **Pot:** 252 mm handle to spout, 114 mm to the knob, belly 148 mm across, at about 50 mm a unit.
- **Body:** a thrown body on a low foot ring, with irregular throwing grooves pressed into the wall.
- **Joins:** the body, the handle and the spout's root are one signed-distance union. A closing of 3.5 mm (dilate, then erode) fillets the joins. The voxels are 0.45 mm.
- **Handle:** an open C, joined at two attachments.
- **Spout:** an S-rising, tapered, hollow tube with a visible wall. The bore runs from 72% of its length, and the rounded lip sits 39 mm above the tea.
- **Lid:** seated, with a skirt inside the 0.56-unit opening and a mushroom knob. Its origin is the centre of the rim, which is the page's pivot.
- **Cup:** 78 × 63 mm, with a thick rounded rim, a glazed interior and tea with a meniscus.

## Names are a contract

```
Teapot > BodyGlaze BodyInside BodyTea Spout SpoutBore SpoutLip HitSpout HitSpoutTip
         Lid > LidUnderside LidDome LidKnob KnobTop
Cup    > CupGlaze CupInside CupTea CupRim HitCup
```

- `src/lib/teapot-scene.ts` picks the parts by these names, and `src/lib/glaze.ts` picks the finishes by them.
- `Hit*` are invisible, deliberately fat pick volumes.
- `KnobTop`, `SpoutLip` and `CupRim` are markers.
- Materials export single-sided, except the spout bore.
- Blender is Z-up and the page is Y-up. The exporter's +Y-up option keeps the floor at 0, the turn axis on Y and the front (sticker angle 0) facing the camera.

## Change it, then export

1. Open `teaweb-teapot.blend` and run the script in the Text Editor or the Python console:
   ```python
   exec(open(bpy.path.abspath('//teapot_build.py')).read())
   ```
2. Edit a number in `teapot_build.py` and run one stage, then look at it. The stages are `stage_roots`, `stage_body`, `stage_inside`, `stage_spout`, `stage_lid` and `stage_cup`; `build_all()` runs them all. `measure()` prints the sizes.
3. If you change the body profile or the lid, change `src/lib/body-profile.mjs` or `src/lib/lid.ts`, never the JSON. Then run `node --experimental-strip-types scripts/teapot-profiles.mjs` and rebuild. The stickers bend around the same profile, so they stay on the glaze.
4. Previews: `render_preview('clay' | 'glaze', path, yaw, size, lid_open)`.
5. Export and compress, from the repository root, with Node 24:
   ```sh
   sh scripts/export-teapot.sh            # export the saved .blend as it is
   sh scripts/export-teapot.sh --build    # rebuild every part from the script first, and save the .blend
   ```
   This writes the profiles, runs Blender headless (set `BLENDER` if it isn't in /Applications) and exports the TeaWeb Export collection with modifiers applied, Y-up, normals and no UVs. Then `scripts/optimize-teapot.mjs` runs dedup, weld, simplify (error 0.0005), prune and meshopt into `public/models/teapot.glb`, and prints the bytes and triangles per part.
   On an unchanged `.blend` the export reproduces the shipped file byte for byte: 198,680 bytes and 40,226 triangles. The budget is 50,000.
6. Check:
   - `npm test`. `tests/teapot-model.test.ts` covers the names, the budget, the handle as part of the body, every sticker slot on bare glaze, the cup clearing the turning pot at both its places, and the handle out of the lid's path.
   - The stoneware browser checks: `npx playwright test e2e/stoneware.spec.ts`.
   - Then rebuild the still: `scripts/build-still.mjs`, then `cwebp`, then update `STILL` in `TeapotStage.tsx`.
