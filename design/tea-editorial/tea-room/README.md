# The tea room

The page uses one generated image at [public/room/tea-room.webp](../../../public/room/tea-room.webp). The artwork was generated from the [desktop room capture](qa/realism-after/1440x900-1-rest.png) with the table empty, then encoded as a 1374 × 1145 WebP with `cwebp -q 87 -m 6 -sharp_yuv`. The oak grain, garden, window and chair are all in this image. CSS crops it behind the transparent WebGL canvas and the three transparent fallback images. The live shadow plane and foot contact shadows stay aligned with the ceramics.

Run `node scripts/build-still.mjs http://localhost:3210` against a running build when the vessels, framing or lighting change. A room image replacement only needs a new background and a crop check.

The photograph recedes behind the ceramics: `.room::before` lays it under a soft veil of the paper's light with `saturate(0.8) contrast(0.92) brightness(1.01)`, and each layout closes in on the table through `--room-size`, `--room-x` and `--room-y` (globals.css), so most of the chair leaves the frame and the window becomes a band of garden light above the sill: `auto 120%` at 18% / 72% side by side, `auto 132%` at 34% / 62% on tablets, `auto 118%` at 40% / 82% on phones. The first frame, the 3D scene and the fallback still all sit over this same crop. The ceramic framing and lighting did not change, so the stills were not rebuilt.

## Earlier Blender room

The Blender model and bakes below are retained for reference and reproducible comparisons. The site now loads the WebP for its room.

| File | What it is |
| --- | --- |
| `teaweb-tea-room.blend` | The source (the realism pass, December 2026; the first pass is kept in `bakes/first-pass/`). Collections: **TeaRoom Export** (what ships), **TeaRoom Tabletop**, **TeaRoom Reference** (the pot set, appended from `../painted-stoneware/blender/teaweb-teapot.blend`, never exported), **TeaRoom Preview** (cameras). |
| `room_build.py` | Builds the scene, bakes it and exports it. Every number in the room is set here. |
| `bakes/room.png`, `bakes/tabletop.png` | The baked light (Cycles: direct, indirect, diffuse and emission, no gloss), as the `.blend` references them. |
| `previews/wide.png`, `phone.png`, `landscape.png` | EEVEE previews through the page's own cameras at 1440×900, 390×844 and 667×375. |
| `previews/clay-wide.png` | The same wide view in neutral clay (`clay_preview()`), to judge light and contact without colour. |
| `bakes/first-pass/` | The first pass: its `.blend`, bakes and `room.glb`, for comparison. Its `.blend` looks for `//bakes/room.png`, so open it from the folder above or point its images at the copies beside it. |
| `REALISM-AUDIT.md`, `qa/` | What the realism pass set out to fix, and the before and after captures with their numbers. |

Objects: `TeaTable` (legs and apron), `Tabletop`, `Chair`, `Sideboard`, `WindowFrame`, `RoomWalls`, `RoomFloor` and
`Outdoors` and `Garden` (the view out: a pale sky field and, nearer, a level hedge line, both emission only, so they
light nothing and cast nothing).

## Provenance

Everything here is procedural and made in this repository: geometry from `room_build.py` (bmesh), materials from
shader nodes (boards, grain, plaster, paint, foliage), light from one sun, one sky-fill area light at the window and a
dim world. No downloaded models, textures or HDRIs are used. A Poly Haven oak texture was considered and not used: the
boards shader gives per-board tone and joins that read better at the page's scale, and keeps the licence trail empty.

## Coordinates

These match the pot's file. 1 Blender unit is 5 cm, so the pot is about 25 cm across. Z is up, and the top of the
tabletop is z = 0, which is the pot's floor. glTF turns this into the page's Y-up frame (x, z, −y), so the tabletop is
at y = 0 there too, and the room needs no transform in `teapot-scene.ts`.

