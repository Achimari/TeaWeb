---
name: The Tea Party
description: One dictionary entry, Tea., set like the user's framed dictionary print, on a plain off-white page torn open onto a sunlit tea room, where a sculptural cobalt teapot and cup stand on an oak table for the visitor to turn, decorate and use. Add stickers opens a graffiti book; marks drawn in it cross onto the glaze.
colors:
  canvas: "#fbfaf7"
  ink: "#18181c"
  muted: "#55524c"
  line: "#e3e0d9"
  paper: "#ffffff"
  cobalt: "#263b84"
  cobalt-deep: "#1a2a62"
  cobalt-wash: "#e3e3ec"
  cobalt-wash-edge: "#c4c7dc"
  hover-tint: "#efede8"
  quiet-edge: "#cdc9c0"
  spray: "#df6448"
  cream: "#f6edd7"
  glaze: "#2a49ad"
  field-edge: "#8b8578"
  field-fill: "#fffefb"
  error: "#9a2a1d"
typography:
  headword:
    fontFamily: "'Source Serif 4', 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.75rem, 2.1rem + 3vw, 4.75rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.01em"
  pronunciation:
    fontFamily: "'Source Serif 4', 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "clamp(1.125rem, 1rem + 0.5vw, 1.5rem)"
    fontWeight: 400
  part-of-speech:
    fontFamily: "'Source Serif 4', 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontWeight: 700
    fontStyle: italic
  definition:
    fontFamily: "'Source Serif 4', 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "clamp(1.0625rem, 0.98rem + 0.35vw, 1.3125rem)"
    fontWeight: 400
    lineHeight: 1.45
  title:
    fontFamily: "'Source Serif 4', 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "1.75rem"
    fontWeight: 400
  book-title:
    fontFamily: "'Source Serif 4', 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "1.5rem"
    fontWeight: 400
  mark:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    letterSpacing: "0.16em"
  action:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "clamp(3.25rem, 2.4rem + 4vw, 5rem)"
    fontWeight: 600
    fontFeature: "tnum"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
  body-small:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
  note:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
rounded:
  control: "0.375rem"
  input: "0.625rem"
  tile: "0.5rem"
  card: "1rem"
  round: "50%"
  glaze: "0.375rem"
  cover: "0.5rem"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.25rem"
  tap: "2.75rem"
  unit: "8px"
  margin: "max(clamp(16px, 4.5vw, 88px), safe-area inset, (100vw − 1440px) / 2)"
  gap: "clamp(12px, 0.018C, 24px)"
  block: "clamp(12px, 0.025C, 28px)"
  max: "1440px"
components:
  hotspot:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 0.875rem"
    height: "{spacing.tap}"
  hotspot-active:
    backgroundColor: "{colors.cobalt-wash}"
    textColor: "{colors.cobalt-deep}"
  hotspot-badge:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    rounded: "0.25rem"
    padding: "0.15rem 0.45rem"
  account:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "{spacing.tap}"
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0 1.125rem"
    height: "{spacing.tap}"
  button-quiet:
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 1.125rem"
    height: "{spacing.tap}"
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    height: "{spacing.tap}"
  mode-switch:
    backgroundColor: "{colors.hover-tint}"
    rounded: "{rounded.cover}"
  preset:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.tile}"
    height: "3.25rem"
  input:
    backgroundColor: "{colors.field-fill}"
    rounded: "{rounded.input}"
    height: "{spacing.tap}"
  panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
    padding: "1.25rem"
    width: "24rem"
  panel-sheet:
    rounded: "{rounded.card}"
    height: "min(25rem, 55dvh)"
  book:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.cover}"
    width: "min(clamp(22.5rem, 33vw, 30rem), 40vw)"
  add-stickers:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: "3rem"
  add-stickers-open:
    backgroundColor: "{colors.cobalt-deep}"

---

# Design System: The Tea Party

## Overview

**Creative North Star: "Tea., as the framed print sets it."**

The active brief (December 2026) is the user's framed **Tea.** dictionary print. Its typography and hierarchy are the reference; the frame itself is not reproduced. The earlier magazine studies in `design/tea-editorial/` still describe the pottery and the spread's composition, but not its paper, ruling, margin, pencil marks or angular type, which are retired.

A plain, barely warm white page (`#fbfaf7`) with dark type and nothing drawn on it. It carries one dictionary entry, set as live, selectable text: **Tea.** in a quiet serif, "[tee] ***noun.***" (upright brackets, a true bold italic part of speech), one fine dark rule, and the definition in an upright serif: "a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water." with "the ultimate comfort drink." on its own line. Beside it stands the sculpture: an original hand-thrown teapot and its cup, painted in gouache blues with a little lemon, modelled in Blender (`design/tea-editorial/painted-stoneware/blender/`), starting bare. Space, the grid and the pottery's own shadows compose the page; the sculpture is the first thing the eye lands on.

