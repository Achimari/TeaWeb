# TeaWeb responsive layout and painted stoneware study

## Current release

The live site reported `de317a87ec4352acd09e0f190672567a415c15e5`, matching the checked-out revision. The dictionary print, plain background and simple controls are working foundations. The next visual change should make the definition, the ceramics and the sticker action feel like one composition. [Live readiness](https://tea.achimari.top/api/ready)

Eight read-only Chromium viewport checks measured the live page after fonts and the WebGL scene were ready. The table shows viewport coordinates in CSS pixels. Pot width is the site's `data-pot` metric for the body, handle and lid. The canvas also contains the open space, spout, cup and shadows.

| Viewport | Definition start x, y | Canvas x, y, width × height | Pot width | Add stickers x, y |
| --- | ---: | ---: | ---: | ---: |
| 1920 × 1080 | 240, 417 | 852, 84, 916 × 996 | 599 | 852, 1008 |
| 1440 × 900 | 72, 328 | 623, 84, 817 × 816 | 531 | 623, 828 |
| 1100 × 700 | 55, 237 | 476, 84, 624 × 616 | 398 | 476, 628 |
| 1099 × 700 | 55, 84 | 0, 346, 1099 × 336 | 355 | 462, 690 |
| 820 × 1180 | 41, 84 | 0, 330, 820 × 566 | 496 | 323, 904 |
| 390 × 844 | 20, 72 | 0, 272, 390 × 312 | 216 | 20, 592 |
| 320 × 568 | 16, 72 | 0, 253, 320 × 239 | 173 | 16, 499 |
| 667 × 375 | 33, 72 | 263, 16, 404 × 263 | 194 | 263, 287 |

- **The stage and its action are positioned independently.** At 1440 × 900, the ceramics sit near the middle of the page, the tea labels are scattered above and below them, and Add stickers sits at the bottom of the viewport. The wide canvas extends past its own grid area and almost 46 px past the content's right edge. The current CSS pins the button to a viewport-height stage and compensates with separate camera insets. [CSS wide layout](../../../src/app/globals.css#L335) · [Stage insets](../../../src/components/TeapotStage.tsx#L26)
- **Breakpoint changes magnify the jump.** At 1099 × 700 the canvas starts at x=0, y=346. One pixel wider it starts at x=476, y=84. At 820 px the entry and model use different left edges. At 320 px the Last five button begins at y=607 and requires an initial scroll. Grid fit, more compact frame heights and a predictable controls row address these issues together.
- **The object reads as a smooth digital prop.** The current mesh already has a loop handle, open spout, separate lid and foot. The shallow side profile, widely separated cup, prominent cup foot, ivory lip and knob, uniform blue and broad specular gradient read as separate blocks of color. A taller rounded shoulder, slightly irregular ceramic transitions, a less pronounced cup foot, a clear opening and visibly fired glaze would bring the set closer to a physical teapot. [Model generator](../../../scripts/build-teapot.mjs#L77) · [Scene material and lighting](../../../src/lib/teapot-scene.ts#L35)

## Research and application

| Reference | Application to TeaWeb |
| --- | --- |
| [Nielsen Norman Group on visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) | Scale and proximity communicate importance. Give the set the larger region and put its actions right below it. Use one focal area and a calmer reading column. |
| [Tuch et al. on first impressions of websites](https://edoc.unibas.ch/entities/publication/5752512e-9b52-4af9-9140-d07fed6b562e) | The study found that visual complexity affects aesthetic impressions from brief exposure. Keep expressive detail concentrated on the set and make the surrounding controls easy to recognize. |
| [MDN on CSS Grid `minmax()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/minmax) and [container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) | Compute columns from the inner content width. Choose side-by-side only when both columns fit. Use the actual book or controls width to decide internal wrapping. |
| [W3C on reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Verify the definition, scene actions and overlays can be used at 320 CSS px without horizontal page scroll. Let content flow at enlarged text and short heights. |
| [Fitzwilliam Museum stoneware teapot](https://data.fitzmuseum.cam.ac.uk/id/object/12064) and [Museum Wales studio teapot](https://museum.wales/collections/online/object/83e1ba76-7b66-3bfc-b64e-3c641d9391e9/Teapot-and-cover/) | The silhouette reads through an upward spout, open loop handle and seated lid. Use those parts with plausible spacing and contact shadows. Model a handle-to-spout width near 250 mm as a design target. |
| [The Met on Juan Gris’s collage materials](https://www.metmuseum.org/perspectives/juan-gris-book-and-glass) and [Grand Palais on cut-out gouache](https://www.grandpalais.fr/en/magazine/drawing-scissors-henri-matisses-cut-out-gouache-technique) | Carry the user’s irregular blue shapes, pigment edges and sparse lemon accent into the underglaze. Keep the approved background flat and reserve quieter glaze for user stickers. |
| [Khronos on glTF PBR](https://www.khronos.org/gltf/pbr/) and [Three.js perspective camera](https://threejs.org/docs/pages/PerspectiveCamera.html) | Control ceramic color, roughness and normal detail separately. Fit the object in a measured camera rectangle using actual asset geometry. |

## Art direction and generated studies

Keep the approved **Tea.** definition exactly as rendered today, including the serif `[tee]` and true bold italic `noun.`, one rule, selectable serif text and the last sentence on a new line. Use the user’s blue collage for material, asymmetry and color. The portfolio image suggests overlapping cobalt and cyan planes, speckled brush edges, blue-on-blue contrast and a small lemon accent. Transfer those qualities into the ceramic finish first. One restrained fragment behind the set can be evaluated where it has space, isolated from the definition and labels.

| Role | Starting value |
| --- | --- |
| Quiet background and text | `#F8F7F3` and `#18181C` |
| Glaze midtone and dark planes | `#2259B4` cobalt and `#153381` ultramarine |
| Lighter painted plane and occasional fine trim | `#4BAAD9` cyan and `#E8D51E` lemon |
| Pot width × height | Body about 145 mm wide, total about 115 mm high to knob, 245–260 mm handle to spout |
| Cup width × height | About 78 × 63 mm, with a low foot ring, visible interior and a slightly thick, irregular rim |

The pot should have a visible C handle opening, two attached handle roots, a rounded throwing profile with a modest shoulder, a hollow tapered S-rise spout with its own wall thickness, a fitted lid and visible foot contact. Leave the main sticker bands visually quiet. Show how blue glaze pools near seams, with subtle wheel marks and small-scale roughness variation. Use vivid yellow mainly along one fine rim, knob or small brush edge. Put the cup on the shared floor with a small visible gap at rest. Keep the real collision distance through the full turn and lid movement.

- [Ceramic form and material study](ceramic-form-study.png) shows a hero angle and reference views. Use it for silhouette, material and lighting.
- [Desktop and phone composition study](editorial-layout-study-cobalt.png) shows the relationship between the definition, ceramics and action group. The computed grid below governs actual placement and the live UI provides the final copy and UI typography.

The studies are raster references generated with the built-in image tool using the user’s attached artwork. The production set requires an editable model and updated WebP rendered from that model.

**Generation briefs.** For the form study, translate the user's angular blue and yellow painted collage into a satin stoneware teapot and cup, with a large three-quarter view and smaller profile and top views on an off-white studio floor. For the composition study, reuse that exact blue set across a desktop spread and phone stack. Keep the approved live dictionary text and heading, plain off-white canvas, cobalt Add stickers control and nearby tea actions. Let the cobalt, cyan and yellow underglaze carry most of the collage character.

## Calculated layout

All dimensions are CSS pixels at the default text size. `W` is the available viewport inline size excluding a classic scrollbar. `H` is stable viewport height (`100svh` where supported). Use real safe-area insets. The 1440 px content cap and the dimensions below are design choices for this page, computed from the priority and minimum fit of each region. Verify them in rendered layouts with the new model.

```text
m = clamp(16, 0.045 W, 88)
L = max(m, safeLeft,  (W - 1440) / 2)
R = max(m, safeRight, (W - 1440) / 2)
C = W - L - R
g = clamp(12, 0.018 C, 24)       inline gutter
k = clamp(12, 0.025 C, 28)       section gap
t = (C - (N - 1) g) / N         equal track width
x(i) = L + (i - 1) (t + g)      left edge of one-based track i
span(j) = j t + (j - 1) g       width over j tracks
```

Use the first applicable row below. A wide threshold of `C = 960` provides a reading track span of about 390 px and a scene of about 553 px. A short landscape threshold of `C = 576` gives about 184 px to the entry and 380 px to the stage. Tablet mode starts once six of eight tracks give roughly 500 px of scene width. At an enlarged font, where those regions lack room, let the natural flow extend or use the stacked topology.

| Layout | When | Tracks `N` | Reading region | Scene region |
| --- | --- | ---: | --- | --- |
| Short landscape | `H < 560`, `W > H`, `C >= 576` | 6 | `x(1)`, `span(2)` | `x(3)`, `span(4)` |
| Wide | `C >= 960`, `H >= 560` | 12 | `x(1)`, `span(5)` | `x(6)`, `span(7)` |
| Tablet stack | `C >= 680` | 8 | `x(2)`, `span(6)` | `x(2)`, `span(6)` |
| Phone stack | All other cases | 4 | `x(1)`, `span(4)` | `x(1)`, `span(4)` |

Use the reading region at its full width for the wide book and panels. Keep the dictionary rule, heading and body in a shared `min(100%, 36ch)` maximum measure. The masthead spans the content box and stays in document flow. The stage and action group share the same track edges. Side panels on wide viewports use the reading region and leave the stage in the same position. The sheet treatment remains appropriate where the layout stacks or is too short for a side panel.

The horizontal formulas kept all track spans within the content box across 78,516 combinations of viewport dimensions and side insets. Browser rendering should verify the actual CSS, text and overlays after implementation.

```text
S_w = scene region width
B   = measured bottom edge of masthead, at least max(16, safeTop) + 44
F   = max(16, safeBottom) for short landscape, max(24, safeBottom) otherwise
E   = measured entry height, including wrapping
A   = measured controls group height at S_w
a   = 12 px scene-to-actions gap

S_h(wide)  = clamp(260, min(0.61 S_w, 0.62 H), 520)
S_h(stack) = clamp(176, min(0.66 S_w, 0.45 H), 430)
S_h(short) = clamp(154, min(0.61 S_w, H - B - k - F - a - A), 260)

R_h = max(E, S_h + a + A)
sceneTop(side-by-side) = B + max(k, (H - B - F - R_h) / 2)
entryTop(side-by-side) = sceneTop + max(0, (S_h - E) / 2)
entryTop(stack) = B + k
sceneTop(stack) = entryTop + E + k
actionsTop = sceneTop + S_h + a
```

Keep the CTA and three tea actions in reading and focus order, with at least 44 px hit heights. At a stage width of about 446 px the group can start as one 48 px row. Below that, plan one full-width Add stickers button and a secondary row with three controls at a matching height, using 8 px gap. At large text or with a long live badge, measurements and natural wrapping take precedence. Show a long badge on its own line or allow the row to grow. Avoid measuring a control position from the raw window bottom.

### Worked layouts

The following values come from the equations above, with zero safe insets, default text size and a 60 px masthead bottom. Entries use their existing measured heights where needed for the action estimate. Planned controls are 48 px on wide and tablet rows, 96 px on two rows. All decimals are rounded to the nearest pixel for display only.

| Viewport | Layout | Track / gutter | Entry x / region width | Scene x / width × height | Approx. Add stickers y |
| --- | --- | ---: | ---: | ---: | ---: |
| 320 × 568 | Phone | 63 / 12 | 16 / 288 | 16 / 288 × 190 | 455 |
| 390 × 844 | Phone | 80 / 12 | 18 / 355 | 18 / 355 × 234 | 518 |
| 667 × 375 | Short landscape | 91 / 12 | 30 / 194 | 236 / 401 × 176 | 263 |
| 820 × 1180 | Tablet | 81 / 13 | 132 / 556 | 132 / 556 × 367 | 699 |
| 1024 × 768 | Tablet | 102 / 17 | 165 / 695 | 165 / 695 × 346 | `464 + E` |
| 1100 × 700 | Wide | 67 / 18 | 50 / 407 | 474 / 576 × 352 | 526 |
| 1440 × 900 | Wide | 88 / 24 | 65 / 532 | 621 / 755 × 460 | 680 |
| 1920 × 1080 | Wide | 98 / 24 | 240 / 586 | 850 / 830 × 506 | 793 |

At 390 × 844 the estimate moves Add stickers about 74 px earlier while keeping a 234 px artwork frame. At 1440 × 900 it moves about 148 px earlier and sits in the same group as the tea actions. At 320 × 568 the planned group ends at about y=551 at the default text size. Test the actual label and badge combinations there. Ordinary scrolling covers the cases where text raises the controls height.

### Camera and artwork positioning

Reuse the exact full-yaw fitting in `fitTurntable`. With a canvas `S_w × S_h`, start with padding `P = clamp(12, 0.032 S_w, 24)` on each side. The fitter takes the camera slopes corresponding to the pixel safe rectangle, with `tanV = tan(FOV/2)` and `tanH = tanV × S_w/S_h`. For inset `left`, for example, the slope is `(2 × left / S_w - 1) × tanH`. In camera basis a vertex projects horizontally as `(x - cameraX) / (D - z)`. Apply the corresponding bounds on both axes to the turning pot and stationary cup. Feed the visible geometry, including the spout and open lid envelope. Exclude invisible hit meshes. Keep the camera stable at fixed viewport and panel state across yaw. [Current fitter](../../../src/lib/framing.ts) · [Scene insets and projection](../../../src/lib/teapot-scene.ts#L287)

Start around FOV 24–28° and an elevation near 20–24°. Choose resting yaw from the measured silhouette so the handle opening and spout bore are visible at the same time. Check both yaw signs on the actual mesh and use the smallest rotation toward the camera that shows the bore without hiding the handle. Put the cup about 12–32 CSS px from the pot's silhouette at rest if it also clears the 360° sweep in 3D. Measure the gap where the two silhouettes share screen rows because a rectangle can include empty space below the spout. Minimum physical cup placement is constrained at each cup-overlapping height by `cupCenterRadius >= maxPotSweepRadius + cupRadius + clearance`. Test candidate cup positions against actual geometry and the lid motion. Target a group filling about 78–92% of the scene width at rest on wide, tablet and phone layouts. In short landscape, prioritize keeping the whole set and actions visible. Aim for a 16–40 px gap from the lowest visible object to the action group's top.

Centering the entire swept envelope leaves visible slack below the resting pot. To align the resting set with its controls, keep the fitted camera distance `D` and choose a vertical camera center within the valid interval. Let `[a,b]` be the safe bottom/top slopes and use vertex coordinates `y,z` in camera basis. `minSweep` and `maxSweep` use all yaw extrema and the fixed cup, as in the existing fitter. `minHome` uses the actual resting pose and fixed cup.

```text
p_goal = S_h - P - 2
q_goal = (1 - 2 p_goal / S_h) tanV
cameraY_min = maxSweep(y + b z) - b D
cameraY_max = minSweep(y + a z) - a D
cameraY_goal = minHome(y + q_goal z) - q_goal D
cameraY = clamp(cameraY_min, cameraY_goal, cameraY_max)
```

I checked those equations against the current mesh's decoded visible vertices with its lid closed, current yaw and camera basis, and the proposed frame sizes. The constrained alignment moved the desktop geometry-to-actions gap from 82 px to 38 px at 1440 × 900, the tablet gap from 78 px to 32 px at 820 × 1180, and the phone gap from 54 px to 26 px at 390 × 844. This is a geometry calculation. Verify the new set's renders, all lid poses and ground shadows before adopting its final values.

At 1440 × 900 the resulting 755 × 460 canvas has a 707 × 412 camera-safe rectangle before optional optical adjustment. At 390 × 844 the 355 × 234 canvas has a 331 × 210 safe rectangle. Regenerate the still from the same model and composition. Match the still-to-live appearance and bounds on tall and wide layouts. Preserve scroll rotation, manual drag, keyboard turns, reduced motion and a usable flat fallback.

## Implemented (December 2026): verified results and deviations

Measured on the production build in headless Chromium with SwiftShader (no GPU), default text, zero safe insets. `e2e/stoneware.spec.ts` checks these formulas at 17 sizes, thresholds included.

| Viewport | Layout | Scene x / width × height | Add stickers y | Set fill | Lowest ceramic → actions | Cup gap |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 320 × 568 | Phone | 16 / 288 × 190 | 455 | — | — | 13 |
| 390 × 844 | Phone | 18 / 355 × 234 | 518 | 0.92 | 27 | 16 |
| 667 × 375 | Short landscape | 236 / 401 × 172 | 259 | 0.57 | 26 | 9 |
| 820 × 1180 | Tablet | 132 / 556 × 367 | 698 | 0.92 | 34 | 28 |
| 1024 × 768 | Tablet | 165 / 695 × 346 | 697 | 0.72 | — | — |
| 1100 × 700 | Wide | 474 / 576 × 352 | 526 | — | — | — |
| 1440 × 900 | Wide | 621 / 755 × 460 | 680 | 0.87 | 38 | 34 |
| 1920 × 1080 | Wide | 850 / 830 × 506 | 793 | — | — | — |

Before → after (release de317a8 → this change): GLB 168,752 → 186,184 bytes; still 16,752 → 25,950 bytes (738 × 449); median scene-ready (navigation start to `tea:ready`, 5 runs) 156 → 188 ms on desktop, 3,535 → 4,073 ms on a 390 × 844 phone at 4× CPU and 1.6 Mbps / 150 ms. The extra time on the throttled phone is the larger model and painting the glaze atlas (1024 × 512 on coarse pointers) on a slow CPU.

Deviations from the draft:
- Thresholds are written as viewport widths with zero insets (`W ≥ 1055` and `H ≥ 560` wide, `W ≥ 748` tablet, landscape `H < 560` and `W ≥ 633` short). Safe insets narrow the tracks but don't switch layouts.
- `g` and `k` use the content width through `vw`, so the frame height is CSS-only and nothing shifts. Only the masthead bottom `B` and the actions height `A` are measured.
- The short-landscape frame is 172 px tall at 667 × 375, not 176: the planned 48 px actions row became two rows (100 px).
- Callouts are gone. The three tea actions live in the actions row, and a pin on the part shows on hover and focus.
- Set fill falls below 78% where the frame is limited by height (1024 × 768: 0.72; 1440 × 560: 0.65; short landscape: 0.57), because the full turn has to fit the height.
- The cup's distance from the pot is limited by the handle's sweep (cup centre radius ≥ 3.33). At rest it stands at (2.4, 0, 2.36), 9–34 px from the pot. In frames narrower than 1.4 : 1 it moves behind the spout.
- Home yaw is −0.2 rad at every size, not per layout (was 0.42 until the scroll and render audit, SCROLL-AND-RENDER-AUDIT.md).
- Graffiti slot widths were refit so each mark keeps its size on the rounder body. Ids, angles and heights are unchanged.

Still to check on physical devices: a real GPU's look and timing, iOS safe areas (the inset test uses Chromium's emulation), real touch swipes on a phone and a tablet, and an iPhone's dynamic toolbar against `svh`.
