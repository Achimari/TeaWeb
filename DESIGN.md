---
name: The Tea Party
description: One dictionary entry, Tea., set like the user's framed dictionary print, on a plain off-white page torn open onto an abstract twilight horizon, where a sculptural cobalt teapot and cup stand on a softly lit floor for the visitor to turn, decorate and use. Add stickers opens a graffiti book; marks drawn in it cross onto the glaze.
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
    backgroundColor: "#e7e2d8"
    width: "min(free width, 1.5 × free height, 70rem)"
    height: "width / 1.5"
  book-single:
    width: "min(free width, 0.72 × free height, 37.5rem)"
  action:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: "{spacing.tap}"
    padding: "0 18px"
  add-stickers:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: "{spacing.tap}"
  add-stickers-open:
    backgroundColor: "{colors.cobalt-deep}"

---

# Design System: The Tea Party

## Overview

**Creative North Star: "Tea., as the framed print sets it."**

The active brief (December 2026) is the user's framed **Tea.** dictionary print. Its typography and hierarchy are the reference; the frame itself is not reproduced. The earlier magazine studies in `design/tea-editorial/` still describe the pottery and the spread's composition, but not its paper, ruling, margin, pencil marks or angular type, which are retired.

A plain, barely warm white page (`#fbfaf7`) with dark type and nothing drawn on it. It carries one dictionary entry, set as live, selectable text: **Tea.** in a quiet serif, "[tee] ***noun.***" (upright brackets, a true bold italic part of speech), one fine dark rule, and the definition in an upright serif: "a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water." with "the ultimate comfort drink." on its own line. Beside it stands the sculpture: an original hand-thrown teapot and its cup, painted in gouache blues with a little lemon, modelled in Blender (`design/tea-editorial/painted-stoneware/blender/`), starting bare. Space, the grid and the pottery's own shadows compose the page; the sculpture is the first thing the eye lands on.

Four plain buttons under the set hold every action: the three teas, **Tea timer**, **Join the line** and **Last five**, in warm white, then **Add stickers** in cobalt, which opens the graffiti book, holding every mark, as a reader over the whole screen. Each one's part still answers a click, a pin shows the part when its button is hovered or focused, and pointing at a part lights its button.

The interface is quiet. "The Tea Party" is a small utility masthead; the account button is outlined and secondary. Cobalt marks what you can act on; vermilion is only in the artwork. Nothing moves unless the visitor moves it.

**Key characteristics:**
- A neutral off-white page, near-black ink, editorial cobalt. No ruling, margin rule, orbit marks or ornamental strokes.
- One self-hosted serif, Source Serif 4 (SIL OFL), in two files: upright 400 and bold italic 700, for the entry and the panel and book titles. Controls, labels and running text use the system sans.
- Plain rectangular controls with one modest radius (0.375rem), clear text, visible focus, 44px targets.
- One safe-area-aware grid (12/8/6/4 tracks) on a content box of at most 1440px; the formulas are in Layout.
- The 3D set is framed once for a full turn inside the measured free area. The camera doesn't move when the book or a panel opens.
- The dictionary page is torn open, vertically beside the entry on wide screens and in a shallow horizontal tear on narrow ones, onto one fixed twilight field: a continuous, softly lit floor whose far edge curves as an arc of pale blue light into deep ink blue, warmer toward the handle and cooler toward the cup, its brightest part behind the shoulder and the spout. The dark upper field is negative space. No stars, planets, orbit lines, flares or floating objects; the field is quieter than the ceramics, never moves and is never picked.
- A still of the set over the same field (one per layout) stands in while the scene loads and wherever WebGL can't run; such a browser downloads neither three.js nor the models.
- Every hit area is at least 44px. Reduced motion makes everything instant and turns off scroll- and wheel-to-turn.

## Colors

### Primary
- **Cobalt** (cobalt): badges, primary buttons, the running clock and your place on their buttons, Add stickers, the Last five heading line, focus outlines, links, the placement action, See it there, the sticker backing for pale ink.
- **Deep Cobalt** (cobalt-deep): hover and active states.
- **Cobalt Wash** (cobalt-wash) with **Wash Edge** (cobalt-wash-edge): hover fill of the timer's preset tiles; your own row in the line. A just-published mark's print presses in once (a 420ms settle, none under reduced motion).