One strong action sits by the set: **Add stickers**, a plain cobalt button. It opens the graffiti book, which holds every mark. The three tea actions, **Tea timer**, **Join the line** and **Last five**, are quiet buttons in the same row, under the set at every size. Each one's part still answers a click, and a pin shows the part when its button is hovered or focused.

The interface is quiet. "The Tea Party" is a small utility masthead; the account button is outlined and secondary. Cobalt marks what you can act on; vermilion is only in the artwork. Nothing moves unless the visitor moves it.

**Key characteristics:**
- A neutral off-white page, near-black ink, editorial cobalt. No ruling, margin rule, orbit marks or ornamental strokes.
- One self-hosted serif, Source Serif 4 (SIL OFL), in two files: upright 400 and bold italic 700, for the entry and the panel and book titles. Controls, labels and running text use the system sans.
- Plain rectangular controls with one modest radius (0.375rem), clear text, visible focus, 44px targets.
- One safe-area-aware grid (12/8/6/4 tracks) on a content box of at most 1440px; the formulas are in Layout.
- The 3D set is framed once for a full turn inside the measured free area. The camera doesn't move when the book or a panel opens.
- The dictionary page is torn open, vertically beside the entry on wide screens and in a shallow horizontal tear on narrow ones, onto one fixed, sunlit tea room (oak table, a chair, a sideboard, a recessed window). The room is quieter than the ceramics, never moves and is never picked.
- A still of the same room and set (one per layout) stands in while the scene loads and wherever WebGL can't run; such a browser downloads neither three.js nor the models.
- Every hit area is at least 44px. Reduced motion makes everything instant and turns off scroll- and wheel-to-turn.

## Colors

### Primary
- **Cobalt** (cobalt): Add stickers, badges, primary buttons, the running clock, the Last five heading line, focus outlines, links, the placement action and the placed dot, your own place number.
- **Deep Cobalt** (cobalt-deep): hover and active states; Add stickers while the book is open.
- **Cobalt Wash** (cobalt-wash) with **Wash Edge** (cobalt-wash-edge): hover fill of the tea buttons and preset tiles; your own row in the line; the ring around a just-published mark.

### The page
- **Canvas** (canvas): the page and `theme-color`. The 3D canvas is transparent over it.
- **Ink** (ink): the entry, its rule, titles and body text, and the hue of every shadow.
- **Muted** (muted): the masthead name, ledes, notes, bylines, times, the moderation disclosure.
- **Paper** (paper): white sheets on the page: the book's pages, panel cards, the tea buttons.
- **Cream** (cream) on **Glaze** (glaze): the pot's paint on its clay; only on the book's tiles and the drawing sheet.
- **Hairline** (line), **Field Edge**, **Field Fill**, **Quiet Edge**, **Hover Tint**: borders, inputs and quiet surfaces.
- **Kiln Red** (error): validation and "can't be reached" messages, and the one destructive action (Delete sticker, Delete permanently).
- Under `prefers-contrast: more`, muted and line darken.

### Named rules
**The Glaze Is the Action Rule.** Cobalt means "you can act on this" or "this is yours".

**The Object Carries the Colour Rule.** Interface surfaces stay white and hairline. Saturation belongs to the teapot and the marks.

## Typography

**Entry serif:** Source Serif 4, self-hosted through `next/font/local` (`src/app/fonts/source-serif-4-400-latin.woff2` and `source-serif-4-700-italic-latin.woff2`, about 20 kB each, SIL OFL, licence beside them), exposed as `--font-serif`, with a metric-adjusted Times New Roman fallback, then Iowan Old Style, Georgia and the generic serif. `font-synthesis: none` on the entry, so only real styles are drawn.
**Controls and body:** the system UI sans.

