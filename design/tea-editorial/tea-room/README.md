# The tea room

The page's background is now an abstract twilight horizon in CSS, with no image: one static layer (`globals.css`, `.room::before`) over a solid fallback `#607a9c`. A warm glow sits behind the handle. Over it, the arc of an ellipse runs from the softly lit floor through a pale blue ridge into deep ink blue. Its brightest part stays behind the shoulder and the spout, so the cobalt silhouette reads against light. It replaces the oak-window photograph described below. That photograph stays in `public/room/` for comparison, but the page no longer requests it, and `/models/room.glb` is not requested either.

**Geometry.** The ellipse is 125% of the room wide and one field tall, centred 52% across and `--arc-y` (1.25) fields down. Its ridge (the 84% stop) is about 41% of the field down at its middle. The field is laid from the room's top on `--field-h`: stacked, the band, the frame and 144px of actions under it (92px on tablets); side by side, `100svh`. So the room may grow under the set (the no-WebGL note, 200% text) without the arc moving against the pottery. Two layouts raise it where the set sits high in a short room: a phone on its side (`--arc-y` 1.2) and phones under 360px (`--arc-y` 1.1, `--arc-ry` 1.04). At 320 × 568 the study had the handle and the spout against dark navy, and at 1440 × 500 the knob.

**Measured** (field luminance behind each point, from the browser's pixels with everything but the field hidden; `qa/abstract-study/probe.mjs`, the same reading `e2e/room.spec.ts` checks; the sky is 0.008 everywhere):

| Viewport | Room | Ridge (left, middle, right) | Pot foot | Cup foot | Handle top | Spout lip | Knob |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1440 × 900 | 1080 × 900 | 469, 369, 451 | 0.42 | 0.46 | 0.44 | 0.57 | 0.20 |
| 1100 × 700 | 775 × 700 | 363, 287, 351 | 0.45 | 0.50 | 0.52 | 0.54 | 0.25 |
| 820 × 1180 | 819 × 649 | 337, 267, 325 | 0.32 | 0.31 | 0.78 | 0.54 | 0.68 |
| 390 × 844 | 390 × 501 | 259, 207, 251 | 0.52 | 0.51 | 0.43 | 0.70 | 0.44 |
| 320 × 568 | 320 × 358 | 121, 82, 114 | 0.50 | 0.45 | 0.58 | 0.67 | 0.57 |
| 667 × 375 | 494 × 375 | 175, 135, 169 | 0.36 | 0.37 | 0.75 | 0.67 | 0.48 |
| 1440 × 500 | 994 × 500 | 235, 181, 225 | 0.44 | 0.43 | 0.48 | 0.63 | 0.16 |

The pottery's size and the camera are unchanged (belly 386 px at 1440 × 900, 157 at 390 × 844, 165 at 667 × 375, 126 at 320 × 568; `data-belly`, `data-camera`).

**Light** (`teapot-scene.ts: studio()`, `framing.ts: SUN`). The glaze reflects a studio of coloured light built in linear light: a dark blue upper hemisphere, a cool blue return from below and one broad, soft, elongated source high behind the set at the left. Beside it, toward the handle, is a dimmer warm edge, and on the cup's side a faint cool fill. The key light and the shadows share that source's direction: `SUN` = (0.3, −1.38, 0.67), about 62° up (42° before), so the spout's shadow ends well above the buttons. Shadows are a deep blue-grey (`#172340`, 30%) and fade to a fifth by 1.5 units from a foot. The contact pools are a cool dark ink. The casement and curtain textures are gone.

**Captures.** `qa/abstract-study/pairs/` holds the before and after pairs: the resting first view at every checked size in Chromium (the GPU), the lid open and no WebGL at 1440 × 900 and 390 × 844, WebKit at both, and a placed sticker after. `compare.mjs` regenerates the full set (rest, half a turn, the lid open, the timer panel, the book, 200% text, no WebGL): `node design/tea-editorial/tea-room/qa/abstract-study/compare.mjs <origin> <dir> [chromium|webkit]`. `handoff-diff.mjs` compares the still with the live set (mean 1.5–1.8 of 255, under 0.31% of pixels differ visibly). The three `.webp` studies beside them are the brief's prepared previews, made with temporary CSS and the old renderer.

## Earlier: the oak-window photograph

The page uses one image, [public/room/oak-window.webp](../../../public/room/oak-window.webp) (1536 × 1024, 132,744 bytes): an empty oak table running from its rear edge to the bottom of the frame, a garden casement behind it on the left with a linen curtain at its side, and a bentwood chair at the right. It is the generated room study supplied with the December 2026 room brief, prepared from the earlier room image, which was in turn generated from the [Blender room capture](qa/realism-after/1440x900-1-rest.png). It ships unchanged; the editable reference is [qa/room-study/tea-room-study.webp](qa/room-study/tea-room-study.webp), and the earlier image (straight-on, parallel board joints and a visible front lip, which disagreed with the camera looking down on the table) is kept as [qa/room-study/tea-room-original.webp](qa/room-study/tea-room-original.webp). It has a new name so the hour-long cache on `/room/*` cannot serve the old photograph under the new crop.

**Landmarks** (fractions of the image, used by `e2e/room.spec.ts` and `qa/room-study/compare.mjs`): the panes end at 0.283 of its height, the sill's front at 0.376, and the table's rear edge falls from 0.363 at the left edge to 0.45 at the right.

**Crop** (`globals.css`, `.room::before`): the photograph as it is, with no veil and no filter, on a box `--room-h` of the room tall that stands on the room's foot, `background-size: cover` at `--room-x` 26%, `--room-y` 50%. So it is never stretched or tiled, is at least that much taller than the room, and on a wide short room grows to reach both sides; `--room-y` only matters then (half its extra height above the room, half below). `--room-h`: 120% side by side (desktop and a phone on its side), 106% on tablets (so the table is not a long empty band behind the set and more of the window shows; the chair's edge comes in at the right), 118% on phones and 128% under 360px. Measured at rest (CSS px in the room, `node design/tea-editorial/tea-room/qa/room-study/compare.mjs`):