### The page
- **Canvas** (canvas): the page and `theme-color`. The 3D canvas is transparent over it.
- **Ink** (ink): the entry, its rule, titles and body text, and the hue of every shadow.
- **Muted** (muted): the masthead name, ledes, notes, bylines, times, the moderation disclosure.
- **Paper** (paper): white sheets on the page: panel cards. The book's pages are a warmer cream; the reader's surround is a calm solid `#e7e2d8`.
- **Cream** (cream) on **Glaze** (glaze): the pot's paint on its clay; only on the drawing sheet. In the book each mark is printed as a die-cut sticker: its own ink, cut to its ink bounds with a paper margin, on a fitted cobalt backing where the ink is pale. The backing is the preview's only: the decal on the pot stays transparent.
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
- **Label** (sans 600, 0.9375rem; 0.875rem on phones, 0.8125rem on a short landscape screen): the four action buttons. The account link is sans 500, 0.875rem.
- **Title** (serif 400, 1.75rem): panel headings; **book title** (serif 400, 1.5rem).
- **Display / Clock** (sans 600, tabular, cobalt): the running timer.
- **Body** 1rem/1.5; **body-small** 0.9375rem; **note** 0.8125rem/1.4; field labels 0.875rem 600.

The fallback is checked: with the woff2 files blocked, the entry keeps its words and line breaks, stays a serif and nothing scrolls sideways at 320 or 1440 (`e2e/magazine.spec.ts`).

**The Tabular Time Rule.** Every number that counts (clock, badges, places, times, page numbers) uses tabular numerals.

## Layout

**The grid** (`design/tea-editorial/painted-stoneware/LAYOUT-AND-FORM.md`). One grid for every size. Margin `m = max(clamp(16px, 4.5vw, 88px), safe-area inset, (W − 1440px)/2)` each side; content `C = W − L − R`; gap `g = clamp(12, 0.018C, 24)`; block space `k = clamp(12, 0.025C, 28)`; a track is `t = (C − (n−1)g)/n` and `span(j) = j·t + (j−1)g`. `--C`, `--g` and `--k` are CSS custom properties; the page measures only the masthead's bottom (`--B`) and the actions' height (`--A`). The media queries test the viewport's width with zero insets, so a safe-area inset narrows the tracks but never changes the arrangement.

**The frame.** The set stands in one bounded frame (`.turntable`, `--S` tall, the width of its span) with its actions directly under it (`--a` = 12px). Its height comes from the same formulas in CSS, so the entry and the frame never wait on a measurement and nothing shifts. Wide `S = clamp(260, min(0.64·span(7), 62svh), 520)`, and on large desktops (1280×760 and up) `clamp(260, min(0.64·span(8), 64svh), 560)`; tablet and phone `clamp(176, min(0.8·span, max(0.66·span, 0.66·span + 0.4·(100svh − 620px)), 45svh), 460)`, so a tall screen gives the frame more height without crowding a short one; short landscape `clamp(154, min(0.61·span(4), 100svh − B − k − F − a − A), 260)`.

**Phones (under 748px).** Four tracks, one column in reading order: masthead, the entry (at most 36ch), the frame (355×284 at 390×844, belly 157px: the set reaches past the frame into the room band), then the four buttons in a full-width 2×2 grid with 8px gaps (Tea timer, Join the line / Last five, Add stickers; 173×44 at 390, 140×44 at 320). The turning hint sits under the definition, and is dropped on phones under 760px tall. At 390×844 both rows are in the first view of a full-height window (Safari's bars leave about 664px, so the second row there is a short scroll); at 320×568 the second row ends one short scroll down, so the pot keeps its size there. On a short landscape screen the four sit on one row (13px text, 7px padding, 6px gaps), and fall to two rows only when both states are showing and one row would not fit. A portrait frame is bound by its width, which must hold the pot's full turn (spout and handle each sweep 2.5 units from the axis) and the cup, so the belly stays near 157px there rather than 170.

**A phone on its side (633px and wider, under 560px tall, landscape).** Six tracks: the entry on tracks 1–2, the frame and its actions on 3–6, both starting level; the first view holds it all (401×172 at 667×375).

**Tablets (748–1054px, or wider but under 560px tall in portrait).** Eight tracks; the entry and the frame both on tracks 2–7 (556×367 at 820×1180).

**Stacked scrolling (everything not wide, at least 560px tall).** The page is at least 134svh tall, so the page's own scroll turns the pot both ways: about 290px of travel at 390×844 and 400px at 820×1180. The frame is not sticky (a sticky grid item can't leave its grid area).