- **Headword** (400, `clamp(2.75rem, 2.1rem + 3vw, 4.75rem)`, 1, -0.01em): the h1 "Tea." Compact, with visible serifs and a quiet weight.
- **Pronunciation** (400, `clamp(1.125rem, 1rem + 0.5vw, 1.5rem)`): "[tee]" upright, then "noun." in true bold italic (`<b><i>`), over one 1px ink rule.
- **Definition** (400, `clamp(1.0625rem, 0.98rem + 0.35vw, 1.3125rem)`/1.45, at most 36ch): the two sentences, the second on its own line (`<br>`), exact casing and punctuation; the first wraps naturally.
- **Mark** (sans 600, 0.75rem, 0.16em, uppercase, muted): "The Tea Party".
- **Action** (sans 600, 1.0625rem): **Add stickers**. **Label** (sans 600, 0.9375rem): the tea buttons and the account.
- **Title** (serif 400, 1.75rem): panel headings; **book title** (serif 400, 1.5rem).
- **Display / Clock** (sans 600, tabular, cobalt): the running timer.
- **Body** 1rem/1.5; **body-small** 0.9375rem; **note** 0.8125rem/1.4; field labels 0.875rem 600.

The fallback is checked: with the woff2 files blocked, the entry keeps its words and line breaks, stays a serif and nothing scrolls sideways at 320 or 1440 (`e2e/magazine.spec.ts`).

**The Tabular Time Rule.** Every number that counts (clock, badges, places, times, page numbers) uses tabular numerals.

## Layout

**The grid** (`design/tea-editorial/painted-stoneware/LAYOUT-AND-FORM.md`). One grid for every size. Margin `m = max(clamp(16px, 4.5vw, 88px), safe-area inset, (W − 1440px)/2)` each side; content `C = W − L − R`; gap `g = clamp(12, 0.018C, 24)`; block space `k = clamp(12, 0.025C, 28)`; a track is `t = (C − (n−1)g)/n` and `span(j) = j·t + (j−1)g`. `--C`, `--g` and `--k` are CSS custom properties; the page measures only the masthead's bottom (`--B`) and the actions' height (`--A`). The media queries test the viewport's width with zero insets, so a safe-area inset narrows the tracks but never changes the arrangement.

**The frame.** The set stands in one bounded frame (`.turntable`, `--S` tall, the width of its span) with its actions directly under it (`--a` = 12px). Its height comes from the same formulas in CSS, so the entry and the frame never wait on a measurement and nothing shifts. Wide `S = clamp(260, min(0.64·span(7), 62svh), 520)`, and on large desktops (1280×760 and up) `clamp(260, min(0.64·span(8), 64svh), 560)`; tablet and phone `clamp(176, min(0.8·span, max(0.66·span, 0.66·span + 0.4·(100svh − 620px)), 45svh), 460)`, so a tall screen gives the frame more height without crowding a short one; short landscape `clamp(154, min(0.61·span(4), 100svh − B − k − F − a − A), 260)`.

**Phones (under 748px).** Four tracks, one column in reading order: masthead, the entry (at most 36ch), the frame (355×284 at 390×844, belly 157px: the set reaches past the frame into the room band), then the actions. At 390×844 Add stickers starts at y≈568, at 320×568 at y≈455, both in the first view. A portrait frame is bound by its width, which must hold the pot's full turn (spout and handle each sweep 2.5 units from the axis) and the cup, so the belly stays near 157px there rather than 170.

**A phone on its side (633px and wider, under 560px tall, landscape).** Six tracks: the entry on tracks 1–2, the frame and its actions on 3–6, both starting level; the first view holds it all (401×172 at 667×375).

**Tablets (748–1054px, or wider but under 560px tall in portrait).** Eight tracks; the entry and the frame both on tracks 2–7 (556×367 at 820×1180).

**Stacked scrolling (everything not wide, at least 560px tall).** The page is at least 134svh tall, so the page's own scroll turns the pot both ways: about 290px of travel at 390×844 and 400px at 820×1180. The frame is not sticky (a sticky grid item can't leave its grid area).

**Scroll ownership.** One owner per gesture. A page with under 32px of travel counts as fitted (rounding and incidental overflow are not travel): there the wheel or trackpad anywhere over the spread's ordinary content (the definition, the set, the quiet page) turns the pot, cancelled so the page stays put; controls, the masthead, the book, the panels, links, fields, a live text selection, ctrl-wheel zoom and uncancellable events keep their native handling, and a sideways swipe turns the pot only over the set. With 32px or more, the page scrolls natively and only the distance it actually scrolls turns the pot, once. A touch screen whose spread fits (wide, or a phone on its side) gets a spacer after the spread of `clamp(144px, 24svh, 200px)`, so a finger's swipe has real travel: 144px (37°) at 667×375. The first view is laid out exactly as without it.

**Wide (1055px and up, at least 560px tall).** One screen. Twelve tracks: the entry on 1–5, the frame and its actions on 6–12; from 1280×760 up the entry takes 4 tracks and the frame 8 (866×554 at 1440×900, belly 339px), both starting level at `B + max(k, (100svh − B − F − S − a − A)/2)`, so the set and its actions sit as one block, centred in the free height.

