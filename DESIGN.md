---
name: The Tea Party
description: One dictionary entry, Tea., set like the user's framed dictionary print, on a plain off-white page beside a sculptural cobalt teapot and cup the visitor turns, decorates and uses. Add stickers opens a graffiti book; marks drawn in it cross onto the glaze.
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
  edge: "clamp(16px, 5vw, 88px)"
  gap: "clamp(12px, 1.8vw, 28px)"
  max: "1440px"
components:
  callout:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 0.875rem"
    height: "{spacing.tap}"
  callout-active:
    backgroundColor: "{colors.cobalt-wash}"
    textColor: "{colors.cobalt-deep}"
  callout-badge:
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

A plain, barely warm white page (`#fbfaf7`) with dark type and nothing drawn on it. It carries one dictionary entry, set as live, selectable text: **Tea.** in a quiet serif, "[tee] ***noun.***" (upright brackets, a true bold italic part of speech), one fine dark rule, and the definition in an upright serif: "a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water." with "the ultimate comfort drink." on its own line. Beside it stands the sculpture: an original squat cobalt teapot and its flared cup, generated by `scripts/build-teapot.mjs`, starting bare. Space, the grid and the pottery's own shadows compose the page; the sculpture is the first thing the eye lands on.

One strong action sits by the set: **Add stickers**, a plain cobalt button. It opens the graffiti book, which holds every mark. The three tea actions, **Tea timer**, **Join the line** and **Last five**, are plain buttons on the floor beside their parts, or a row under Add stickers on phones.

The interface is quiet. "The Tea Party" is a small utility masthead; the account button is outlined and secondary. Cobalt marks what you can act on; vermilion is only in the artwork. Nothing moves unless the visitor moves it.

**Key characteristics:**
- A neutral off-white page, near-black ink, editorial cobalt. No ruling, margin rule, orbit marks or ornamental strokes.
- One self-hosted serif, Source Serif 4 (SIL OFL), in two files: upright 400 and bold italic 700, for the entry and the panel and book titles. Controls, labels and running text use the system sans.
- Plain rectangular controls with one modest radius (0.375rem), clear text, visible focus, 44px targets.
- A 12/8/4-track grid with an 8px unit, a content box of at most 1440px, edges `clamp(16px, 5vw, 88px)`, gaps `clamp(12px, 1.8vw, 28px)`.
- The 3D set is framed once for a full turn inside the measured free area. The camera doesn't move when the book or a panel opens.
- A still of the same pot and cup stands in while the scene loads and wherever WebGL can't run; such a browser downloads neither three.js nor the model.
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

**The grid.** `.tea` is a grid of equal tracks inside a centred content box: `--inset = max(--edge, (100% − 1440px) / 2)`, gaps `--gap`, rows on an 8px unit. Four tracks on phones, eight from 700px, twelve from 1100px. The stage bleeds out to the page's edges (`margin-inline: −inset`).

**Phones (under 700px).** One column in reading order: masthead, the entry, the set (`clamp(13rem, min(46svh, 80vw), 28rem)` tall), **Add stickers** full width directly under it, then the three teas as a row. At 390×844 Add stickers ends at y≈640 and at 320×568 at y≈547, both in the first view. Under 640px tall the entry tightens further.

**A phone on its side (560–1099px wide, at most 520px tall).** The entry and the masthead take the left three of eight tracks; the set, Add stickers and the teas take the rest, so the set starts at the top of the first view.

**Tablets (700–1099px).** Eight tracks; the entry spans the first six, the set and its actions follow full width (`clamp(20rem, min(48svh, 76vw), 40rem)` tall).

**Stacked scrolling (under 1100px).** A runway (`.runway`, 34svh) follows the set, and where the whole set fits (at least 540px tall) the stage is `position: sticky; top: 0`, so the page's own scroll turns the pot while it stays in view: about 180px of travel on a 390×844 phone and 230px on an 820×1180 tablet, 45–60° of turn. With large text or a short window the page simply scrolls.

**Wide (1100px and up).** One screen, `height: 100dvh`. The entry takes tracks 1–4, vertically centred, small against the stage in tracks 6–12, whose canvas extends to the viewport's right and bottom edges so the cup's shadow isn't cut. **Add stickers** sits at the stage's bottom left, beside the pot. Under 600px tall the page grows and scrolls instead (the stage keeps at least 32rem).

**The open book (wide).** It takes the reading column: from the masthead to the floor, five tracks wide, where the entry was (the entry is hidden while it is open). The pot, the cup, Add stickers and the three buttons stay where they were: the camera doesn't refit.

**The open book (narrow).** A modal sheet over the page; see the book below. Resized across 1100px while open, it becomes the sheet and takes the focus if it was outside; back wide, the focus stays where it is.