- Table: x −13…11, y −3.1…10.9 (its front edge faces the camera), 4 cm top.
- Floor at z −15. Back wall at y 28, ceiling at z 45.
- Window: x −15…2, z −3…37, recessed into the wall with a reveal, a sill and a sash: meeting stiles, a transom at
  z 30 and glazing bars.
- Chair: centred at x 6.9, y 15, turned −14°, back to z 19.5. Sideboard: x 10.5…29.5 against the back wall.
- The reference cup stands at (3.33, 0.78) in Blender, `CUP_TALL` / `CUP_WIDE` in `src/lib/framing.ts`.
- Sun: 36° up, shining toward (0.2, −0.98) in Blender, energy 2.4, angle 4.5° (soft edges), colour `#ffe4c4`. A `SkyFill`
  area light (9000 W, `#dfe7ee`) sits in the window opening, so the window is the room's main source. On the page this is `SUN` in `src/lib/teapot-scene.ts`, so
  the live contact shadows on the tabletop fall the same way as the baked ones in the room.

## Colour path

Blender works in linear Rec.709. The scene's view transform is Standard (no AgX, no look), for previews and bakes
alike. The float bakes are saved through that view with +0.35 stops (`EXPOSURE` in `room_build.py`) as 8-bit sRGB PNG,
then WebP at quality 82 in the GLB. three.js reads them as sRGB textures and draws the room with
`MeshBasicMaterial` and `toneMapped: false`, so the baked pixel is the screen pixel. The pot and cup are lit live and
go through NeutralToneMapping; their environment (the `studio()` room in `teapot-scene.ts`) copies the room's window
as two bright panes, a pale side wall and a dim rear fill, so their highlights come from the same direction as the
baked light. The stills are screenshots of the live canvas, so they share the page's colour exactly.

## Cameras

`PRESETS` in `room_build.py` holds the page's `data-camera` at each size. That is the camera position, then the
turntable frame's left, top, width and height inside the canvas, then the canvas size. `page_camera()` turns this into
a Blender camera with the same projection: a 26° vertical field over the frame and a lens shift for the margin around
it. To refresh a preset, read `data-camera` from `.stage` at that size.

## Rebuild and export

```sh
sh scripts/export-room.sh            # export the saved .blend and bakes as they are
sh scripts/export-room.sh --bake     # bake both textures again (Cycles on the GPU, about three minutes), then export
sh scripts/export-room.sh --build    # rebuild from room_build.py, bake, save, export
node scripts/build-still.mjs         # the three no-WebGL / first-frame stills, from the running build
npm test                             # tests/room-model.test.ts: names, y = 0, budget
```

The export swaps each mesh's procedural material for its baked texture (WebP at quality 82). It then runs
`scripts/optimize-room.mjs` (dedup, weld, prune and meshopt) and writes `public/models/room.glb`.

Without the shell script:
`Blender -b teaweb-tea-room.blend --python room_build.py -- [--build] [--bake] --save teaweb-tea-room.blend --export /tmp/room.glb`,
then run `node scripts/optimize-room.mjs /tmp/room.glb public/models/room.glb`.

To render a preview from inside Blender:

```python
ns = {'__name__': 'room_build'}; exec(open('room_build.py').read(), ns)
ns['glaze_reference'](); ns['render_preview']('previews/wide.png', 'wide', 48)
```

## Budget

| | |
| --- | --- |
| `room.glb` | 267,184 bytes (first pass 246,536), 2,726 triangles (2,446), with two textures: room 2048² (191 kB) and tabletop 2048×1024 (43 kB) |
| Stills | `room-wide.webp` 31.2 kB (26.6), `room-short.webp` 9.0 kB (8.0), `room-stacked.webp` 10.4 kB (9.5) |
| Bake | tabletop about 46 s, room about 150 s (Cycles, 384 samples, Apple GPU) |

The previous renderer drew the room unlit with `MeshBasicMaterial`. The current scene uses its tabletop dimensions for the live shadow plane.