**The open book (wide).** It takes the reading region, five tracks wide, where the entry was (the entry is hidden while it is open). The frame and its actions stay where they were: the camera doesn't refit. A tea panel takes the same region.

**The open book (narrow).** A modal sheet over the page; see the book below. Resized across the wide threshold while open, it becomes the sheet and takes the focus if it was outside; back wide, the focus stays where it is.

**Framing.** The free area is the frame less one padding `P = clamp(12, 0.032·span, 24)` on each side, less a reach the set may take past the frame where the room has space: `--lift` at the top (the wall above), `--reach-left` and `--reach-right` (registered lengths on `.turntable`, read by the fit). Wide, the set reaches 0.15·S up, 22px left and up to 64px right (never more than the page margin, so the cup stays about a gutter from the screen's edge); stacked, `band − 40px` up and 16px each side; a phone on its side 11px up and 12px right. The belly: 386px at 1440×900 (339 before the room pass), 157px at 390×844 (142), 148px at 667×375 (135). The camera fits the full rotational envelope of the pot (with the lid where it is) plus the cup, so no yaw ever clips and the camera never moves or zooms with yaw. Vertically it is set down, within what still fits, so the resting set's lowest point sits 2px above the bottom padding: the set rests on its actions. It refits only when the lid, the frame or the cup placement change.

**Home view.** Yaw −0.2 rad at every size (`HOME_YAW`, `src/lib/rotation.ts`), turned a little toward the viewer: the spout's bore opens, the handle's eye stays an open C and the spout stands clear of the cup. The still and the Home key use the same pose. The cup stands right of the pot and a little behind it, at (3.33, 0, −0.78) in every frame (`CUP_WIDE` and `CUP_TALL`, `src/lib/framing.ts`): the closest it can stand while clearing the pot's sweep below the rim (2.50 units, plus the cup's 0.78 wall), with the spout's tip passing over its rim. Set back, it reads 0.51 of the pot's belly at every size (`data-cup-ratio`; e2e checks 0.50–0.62), so it stays smaller. Pulled forward, the pot shrank to make room (351px at 1440×900); set further right, the spout overlapped it. Both clear the full sweep of the spout and the handle (`tests/teapot-model.test.ts`). −0.3654 was compared and rejected: the handle closes to a hook and the spout swings at the viewer (`qa/blender-rebuild/yaw/`). With the cup set back, the lowest point of the sweep is the handle's foot swinging forward, so up to about a tenth of the frame stays as floor under the resting set.

**The Fit Not Clip Rule.** Fit the screen by layout, never by hiding content. When the page is taller than the screen, it scrolls natively.

**The Book Doesn't Cover the Pot Rule.** On wide screens the open book and the pot are side by side; only ink crosses between them. On narrow screens the book is a sheet over the pot: a placement is confirmed on the page, and **See it there** closes the sheet to show it.

## Elevation & Depth

- **Book rest:** the cobalt-cloth boards (a fine weave, one dark outline) stand 8px proud of the paper, 10px at the fore-edge and 22px at the spine, where a rounded spine and a hinge groove meet the paper; the cream text block is one continuous sheet, with a few sheet lines inside the board at the fore-edge and the foot and a shade along the bound edge; one soft shadow `0 22px 36px -18px` ink at 55% and a 2px contact shadow lay it on the table. The gutter is a warm shade where the pages curve in.
- **The tear:** the paper's torn edge carries a soft drop shadow onto the room, and a fringe of broken fibres lighter than the paper.
- **Panel lift:** `0 30px 60px -24px` ink at 35%. Under the account card, the floor's colour at 55% rises over everything behind it.