**Framing.** The free area is the canvas's box (plus its overhang) less what is measured over it: the masthead, the entry's blocks, the `.stickers` box, the return button. Wide, two candidates are tried (room above, or beside, Add stickers) and the larger fit wins. The camera fits the full rotational envelope of the pot plus the cup and refits only when the lid, the viewport, fonts or cup placement change.

**Home view.** Yaw 0.3 rad on wide screens; -0.45 rad under 700px.

**The Fit Not Clip Rule.** Fit the screen by layout, never by hiding content. When the page is taller than the screen, it scrolls natively.

**The Book Doesn't Cover the Pot Rule.** On wide screens the open book and the pot are side by side; only ink crosses between them. On narrow screens the book is a sheet over the pot: a placement is confirmed on the page, and **See it there** closes the sheet to show it.

## Elevation & Depth

- **Book rest:** a 1px ink hairline at 7%, two paper sheets offset 3px and 6px beneath (with ink hairlines), and one soft shadow `0 26px 40px -26px` ink at 50%. The spine is a soft inner shade on each page's inner edge.
- **Panel lift:** `0 30px 60px -24px` ink at 35%. Under the account card, the floor's colour at 55% rises over everything behind it.
- **Callout tag:** `0 8px 18px -12px` ink at 45%: a paper tag set down on the floor.

### Scene and materials (not UI tokens)
- Renderer: NeutralToneMapping, transparent background, pixel ratio capped at 2 (1.5 on coarse pointers). It renders only when something changes.
- Light: a soft gradient studio environment, one large gentle source high left (the studio highlight on the belly) and a faint cool rim behind right; a warm key lays a soft shadow on a ShadowMaterial floor.
- **Ceramic grain:** every glaze but the tea gets a fine procedural grain in the shader (colour ×0.93–1.05, roughness ±0.08), so the glaze reads as fired clay, not plastic.
- Camera: 24° FOV, looking along (0.12, 0.36, 1); position solved from the free area.
- **Model** (`scripts/build-teapot.mjs`, after `design/tea-editorial/ceramic-model-sheet.png`): a squat cobalt belly on a stepped foot (`#2a47b2`, roughness 0.56, clearcoat 0.16), one signed-distance body with filleted joins for the belly, the tapered hollow spout (cream lip) and the ribbon loop handle; a separate disc lid with an ivory pebble finial; a flared cup with an ivory inside, amber tea (`#8a3c05`) and a fluted foot. 165 kB, 14 meshes, 34,642 triangles (budget 50,000). Scene contracts kept: Teapot, BodyGlaze, Lid, Spout, HitSpout, HitSpoutTip, HitCup, SpoutLip, KnobTop, CupRim.
- **Painted surface:** `src/lib/body-profile.mjs` is the belly's profile; every slot in `src/lib/graffiti.ts` keeps its ID and angle and was refit onto the new belly band (heights 0.36–1.24, arc-preserving widths), so saved placements land in the same place. A test checks that every slot lies on the bare glaze, clear of the spout's root, the handle and the lid.
- **Still** (`public/still/teapot.webp`, 810×463, 17 kB): the same model and cup at the wide home view on a transparent background, rendered from the running scene by `scripts/build-still.mjs`. It stands in during loading and when WebGL is unavailable, never in the tab order, decorative (`alt=""`): the buttons carry the meaning.

## Shapes