**Scroll ownership.** One owner per gesture. A page with under 32px of travel counts as fitted (rounding and incidental overflow are not travel): there the wheel or trackpad anywhere over the spread's ordinary content (the definition, the set, the quiet page) turns the pot, cancelled so the page stays put; controls, the masthead, the book, the panels, links, fields, a live text selection, ctrl-wheel zoom and uncancellable events keep their native handling, and a sideways swipe turns the pot only over the set. With 32px or more, the page scrolls natively and only the distance it actually scrolls turns the pot, once. A touch screen whose spread fits (wide, or a phone on its side) gets a spacer after the spread of `clamp(144px, 24svh, 200px)`, so a finger's swipe has real travel: 144px (37°) at 667×375. The first view is laid out exactly as without it.

**Wide (1055px and up, at least 560px tall).** One screen. Twelve tracks: the entry on 1–5, the frame and its actions on 6–12; from 1280×760 up the entry takes 4 tracks and the frame 8 (866×554 at 1440×900, belly 339px), both starting level at `B + max(k, (100svh − B − F − S − a − A)/2)`, so the set and its actions sit as one block, centred in the free height.

**The open book.** At every width a reader over the whole screen (`position: fixed; inset: 0`, safe areas respected), outside the page's grid: the page behind is inert and keeps its scroll position and the pot its turn; the scroll baseline starts again on closing. The bound book sits at the screen's centre (within a pixel at all seven checked sizes). Its size comes from the free area between the reader's margins (`src/lib/book-reader.ts`): a spread W = min(free width, 1.5 × free height, 70rem), H = W / 1.5, so 1120×746 at 1440×900, 835×556 at 1100×700, 784×522 at 820×1180 and 717×478 at 1440×500; where a page of the spread would be under 15.5rem, one bound page of 0.72:1 (370×513 at 390×844, 300×416 at 320×568, 255×354 at 667×375). The top margin (title, Draw, close) and the bottom one (Previous, the place, Next) are each as tall as the taller of the two, so wrapping text never pulls the book off centre. On a short landscape screen they move to the side margins. At 200% text the book turns to one page and the reader scrolls.

**Panels while the book is open.** The account card opens above the reader, centred, as the top layer; the reader goes inert beneath it and comes back with its focus when the card closes.

**Framing.** The free area is the frame less one padding `P = clamp(12, 0.032·span, 24)` on each side, less a reach the set may take past the frame where the room has space: `--lift` at the top (the wall above), `--reach-left` and `--reach-right` (registered lengths on `.turntable`, read by the fit). Wide, the set reaches 0.15·S up, 22px left and up to 64px right (never more than the page margin, so the cup stays about a gutter from the screen's edge); stacked, `band − 40px` up and 16px each side; a phone on its side 11px up and 12px right. The belly: 386px at 1440×900 (339 before the room pass), 157px at 390×844 (142), 163px at 667×375 (135; 148 with the old two-row controls, one row of buttons gives the set back its height). The camera fits the full rotational envelope of the pot (with the lid where it is) plus the cup, so no yaw ever clips and the camera never moves or zooms with yaw. Vertically it is set down, within what still fits, so the resting set's lowest point sits 2px above the bottom padding: the set rests on its actions. It refits only when the lid, the frame or the cup placement change.

**Home view.** Yaw −0.2 rad at every size (`HOME_YAW`, `src/lib/rotation.ts`), turned a little toward the viewer: the spout's bore opens, the handle's eye stays an open C and the spout stands clear of the cup. The still and the Home key use the same pose. The cup stands right of the pot and a little behind it, at (3.33, 0, −0.78) in every frame (`CUP_WIDE` and `CUP_TALL`, `src/lib/framing.ts`): the closest it can stand while clearing the pot's sweep below the rim (2.50 units, plus the cup's 0.78 wall), with the spout's tip passing over its rim. Set back, it reads 0.51 of the pot's belly at every size (`data-cup-ratio`; e2e checks 0.50–0.62), so it stays smaller. Pulled forward, the pot shrank to make room (351px at 1440×900); set further right, the spout overlapped it. Both clear the full sweep of the spout and the handle (`tests/teapot-model.test.ts`). −0.3654 was compared and rejected: the handle closes to a hook and the spout swings at the viewer (`qa/blender-rebuild/yaw/`). With the cup set back, the lowest point of the sweep is the handle's foot swinging forward, so up to about a tenth of the frame stays as floor under the resting set.