### Scene and materials (not UI tokens)
- Renderer: NeutralToneMapping; the canvas is the whole room layer behind the tear, and the camera keeps the turntable frame's projection inside it (`setViewOffset`), so framing is unchanged. Pixel ratio capped at 2 (and at 4.2 megapixels for the larger canvas) everywhere and fixed for the page's life (a gesture never resizes the buffer). It renders only when something changes. A DPR-3 phone at 390×844 draws 710×468 (was 532×351 at the old 1.5 cap).
- **Room** (`design/tea-editorial/tea-room/`, `public/models/room.glb`, 267 kB, 2,726 triangles): pale oak boards on the table and floor, a slatted oak chair, a walnut sideboard, plaster walls, and a recessed window with reveal, sill, sash and glazing bars onto a pale sky and a level hedge. Baked in Cycles and drawn unlit, in the pot's own coordinates (the tabletop is y = 0); not raycast, not in the fit. Afternoon sun at 36° through the window (`SUN`, `#ffe4c4`) is the one key light, with sky fill from the window. Stacked, the room ends 36px under the actions, where a second, turned tear gives the paper back.
- Light: the pot's environment is the room itself, simplified (`studio()` in `teapot-scene.ts`): two bright panes where the window is (back left, high), a pale side wall to the left and a dim rear fill, over a warm plaster dome with an oak floor tone. So each form carries the window's highlight from the same side as the baked light. The sun (`#ffe4c4`, 1.15) lays the turning set's soft shadow (radius 14) on the tabletop (a ShadowMaterial the size of the tabletop, warm brown `#3a230f` at 30%, matched to the baked furniture shadows), and a radial contact pool, darkest right under the foot ring and falling off fast, sits under the pot and the cup.
- **Tea:** dark amber, deepest at the centre, warmer where it thins against the wall, with a bright meniscus line; near mirror smooth (roughness 0.12, environment 0.22). The model's discs carry no UVs, so the scene lays a planar one at load.
- **Painted finish** (`src/lib/glaze.ts`): an original gouache scheme painted at load into one canvas atlas (2048×1024, 1024 on coarse pointers): cobalt `#2259b4`, ultramarine `#153381` and cyan `#4baad9` planes with torn edges and dry brush, and lemon `#e8d51e` used sparingly (a few strokes on the shoulder and lower belly, the cup's rim, the handle). The front and the sticker band stay quieter blue on blue. Once painted, the atlas is laid over a 4px-blurred copy of itself (two whole-canvas passes that wrap across the seam), and the shader reads the atlas through a slight wander, so cut edges are irregular and blue meets cyan in a controlled soft edge. A shader adds speckle, uneven intermittent throwing rings in the normal (their depth and pitch wander and they fade out toward the foot), glaze pooling, roughness variation, soft-breaking lemon rims and the bare clay foot; all dielectric. Every descending blend is written `1 − smoothstep(low, high, x)` (GLSL leaves reversed edges undefined; `tests/glaze.test.ts`).
- Camera: 26° FOV, looking along (0.12, 0.4, 1); position solved from the frame.
- **Model** (`design/tea-editorial/painted-stoneware/blender/teapot_build.py`, Blender 5.3; export with `scripts/export-teapot.sh`): a hand-thrown body (`src/lib/body-profile.mjs`) with an upright shoulder and a foot ring, one signed-distance surface with filleted joins for the body, the S-rising tapered spout (hollow bore, visible wall) and the open C handle; a seated lid with a mushroom knob; a low-footed cup with a visible wall and tea below the rim. Pot 252mm handle to spout, 114mm high to the knob, body 148mm; cup 78×63mm. 199 kB, 15 meshes, 40,226 triangles (budget 50,000). Scene contracts kept: Teapot, BodyGlaze, Lid, Spout, SpoutBore, HitSpout, HitSpoutTip, HitCup, SpoutLip, KnobTop, CupRim.
- **Painted surface:** `src/lib/body-profile.mjs` is the belly's profile; every slot in `src/lib/graffiti.ts` keeps its ID, angle and heights; widths were refit (December 2026) so each mark keeps its size on the rounder body, so saved placements land in the same place. A test checks that every slot lies on the bare glaze, clear of the spout's root, the handle and the lid.
- **Stills** (`public/still/room-wide.webp` 1381×1260 31 kB, `room-short.webp` 615×495 9 kB, `room-stacked.webp` 510×706 10 kB): the room and set at the home view, rendered from the running scene by `scripts/build-still.mjs` and chosen by layout through `<picture>`; CSS registers each still's frame onto the turntable. It stands in during loading and when WebGL is unavailable, never in the tab order, decorative (`alt=""`): the buttons carry the meaning.

## Shapes

Plain shapes. Every control (Sign in, Add stickers, the three tea buttons, panel buttons, the mode switch's halves) is a rectangle with the same modest 0.375rem radius; no clipped or cut corners. The book's cover and its glaze tiles keep 0.5rem and 0.375rem, panels 1rem, inputs 0.625rem; circles for pins, icon buttons and the close button.

## Components

### Masthead
"The Tea Party" in small spaced muted caps at the left; the account at the right, a secondary outlined button ("Sign in", the member's display name, or "Account" while unsure). Nothing else.

### The entry
An `<article>` labelled by the h1: **Tea.**, "[tee] ***noun.***", the rule, the definition. Real, selectable text in reading order before the set. Its blocks are measured, so the set is framed clear of them.

### Add stickers
The one strong action: a plain cobalt button (0.375rem radius), white sans 600 text, a sticky-note icon, 3rem tall (at least the 44px target at every size). It leads the actions row under the frame at every size. `aria-expanded` and `aria-controls="book"`; on narrow screens also `aria-haspopup="dialog"`. Deep cobalt while the book is open; pressing it again closes the book. It is in the first HTML; without scripts it is hidden (there is no book to open). The pot's one note ("A mark on the teapot didn’t load." **Try again**) and the "Back to “title”" button sit with it.

**The flow:** Add stickers → choose an artwork → **Add to the teapot** → **On the teapot**. A guest is asked to sign in or create an account on the way, and once in, the placement carries on exactly once.

### The actions row
Under the frame: **Add stickers**, then **Tea timer**, **Join the line** and **Last five** as quiet buttons (`.hotspot`: a real `<button>`, 44px tall, 0.375rem radius, ink label in the system sans 600; hover, focus and active fill them with cobalt wash). One row where it fits, otherwise Add stickers on its own row and the three teas on a second; they never move while the pot turns. Each part still answers a click on the model (raycast, so at any angle and while the lid moves). Hovering or focusing a button shows a pin (9px paper disc, 2.5px cobalt ring) on its part, hidden while the pot turns or its part is behind the pot. A badge (cobalt pill) carries the shared clock or "Ready" on the timer and your ordinal place on the line; it sits as a tab on the button's top-right corner, out of the flow, so a clock appearing never moves a control. Under the frame, at its left, one muted caption says how to turn the set for the input at hand ("Scroll or drag to turn", "Swipe or drag to turn", or with reduced motion "Drag, or use the arrow keys, to turn"); it fades out at the first turn and is hidden from assistive tech (the stage's label already says it).
- **Fallback:** while loading, or without WebGL, the still stands in the same frame and the actions are where they always are, with "This device can’t turn the teapot, so its three parts are buttons here." above them when WebGL is unavailable. The turntable leaves the tab order.

### The book opening
In from just beside where it rests: from the left, over the reading column (wide), or from below (narrow), with a fade; opacity 180ms, position 240ms, exponential ease-out (`--out`), out along the same path. CSS transitions from the current value, so a reversed toggle turns back mid-way. Instant under reduced motion.

### Lid (the one authored motion)
Choosing the pot opens its lid as the panel appears; closing or switching sets it back along the same path. Lift 0.16, tip back over the far edge to 58° and settle; critically damped (rate 9/s), no bounce, reversible; instant under reduced motion.

### The graffiti book
- **Closed** on arrival (`data-closed`, `display: none`; not `hidden`, whose Tailwind rule the page without scripts couldn't undo): out of the layout and the keyboard's way, its previews unpainted and their ink and the pages ahead unfetched until it opens. Opening and closing only show and hide it, so the page, the mark and the drawing survive.
- **Closed, with ink missing from the pot:** the page says so beside Add stickers ("A mark on the teapot didn’t load." **Try again**), since the open book, which otherwise says it, isn't there.
- **Open, wide:** the reading column, five tracks wide from the masthead to the floor, a disclosure of Add stickers: the focus stays on the opener and Tab goes on into the book. A tea panel opening takes its place for a while; closing that panel gives it back without moving the focus from the tea button.
- **Open, narrow:** a sheet from just under the top of the screen to the bottom (at most 40rem wide, safe areas respected), a modal dialog with the floor's light over the page behind. It takes the focus, keeps Tab inside, and Escape or its close button give the focus back to what opened it.
- **The object:** a bound book: thick cobalt-cloth boards standing proud of cream pages, page edges at the foot and fore-edge, a shallow spine at the left and a soft gutter. Its head (title, **Draw**, the close ×, "Close graffiti book") sits in the paper's top margin and its pagination in the bottom margin while the pages scroll between. Two pages meeting at the gutter wherever the book's own width is 38rem or more (the tablet's sheet too); otherwise one bound page curving into the spine.
- **A mark:** the artwork leads: its ink on a tile of the pot's glaze. Under it, quietly, the title (650) and a line with "One of the originals" or "by …" and one action: **+ Add to the teapot** (a cobalt text action with a plus), which reads **Adding…** with a spinner while it goes, then becomes **● On the teapot** (a cobalt dot and an underlined link that turns the pot to it). A full pot answers "The teapot is full right now. Your mark is safe in the book." under the mark; a hidden mark (admins only) is faded and says "Hidden from the book"; missing ink says "This drawing didn’t load." with **Try again**. A just-published mark wears a wash-edge ring and the book says "It’s in the book. Add it to the teapot whenever you like."
- **Moderation:** for admins only, one disclosure under each mark: **Look after this mark**, opening to **Take off the teapot** (frees its place; the sticker stays in the book), **Hide from everyone** / **Put back in the book** (reversible), and **Delete sticker** in Kiln Red. Delete asks first, in place: "Delete “Title”? This permanently removes it from the book and from the teapot for everyone. It can’t be undone." with **Delete permanently** (filled Kiln Red) and **Cancel**, which takes the focus; Escape cancels. Afterwards the focus moves to the sticker beside it, or to the book's heading if it was the last on the spread, and "“Title” is deleted." is announced. Every action re-reads the role on the server; a 403 refreshes who the viewer is, so revoked controls go.
- **Around it:** "The graffiti book", **Draw** (the one primary button), the close ×, and Previous · "Page 1 of 10" (serif) · Next in the foot margin, with no hairline. Arrow keys and Page Up/Down turn it. At the last page loaded, Next reads Loading or Try again.
- **Page turn** (`src/lib/page-turn.ts`): a leaf in six hinged pieces, 560ms; the real pages change at once underneath. A resize, the pen or reduced motion clears it.
- **Drawing:** the spread becomes one 4:3 glaze sheet. Directly beside it (directly under it on phones): Ink, Line, the current choice in words ("Cream · Marker"), Undo and Clear. Then the help line, which also says whether the draft is kept on this device ("Your drawing stays on this device until you publish it." or "This browser isn’t keeping your drawing, so publish it before you leave the page."). Then Title and **Publish to the book**. A publish whose answer was lost says "Publishing didn’t get an answer. Your drawing is kept here, and publishing again won’t make a copy."

### Marks on the pot
- **Places:** each original keeps the patch it was composed for; members' drawings share eight more, `c1`–`c8`.
- **The crossing** (`src/lib/transfer.ts`): the pot turns to the place, an exact copy of the ink lifts off the page, narrows into a ribbon and opens onto the place's outline; 720ms; the decal dries from glossy to matte in 450ms. Interrupted by any input, resize or lost context, it settles at once (`data-settled` records it once). Off screen or under reduced motion the decal is simply there.

### Panel
- One at a time, from a part or the account button. Paper card, hairline border, 1rem radius, 1.25rem padding, panel lift.
- **Size:** wide, a card in the reading column, in the book's place (the set stays where it is); the line panel keeps `min(32rem, 100dvh - 7rem)`, the timer and Last five take their own height. Stacked, a bottom sheet `min(25rem, 55dvh)` tall, one steady height so the pot above stays put. Content scrolls inside when it must, with soft scroll shadows.
- **Account card (modal at every size):** a two-way switch at the top, **Sign in** | **Create an account**, one tap apart; what was typed (username, display name) survives switching, the password does not. Short hints ("3–20 letters (a–z), numbers or _", "Shown beside your drawings.", "At least 10 characters. There’s no email, so keep it safe."). Errors sit under their field and take the focus. The submit reads **Signing in…** / **Creating your account…** with a spinner while it goes. Opened from Publish or Add to the teapot it starts on Create an account (Sign in on a device that has had an account), says why, and once signed in closes and carries on with that action. Opened from the bar it starts on Sign in.
  - **Lost answers:** a request that ran out of time (15s) or got no answer is never treated as a refusal: the page asks who it is first. If even that fails: "Not sure yet" with **Check again**. A lost admin-claim answer that left the device signed out says to sign in again and not to reuse the key.
  - **Signed in:** "Hello, Mia", what the account is for, **Sign out**; for an eligible member the **Admin key** form; for an admin, what they can do and **Go to the book**.
  - **Accounts off:** "Accounts are off" and what still works.
- **Timer:** for an admin, "Start a tea now" over the four presets (each with a play mark: pressing starts it at once), then, divided by a hairline, "Or set your own time" with Minutes, Seconds and **Start**. Everyone else sees the shared countdown and Ready, and "Only an admin can start the timer." in place of the start controls; anyone can stop or clear it.
- **Last five:** the last finished timer's label and when it was ready, in cobalt, then up to five people who joined the line while it ran, newest first; the note names the business time zone's own city. Before any timer has finished it says so. An open cup reads it again when the timer turns Ready.
- **Errors:** every panel shows a plain Kiln Red message with **Try again** when the shared state can't be reached, and keeps showing the last good state beside it.
- **Focus:** opening moves focus to the first `[data-autofocus]` control; it moves again only for your own action; Escape and the close button return it to whatever opened the panel.

### Buttons
Rectangle with the 0.375rem radius, 2.75rem tall. Danger: Kiln Red, white text, only for permanent deletion. Primary: cobalt, paper text. Quiet: transparent with a quiet edge. Press scales to 0.97. Busy shows a spinner (0.9s; 2.4s under reduced motion). Links are cobalt, underlined, still 2.75rem tall.

### Voice and copy
Warm, plain and brief. The page says one thing out loud: the entry for Tea. Action labels stay literal: **Add stickers**, **Tea timer**, **Join the line**, **Last five**, **Draw**, **Add to the teapot**, **Publish to the book**, **Sign in**, **Create an account**, **Look after this mark**, **Delete sticker**.
- Timer, idle: "One timer for the whole party. Put the pot on and everyone here watches it count down." (an admin) or "…When an admin puts the pot on, everyone here watches it count down." with "Only an admin can start the timer." Running: "One pot for the whole party: every screen here counts down to 4:12. Anyone can stop it." Ready: "The pot’s ready."
- Join: "Nobody’s here yet. You could be first." then, for a guest, "Pull up a chair: sign in and your place is kept on every device." with **Sign in to join** (the account card says "Sign in or create an account to take a place in today’s line. Your place stays with your account, on every device." and returns to the line, focus on the join button); for a member, "Pull up a chair: you’ll be in line as Mia." with **Join as Mia**. Accounts switched off: "Taking a place needs an account, and accounts are switched off right now."
- Last five: "Oolong, ready Monday 9:12", then "The most recent people to join the line while the last timer ran, newest first." Empty run: "Nobody joined the line while that timer ran." None yet: "No timer has finished yet. When one does, the last five people who joined the line while it ran appear here."
- Never invent people, activity or numbers; never call the last five winners or say anyone was served. No technical words on screen.

### Brand mark (favicons)
The teapot as a cream silhouette on a cobalt tile: `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`.

### Turntable interaction
Spout → timer, pot (body, lid, knob, handle) → line, cup → Last five, picked with fat invisible hit volumes. Drag is 1:1; a flick coasts (325ms time constant) and any input catches it; arrows turn 15°, Home faces it forward. The cup never turns; the pot stops when input stops.

**Scroll-to-turn** (`TeapotStage`, `scrollTurn` in `src/lib/rotation.ts`). Exactly one path is live at a time:
- **The page fits the screen:** the wheel over the set turns the pot (and is kept from the page), unless reduced motion is on or the scene can't render, when the wheel is the browser's.
- **The page scrolls:** scrolling stays native; while the canvas is on screen, the distance the page actually moved (clamped to its range, so rubber-band overscroll does nothing) turns the pot at the wheel's rate, and scrolling back turns it back exactly. The wheel handler stands aside.
- Only a scroll the visitor made counts: wheel, touch, scroll keys within 600ms. A jump the page makes itself (opening a panel on a phone brings the set into view; focus returning), and anything scrolling inside the book or a panel, never turn the pot. Ctrl/⌘-wheel and pinch stay the browser's zoom.
- The yaw is kept across visibility and layout changes. Reduced motion, including a change made while the page is open, turns scroll- and wheel-to-turn off (drag and keys still turn, instantly, without coasting).

## Do's and Don'ts

### Do
- **Do** keep the entry and the sculpture as the two halves of the spread: the entry first in reading order, the pot the larger field.
- **Do** keep cobalt for actionable or "yours" states, vermilion to the artwork, Kiln Red to errors and permanent deletion.
- **Do** keep the entry live text, measured, so the set is framed clear of it.
- **Do** give every control a 2.75rem hit area.
- **Do** keep moderation folded into each mark's labelled disclosure.
- **Do** say plainly when the server can't be reached, keep the last good state visible, and offer Try again.
- **Do** make every motion land exactly and be instant under reduced motion.

### Don't
- **Don't** add slogans or a second statement; the entry is the only headline.
- **Don't** let type or interface cover the sculpture, its parts or a panel.
- **Don't** use vermilion in controls, states or errors.
- **Don't** draw on the page: no ruling, margin rule, orbit or pen marks, ornamental slashes or clipped control shapes.
- **Don't** add a second display family or synthesised styles; the only italic is "noun.", and panel running text stays in the system sans.
- **Don't** let the room compete with the ceramics: no saturated furniture, no second light, nothing in it moves or answers a click.
- **Don't** let the tear cross text, controls, focus rings or the turning set; it is decoration and never takes a pointer.
- **Don't** treat a lost answer as a refusal, or ask someone to retry a write before checking what happened.
- **Don't** animate anything the visitor didn't start.
