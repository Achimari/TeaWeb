# Blender rebuild: QA record (23 December 2026)

Every check ran on the production build (`npm run build`, standalone) against a throwaway database (`e2e/server.ts`, port 3210). WebKit ran over `e2e/https-proxy.ts` (port 3443) because WebKit keeps the Secure member cookie only over HTTPS. Node 24.24, Playwright 1.63, Blender 5.3.1. Chromium renders through SwiftShader (software GL), so timings compare runs here, not real devices.

## Code and assets checked

| Check | Code | `public/models/teapot.glb` | `public/still/teapot.webp` |
|---|---|---|---|
| `before-old-glb/` | 13fe16e plus the line changes, old layout | old generator, sha256 `423e2810cc67…`, ≈ 186 kB | 717 × 333, 21,348 bytes, `45c7e5ba…` |
| `candidate-glb-old-layout/` | same | Blender candidate, `998be380eb71…`, 200,636 bytes, 40,538 triangles | old |
| `after/`, `probe/`, `screens/`, `yaw/` | 13fe16e plus this change | final, `737096048ce8…`, 198,680 bytes, 40,226 triangles (the lid's flange faces corrected) | 823 × 383, 24,066 bytes, `152d6cd5f588…` |

Swapping in the candidate GLB on the old layout moved no measure by more than 1 px, so the asset and the layout are judged apart.

## Composition (`measure-composition.mjs`)

| Size | Frame before → after | Belly px before → after (brief) | Cup / belly | Actions bottom, without → with a "59:59" badge |
|---|---|---|---|---|
| 1440 × 900 | 755 × 460 → 866 × 554 | 291 → **339** (≈ 345) | 0.585 → 0.583 | 728 → 775, badge 775 |
| 1100 × 700 | 576 × 352 → 576 × 369 | 222 → 224 | 0.585 → 0.582 | 574 → 582, badge 582 |
| 820 × 1180 | 556 × 367 → 556 × 445 | 216 → 224 | 0.58 → 0.607 | 746 / **798** → 824 / 824 |
| 390 × 844 | 355 × 234 → 355 × 284 | 138 → **143** (≈ 170) | 0.58 → 0.606 | 618 / **670** → 668 / 668 |
| 320 × 568 | 288 × 190 | 110 | 0.579 | 555 / **605** → 555 / 555 |
| 667 × 375 | 401 × 172 | 135 (≈ 130) | 0.601 | 359 |

- Before, a badge pushed the actions down by 50–52 px on stacked layouts. After, the badge is a tab outside the flow, so nothing moves.
- A portrait frame is bound by its width. It has to hold the pot's full turn (the spout and handle each sweep 2.5 units from the axis) plus the cup, inside one steady camera. The phone belly therefore stops at 143 px, not 170. A cup at (2.45, 0, 2.4) gave 154 px, but the cup then read as large as the pot (ratio 0.674), so the tall cup sits at (3.1, 0, 1.35).
- Home yaw: −0.2 against −0.3654 (`yaw/`). At −0.3654 the handle closes to a hook and the spout swings at the viewer, so −0.2 is kept for Home and the still.

## Turntable (`probe-turntable.mjs`, against `../after/turntable.json`)

| Profile | Buffer before → after | Turn per gesture |
|---|---|---|
| desktop 1440 × 900 @1 (fitted wheel) | 755 × 460 → 866 × 554 | 51.4° → 51.4° |
| desktop @2 | 1510 × 920 → 1732 × 1108 | 25.7° → 25.7° |
| near-fit (3 px overflow) | same as desktop | 51.4° → 51.4° |
| 667 × 375 @3 swipe | 802 × 344 | 37.0° (144 px spacer) → 37.0° |
| 390 × 844 @3 portrait | 710 × 468 → 710 × 568 | 51.4° → 51.4° |
| 820 × 1180 @2 | 1112 × 734 → 1112 × 890 | 51.4° → 51.4° |
| reduced motion | — | wheel turns nothing; drag and keys still turn |
| no WebGL (390 × 844) | — | still 823 × 383 shown; the model is never fetched |

The DPR cap is still 2, so the DPR-3 phone draws 710 × 568.

Time to `tea:ready` at 1440 × 900, comparable `measure-composition` runs: 6,217 ms (old GLB) → 6,407 (candidate GLB) → 6,599–6,666 (new frame). Most of it is the first render under SwiftShader, which scales with buffer area. The 390 × 844 phone runs about 3.7–3.8 s.

## Screens (`capture.mjs`)

`screens/chromium/` and `screens/webkit/` hold, for each of 1440 × 900, 1100 × 700, 820 × 1180, 390 × 844, 320 × 568 and 667 × 375:

- first view
- first turn
- the book
- the line signed out and signed in
- no WebGL

They also hold a 360° turn in 45° steps (`turn-*.png`) and the open lid at 1440 × 900.

The first open-lid capture showed a bug: the lid's flat flange underside had been oriented upward, so the page culled it and only a thin ring of the rim showed. `teapot_build.py` now orients each lid face to its real side, and the GLB was re-exported.
