# Room study: the oak-window room and the live light

The room pass of December 2026. [tea-room-study.webp](tea-room-study.webp) is the editable reference for the shipped [public/room/oak-window.webp](../../../../../public/room/oak-window.webp); [tea-room-original.webp](tea-room-original.webp) is the room it replaced. `1440-preview.webp`, `390-preview.webp` and `667-preview.webp` are the brief's first previews (temporary CSS; their straight shadow cutoff is the defect this pass fixed). The crop, landmarks and light are written up in [../../README.md](../../README.md).

| Folder | What it holds |
| --- | --- |
| `before/`, `after/` | The same poses at 1440 × 900, 1100 × 700, 820 × 1180, 390 × 844, 320 × 568, 667 × 375 and 1440 × 500 (reduced motion, DPR 1, Chromium on the Mac's GPU): rest, a quarter and a half turn, the lid open, and close crops of the foot and handle shadow at 1440 and 390. `report.json` has the camera, the belly, the projected feet and receiver front, the photo's place in the room and the room requests. `after/webkit/` repeats 1440 and 390 in WebKit. `after/*-sticker`, `*-book`, `*-returned`: a real sticker on the pot, the book open, and the set after closing it (a throwaway database). |
| `pairs/` | Before and after side by side for each of those. |
| `handoff/` | The still and the live set at the same frame per layout (`../ceramic-render/handoff.mjs`): wide and short shift by at most 1 CSS px; stacked 3–4 px, by the blue-glaze bounding box at DPR 2. |
| `ceramic-after/` | `../ceramic-render/capture.mjs` against the production build: the same-pose ceramic crops and startup timings. |

Startup and input (production build, Metal, median of three): first render 263 ms desktop, 283 ms retina, 270 ms phone (298, 298 and 288 before), input to frame 16.6 ms (16.5–16.6 before). One room image request, no room model.

Run `node design/tea-editorial/tea-room/qa/room-study/compare.mjs http://localhost:3000 <dir>` (`TEA_GPU=1`, `TEA_ENGINE=webkit`, `TEA_SIZES=1440x900,390x844`) and `node design/tea-editorial/tea-room/qa/room-study/pair.mjs before.png after.png out.png [x y w h] [scale]`.