Plain shapes. Every control (Sign in, Add stickers, the three tea buttons, panel buttons, the mode switch's halves) is a rectangle with the same modest 0.375rem radius; no clipped or cut corners. The book's cover and its glaze tiles keep 0.5rem and 0.375rem, panels 1rem, inputs 0.625rem; circles for pins, icon buttons and the close button.

## Components

### Masthead
"The Tea Party" in small spaced muted caps at the left; the account at the right, a secondary outlined button ("Sign in", the member's display name, or "Account" while unsure). Nothing else.

### The entry
An `<article>` labelled by the h1: **Tea.**, "[tee] ***noun.***", the rule, the definition. Real, selectable text in reading order before the set. Its blocks are measured, so the set is framed clear of them.

### Add stickers
The one strong action: a plain cobalt button (0.375rem radius), white sans 600 text, a sticky-note icon, 3rem tall (at least the 44px target at every size). Beside the pot at the stage's bottom left on wide screens, full width under the set on phones. `aria-expanded` and `aria-controls="book"`; on narrow screens also `aria-haspopup="dialog"`. Deep cobalt while the book is open; pressing it again closes the book. It is in the first HTML; without scripts it is hidden (there is no book to open). The pot's one note ("A mark on the teapot didn’t load." **Try again**) and the "Back to “title”" button sit with it.

**The flow:** Add stickers → choose an artwork → **Add to the teapot** → **On the teapot**. A guest is asked to sign in or create an account on the way, and once in, the placement carries on exactly once.

### Callout
A pin on the part (9px paper disc, 2.5px cobalt ring), a 1px cobalt hairline at 50%, and a plain button: a real `<button>`, 44px tall, 0.375rem radius, quiet edge, soft shadow, ink label in the system sans 600. Hover, focus and active fill it with cobalt wash. Placement (`src/lib/callouts.ts`) is unchanged: eight directions at 12, 24 or 40px from the pin, clearest of the sculpture, the masthead, the entry, Add stickers, the book, the panel and each other; a pure function of what is on screen. Tags clear while the pot turns and while the lid or framing glides, except the focused one. A badge (cobalt pill) carries the shared clock or "Ready" on the spout and your ordinal place on the pot.
- **Fallback:** while loading, or without WebGL, the still stands in the pot's place and the three tags sit as a row under Add stickers (as they always do on phones), with "This device can’t turn the teapot, so its three parts are buttons here." above them when WebGL is unavailable. The turntable leaves the tab order.

### The book opening
In from just beside where it rests: from the left, over the reading column (wide), or from below (narrow), with a fade; opacity 180ms, position 240ms, exponential ease-out (`--out`), out along the same path. CSS transitions from the current value, so a reversed toggle turns back mid-way. Instant under reduced motion.

### Lid (the one authored motion)
Choosing the pot opens its lid as the panel appears; closing or switching sets it back along the same path. Lift 0.16, tip back over the far edge to 58° and settle; critically damped (rate 9/s), no bounce, reversible; instant under reduced motion.

### The graffiti book
- **Closed** on arrival (`data-closed`, `display: none`; not `hidden`, whose Tailwind rule the page without scripts couldn't undo): out of the layout and the keyboard's way, its previews unpainted and their ink and the pages ahead unfetched until it opens. Opening and closing only show and hide it, so the page, the mark and the drawing survive.
- **Closed, with ink missing from the pot:** the page says so beside Add stickers ("A mark on the teapot didn’t load." **Try again**), since the open book, which otherwise says it, isn't there.
- **Open, wide:** the reading column, five tracks wide from the masthead to the floor, a disclosure of Add stickers: the focus stays on the opener and Tab goes on into the book. A tea panel opening takes its place for a while; closing that panel gives it back without moving the focus from the tea callout.
- **Open, narrow:** a sheet from just under the top of the screen to the bottom (at most 40rem wide, safe areas respected), a modal dialog with the floor's light over the page behind. It takes the focus, keeps Tab inside, and Escape or its close button give the focus back to what opened it.
- **The object:** one sheet of cream paper with a few sheets beneath and one soft shadow; its head (title, **Draw**, the close ×, "Close graffiti book") stays at the top while the pages scroll. One page at a time, the fold a faint shade at its left; two pages, with the spine between them, only where the book's own width is 38rem or more.
- **A mark:** the artwork leads: its ink on a tile of the pot's glaze. Under it, quietly, the title (650) and a line with "One of the originals" or "by …" and one action: **+ Add to the teapot** (a cobalt text action with a plus), which reads **Adding…** with a spinner while it goes, then becomes **● On the teapot** (a cobalt dot and an underlined link that turns the pot to it). A full pot answers "The teapot is full right now. Your mark is safe in the book." under the mark; a hidden mark (admins only) is faded and says "Hidden from the book"; missing ink says "This drawing didn’t load." with **Try again**. A just-published mark wears a wash-edge ring and the book says "It’s in the book. Add it to the teapot whenever you like."
- **Moderation:** for admins only, one disclosure under each mark: **Look after this mark**, opening to **Take off the teapot** (frees its place; the sticker stays in the book), **Hide from everyone** / **Put back in the book** (reversible), and **Delete sticker** in Kiln Red. Delete asks first, in place: "Delete “Title”? This permanently removes it from the book and from the teapot for everyone. It can’t be undone." with **Delete permanently** (filled Kiln Red) and **Cancel**, which takes the focus; Escape cancels. Afterwards the focus moves to the sticker beside it, or to the book's heading if it was the last on the spread, and "“Title” is deleted." is announced. Every action re-reads the role on the server; a 403 refreshes who the viewer is, so revoked controls go.
- **Around it:** "The graffiti book", **Draw** (the one primary button), the close ×, and Previous · "Page 1 of 10" · Next under a hairline. Arrow keys and Page Up/Down turn it. At the last page loaded, Next reads Loading or Try again.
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
- Join: "Nobody’s here yet. You could be first." / "Pull up a chair: a name is all it takes, no account."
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
- **Don't** let type or interface cover the sculpture, its parts, the callouts or a panel.
- **Don't** use vermilion in controls, states or errors.
- **Don't** draw on the page: no ruling, margin rule, orbit or pen marks, ornamental slashes or clipped control shapes.
- **Don't** add a second display family or synthesised styles; the only italic is "noun.", and panel running text stays in the system sans.
- **Don't** frame the book in a heavy cover or saturated border; it is paper on a floor.
- **Don't** treat a lost answer as a refusal, or ask someone to retry a write before checking what happened.
- **Don't** animate anything the visitor didn't start.