| Viewport | Room | Garden ends | Rear edge behind the knob | Knob | Feet (pot, cup) |
| --- | --- | --- | --- | --- | --- |
| 1440 × 900 | 1081 × 900 | 126 | 250 | 307 | 584, 562 |
| 1100 × 700 | 776 × 700 | 98 | 195 | 245 | 433, 418 |
| 820 × 1180 | 820 × 649 | 156 | 234 | 304 | 471, 457 |
| 390 × 844 | 390 × 502 | 78 | 141 | 191 | 301, 292 |
| 320 × 568 | 320 × 358 | 30 | 79 | 77 | 167, 160 |
| 667 × 375 | 495 × 375 | 52 | 104 | 126 | 244, 235 |
| 1440 × 500 | 995 × 500 | 56 | 136 | 142 | 295, 284 |

The pot's foot is projected at (0, 0, 0) and the cup's at (3.33, 0, −0.78) through the page's own camera (`data-camera`: its position, the frame in the canvas and the canvas; the 26° field and `setViewOffset`). Both feet stand well in front of the rear edge everywhere, and the rear edge passes behind the lid, except at 320 × 568, where the set sits so high in a short room that the knob only just reaches it (the sill's front stays above the knob; only a sliver of garden is left under the tear). The room never moves as the pot turns.

Without WebGL the note adds a row under the still, so on stacked and short layouts the room is about 62px taller and the same rule crops it 12–17% closer in; the set still stands on the oak under the window, but at 320 × 568 the sill's front comes about 8px down over the knob. Keeping the live scale there would need the note's height measured in script and the strip it uncovers filled; not done.

**Light, then** (`teapot-scene.ts`, `framing.ts`): the sun came through that window, from behind the set and to its left (`SUN` = (0.3, −0.68, 0.67), about 42° up), so shadows fall forward and a little right and are about as long as the piece is tall. The shadow receiver is fitted to every shadow the set can cast at any yaw with the lid where it is (`shadowFloor()`), so no shadow ends in a straight line on the oak (the old fixed tabletop stopped at z = 3.1, which projected to y 851–903 at 1440 × 900, under the buttons). The glaze's environment has one window: the casement at the back left, its curtain a dimmer glow along the left flank, and a dim pale wall on the shaded side as a white reflector would be.

Run `node scripts/build-still.mjs http://localhost:3210` against a running build when the vessels, framing or lighting change (rebuilt for this pass). A room image replacement needs a new background, a new name, its landmarks above and a crop check (`e2e/room.spec.ts`).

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