**The Fit Not Clip Rule.** Fit the screen by layout, never by hiding content. When the page is taller than the screen, it scrolls natively.

**The Book Is Its Own Layer Rule.** The open book covers the page entirely and the pot never shows through or answers a gesture; only ink crosses between them. A placement is confirmed beside its mark, and **See it there** closes the reader, shows the pot and turns it the shortest way to the mark; **Back to “title”** returns to it.

## Elevation & Depth

- **Book rest:** indigo bookcloth boards (a fine weave) standing 6px proud of the cream text block all round, the spine showing at the head and tail of the fold (12px with a hinge groove for one bound page), fine stacks of page edges at each fore-edge, one continuous fold from head to foot with each page shading into it and lifting a little at its outer edge, and one soft shadow laying it on the surround.
- **The tear:** the paper's torn edge carries a soft drop shadow onto the room, and a fringe of broken fibres lighter than the paper.
- **Panel lift:** `0 30px 60px -24px` ink at 35%. Under the account card, the floor's colour at 55% rises over everything behind it.

### Scene and materials (not UI tokens)
- Renderer: NeutralToneMapping; the canvas is the whole room layer behind the tear, and the camera keeps the turntable frame's projection inside it (`setViewOffset`), so framing is unchanged. Pixel ratio capped at 2 (and at 4.2 megapixels for the larger canvas) everywhere and fixed for the page's life (a gesture never resizes the buffer). It renders only when something changes. A DPR-3 phone at 390×844 draws 710×468 (was 532×351 at the old 1.5 cap).
- **Field** (`globals.css`, `.room` and `.room::before`): no image. A solid fallback `#607a9c` and two CSS gradients in one static layer: a warm glow (`#fff1d2aa` → transparent) at 25% across, half a field down, behind the handle, over an ellipse 125% wide and one field tall centred 52% across and 1.25 fields down, whose stops run from the lit floor (`#40557c`, `#6b85ab`, `#b4d2ec`) to the bright ridge (`#cbe0ed` at 84%, about 41% of the field down at its middle) and on through `#a5c5e1`, `#6086b7`, `#334c7b` and `#16274b` to `#0b142d`. The field is laid from the room's top on `--field-h` (stacked: the band, the frame and 144px of actions under it, 92px on tablets; side by side, `100svh`), so the no-WebGL note, which lengthens the room, never moves the arc. `--arc-y` raises it where the set sits high: 1.2 on a short landscape screen, 1.1 (and `--arc-ry` 1.04) under 360px. Checked from the browser's own pixels (`e2e/room.spec.ts`): the arc crosses the whole room and rises behind the set, both feet stand on the lit floor in front of it, the handle's top and the spout's lip are seen against the light (luminance over 0.2) and the field never moves through a turn, the open lid, the still-to-live handoff or the note. No room image or model is requested. Stacked, the room ends 36px under the actions, where a second, turned tear gives the paper back; the tear's shadow is a cool ink (`rgb(6 12 30)`).
- Light: the pot's environment is a studio of coloured light matching the field (`studio()` in `teapot-scene.ts`, PMREM at 256), built in linear light: a dark ink-blue upper hemisphere, a cool blue return from below (as earthshine lights the Moon's dark side, it keeps the shadow side's brush shapes legible), and one broad, soft, elongated source (a blurred ellipse, 3.6–4× white, never a pane) high behind the set at the left along the shadow light's own direction, with a dimmer warmer edge toward the handle (1.8, 1.45, 1.05) and a faint cool fill on the cup's side. Lid, handle, spout and tea carry the one source as a single soft highlight. The key (`#eef1ff`, 1.1; `SUN` in `framing.ts`, from the back left, about 62° up, so shadows fall forward and a little right and are about half as long as the piece is tall) lays the turning set's shadow on the floor through a shadow camera refitted to the set (`shadowFrustum()`: every yaw of the pot plus the cup and their floor shadows); map 1024 (512 on coarse pointers) with the PCF radius scaled to the map (`shadowRadius()`: 4.5 at 1024), so softness is the same on every device. The ShadowMaterial (deep blue-grey `#172340`, 30%) is darkest close to each foot and fades to a fifth of that by 1.5 units away, so the spout's shadow is gone before the buttons; it lies on a receiver fitted to every shadow the set can cast at any yaw with the lid where it is (`shadowFloor()`), so no shadow ends on a straight edge. A cool dark radial contact pool (`rgb(14 22 44)`), opaque out to the foot ring and gone by 1.45 foot radii, grounds the pot and the cup.
- **Clearcoat:** the glaze is a `MeshPhysicalMaterial` with a glassy coat over the painted base (body, spout, cup 0.55; liner 0.35–0.4; lid 0.28, knob 0.45 with a rougher coat so the sun's glint never clips); masked off the bare clay foot and knob top.
- **Tea:** dark amber, deepest at the centre, warmer where it thins against the wall, with a bright meniscus line; liquid smooth (roughness 0.05) with its own reference to the room so the source lies on it, held to under a fifth of its strength, so the blue never tints it (`envMapIntensity` 0.18: three r186 ignores the per-material value unless the material has its own `envMap`). The model's discs carry no UVs, so the scene lays a planar one at load.
- **Painted finish** (`src/lib/glaze.ts`): an original gouache scheme painted at load into one canvas atlas (2048×1024, 1024 on coarse pointers): cobalt `#2259b4`, ultramarine `#153381` and cyan `#4baad9` planes with torn edges and dry brush, and lemon `#e8d51e` used sparingly (a few strokes on the shoulder and lower belly, the cup's rim, the handle). The front and the sticker band stay quieter blue on blue. Once painted, the atlas is laid over a 4px-blurred copy of itself (two whole-canvas passes that wrap across the seam), and the shader reads the atlas through a slight wander, so cut edges are irregular and blue meets cyan in a controlled soft edge. A shader adds speckle (few, fine pinholes; filtered with screen-space derivatives so flecks smaller than a pixel fade to their average instead of sparkling), uneven intermittent throwing rings (also faded out where they fall below a pixel) in the normal (their depth and pitch wander and they fade out toward the foot), glaze pooling, roughness by region (glossier shoulder, rim, handle and spout; a softer belly and lid; matte clay at 0.86), soft-breaking lemon rims and the bare clay foot; all dielectric. Every descending blend is written `1 − smoothstep(low, high, x)` (GLSL leaves reversed edges undefined; `tests/glaze.test.ts`).
- Camera: 26° FOV, looking along (0.12, 0.4, 1); position solved from the frame.
- **Model** (`design/tea-editorial/painted-stoneware/blender/teapot_build.py`, Blender 5.3; export with `scripts/export-teapot.sh`): a hand-thrown body (`src/lib/body-profile.mjs`) with an upright shoulder and a foot ring, one signed-distance surface with filleted joins for the body, the S-rising tapered spout (hollow bore, visible wall) and the open C handle; a seated lid with a mushroom knob; a low-footed cup with a visible wall and tea below the rim. Pot 252mm handle to spout, 114mm high to the knob, body 148mm; cup 78×63mm. 199 kB, 15 meshes, 40,226 triangles (budget 50,000). Scene contracts kept: Teapot, BodyGlaze, Lid, Spout, SpoutBore, HitSpout, HitSpoutTip, HitCup, SpoutLip, KnobTop, CupRim.
- **Painted surface:** `src/lib/body-profile.mjs` is the belly's profile; every slot in `src/lib/graffiti.ts` keeps its ID, angle and heights; widths were refit (December 2026) so each mark keeps its size on the rounder body, so saved placements land in the same place. A test checks that every slot lies on the bare glaze, clear of the spout's root, the handle and the lid.
- **Stills** (`public/still/room-wide.webp`, `room-short.webp`, `room-stacked.webp`): the vessels and their shadows at the home view, rendered on transparency by `scripts/build-still.mjs` and chosen by layout through `<picture>`. CSS registers each still's frame onto the turntable. It stands in during loading and when WebGL is unavailable, never in the tab order, decorative (`alt=""`). The buttons carry the meaning.

## Shapes

Plain shapes. Every button (Sign in, Draw, panel buttons, the mode switch's halves) is a rectangle with the same modest 0.375rem radius; the four action buttons share it; the account link is a text action with no box. No clipped or cut corners. The book's boards keep 6px, panels 1rem, inputs 0.625rem; circles for pins, icon buttons and the close button.

## Components

### Masthead
"The Tea Party" in small spaced muted caps at the left; the account at the right, a secondary outlined button ("Sign in", the member's display name, or "Account" while unsure). Nothing else.

### The entry
An `<article>` labelled by the h1: **Tea.**, "[tee] ***noun.***", the rule, the definition. Real, selectable text in reading order before the set. Its blocks are measured, so the set is framed clear of them.

### Add stickers
The last of the four buttons, the only cobalt one (white sans 600, the same size and shape as the teas; deep cobalt on hover and while the book is open), with no state beside it. One opener in the DOM, after the teas in reading and tab order. `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls="book"`. It is in the first HTML; without scripts it is hidden, and the book is simply open in the page's flow. Under the entry, only when there is something to say, sit the pot's one note ("A mark on the teapot didn’t load." **Try again**) and the "Back to “title”" button.

**The flow:** Add stickers → choose an artwork → **Add to the teapot** → **On the teapot** · **See it there**. A guest is asked to sign in or create an account on the way, and once in, the placement carries on exactly once.

### The four buttons
Under the frame, in a full-width transparent wrapper, four separate buttons in one list (real `<button>`s): **Tea timer**, **Join the line**, **Last five** in warm white (`canvas`) with ink text, and **Add stickers** in cobalt with white text. Each has a 1px warm edge, the 6px control radius, a faint 1px shadow, 15px sans 600 and 18px side padding, at least 44px tall. Wide they sit in a centred row sized to their labels with 10px gaps (about 485px, 538px with "Ready"); phones, a full-width 2×2 grid (8px gaps, 14px); a short landscape screen, one row (13px, 6px gaps). Beside the timer the live clock or "Ready", beside the line your place, in cobalt with tabular digits; no slot is kept when there is no state, so the label sits centred. Hover and the open panel deepen the fill and edge (deep cobalt for Add stickers); keyboard focus adds a 2px cobalt ring offset by 2px. Hovering or focusing a button shows a pin (9px paper disc, 2.5px cobalt ring) on its part; pointing at a part lights its button. They never move while the pot turns.

**Turning hint.** One small muted line under the definition (13px sans) says how to turn the set: "Scroll or drag to turn" with a fine pointer, "Swipe or drag to turn" on touch, "Drag, or use the arrow keys, to turn" with reduced motion. It appears when the set is ready and fades at the first turn without moving anything. It is hidden from assistive tech (the turntable's name carries the same instructions) and dropped on short screens (under 640px tall, or a phone under 760px).

- **Fallback:** while loading, or without WebGL, the still stands in the same frame and the buttons are where they always are, with "This device can’t turn the teapot, so its three parts are buttons here." above it when WebGL is unavailable. The turntable leaves the tab order.

### The book opening
A fade of the reader, 200ms, nothing flies about. Instant under reduced motion, and so is a page turn.

### Lid (the one authored motion)
Choosing the pot opens its lid as the panel appears; closing or switching sets it back along the same path. Lift 0.16, tip back over the far edge to 58° and settle; critically damped (rate 9/s), no bounce, reversible; instant under reduced motion.

### The graffiti book
- **Closed** on arrival (`data-closed`, `display: none`; not `hidden`, whose Tailwind rule the page without scripts couldn't undo): out of the layout and the keyboard's way, its previews unpainted and their ink and the pages ahead unfetched until it opens. Opening and closing only show and hide it, so the page, the mark and the drawing survive.
- **Closed, with ink missing from the pot:** the page says so under the entry ("A mark on the teapot didn’t load." **Try again**), since the open book, which otherwise says it, isn't there.
- **Open:** a modal dialog named "The graffiti book" over the whole screen at every width (see Layout). The focus goes in on opening, Tab and Shift+Tab stay inside, and Escape or the close × ("Close graffiti book") give it back to the opener. Escape closes only the top layer: a delete confirmation, then the account card, then the book.
- **The object:** a bound artist's book (see Elevation): indigo cloth boards, hinge, page-edge stacks, one continuous central fold and lifted outer edges. The leaf of a turn turns from the actual spine.
- **A mark:** one to a page. The print leads: the mark's own ink cut to its ink bounds with a paper margin, and a fitted cobalt backing where the ink is pale, as large as the page allows. Under it, quietly, the caption: the title (serif) and "One of the originals" or "by …", then one action: **+ Add to the teapot** (a cobalt text action), which reads **Adding…** while it goes, then **On the teapot** · **See it there** beside the mark, with "It’s in the book. Add it to the teapot whenever you like." for a just-published mark. A mark already on the pot offers **On the teapot**, a link that shows it there. A full pot answers "The teapot is full right now. Your mark is safe in the book." under the mark; a hidden mark (admins only) is faded and says "Hidden from the book"; missing ink says "This drawing didn’t load." with **Try again**.
- **Moderation:** for admins only, one disclosure under each mark: **Look after this mark**, opening to **Take off the teapot** (frees its place; the sticker stays in the book), **Hide from everyone** / **Put back in the book** (reversible), and **Delete sticker** in Kiln Red. Delete asks first, in place: "Delete “Title”? This permanently removes it from the book and from the teapot for everyone. It can’t be undone." with **Delete permanently** (filled Kiln Red) and **Cancel**, which takes the focus; Escape cancels. Afterwards the focus moves to the sticker beside it, or to the book's heading if it was the last on the spread, and "“Title” is deleted." is announced. Every action re-reads the role on the server; a 403 refreshes who the viewer is, so revoked controls go.
- **Around it:** in the reader's margins, not on the pages: "The graffiti book", **Draw** (the one primary button) and the close × above; Previous · "Pages 1–2 of 20" or "Page 1 of 20" (serif) · Next below. Each page carries its number at its foot. Arrow keys and Page Up/Down turn it; an odd total ends on a page that says "That’s every mark so far." At the last page loaded, Next reads Loading or Try again.
- **Empty and failed:** an empty book says "Nobody has drawn in the book yet." with **Draw the first mark**; a book that can't be read shows the error and **Try again** in the page area. Never a blank spread with only a page count.
- **Drawing:** the spread becomes one 4:3 glaze sheet. Directly beside it (directly under it on phones): Ink, Line, the current choice in words ("Cream · Marker"), Undo and Clear. Then the help line, which also says whether the draft is kept on this device ("Your drawing stays on this device until you publish it." or "This browser isn’t keeping your drawing, so publish it before you leave the page."). Then Title and **Publish to the book**. A publish whose answer was lost says "Publishing didn’t get an answer. Your drawing is kept here, and publishing again won’t make a copy."

### Marks on the pot
- **Places:** each original keeps the patch it was composed for; members' drawings share eight more, `c1`–`c8`.
- **The crossing** (`src/lib/transfer.ts`): the pot turns to the place, an exact copy of the ink lifts off the page, narrows into a ribbon and opens onto the place's outline; 720ms; the decal dries from glossy to matte in 450ms. Interrupted by any input, resize or lost context, it settles at once (`data-settled` records it once). Off screen or under reduced motion the decal is simply there.

### Panel
- One at a time, from a part or the account button. Paper card, hairline border, 1rem radius, 1.25rem padding, panel lift.
- **Size:** wide, a card in the reading column, in the entry's place (the set stays where it is); the line panel keeps `min(32rem, 100dvh - 7rem)`, the timer and Last five take their own height. Stacked, a bottom sheet `min(25rem, 55dvh)` tall, one steady height so the pot above stays put. Content scrolls inside when it must, with soft scroll shadows.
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
- **Don't** let the field compete with the ceramics: no texture, no stars or space imagery, no second light, nothing in it moves or answers a click.
- **Don't** let the tear cross text, controls, focus rings or the turning set; it is decoration and never takes a pointer.
- **Don't** treat a lost answer as a refusal, or ask someone to retry a write before checking what happened.
- **Don't** animate anything the visitor didn't start.
