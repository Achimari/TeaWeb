---
name: The Tea Party
description: An abstract magazine opened at one dictionary entry, Tea. Cream ruled paper, strict angular type, and a sculptural cobalt teapot and cup the visitor turns, decorates and uses. Add stickers opens a cream-paper graffiti book; marks drawn in it cross onto the glaze.
colors:
  canvas: "#f1e8d8"
  ink: "#18181c"
  muted: "#55524c"
  line: "#ddd2bf"
  paper: "#fbf7ef"
  cobalt: "#263b84"
  cobalt-deep: "#1a2a62"
  cobalt-wash: "#e3e3ec"
  cobalt-wash-edge: "#c4c7dc"
  hover-tint: "#ece3d2"
  quiet-edge: "#cfc3ae"
  rule: "#a55a50"
  ruling: "rgb(38 59 132 / 0.085)"
  spray: "#df6448"
  cream: "#f6edd7"
  glaze: "#2a49ad"
  field-edge: "#8b8578"
  field-fill: "#fffefb"
  error: "#9a2a1d"
typography:
  headword:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(5.5rem, 50cqi, 15rem)"
    fontWeight: 700
    lineHeight: 0.8
    letterSpacing: "-0.035em"
  headword-tablet:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(7rem, 46cqi, 15rem)"
    fontWeight: 700
  headword-wide:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(8rem, 49cqi, 17rem)"
    fontWeight: 700
  headword-landscape-phone:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(5.5rem, 34svh, 10rem)"
    fontWeight: 700
  pronunciation:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(1.25rem, 0.95rem + 1.1vw, 1.875rem)"
    fontWeight: 500
  definition:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(1.125rem, 0.98rem + 0.62vw, 1.625rem)"
    fontWeight: 500
    lineHeight: 1.32
  action:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
  mark:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    letterSpacing: "0.22em"
  label:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
  title:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
  book-title:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
  display:
    fontFamily: "'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(3.5rem, 2.5rem + 4vw, 5.25rem)"
    fontWeight: 700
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
  input: "0.625rem"
  tile: "0.75rem"
  card: "1rem"
  pill: "999px"
  round: "50%"
  cut-glaze: "0.375rem"
  cut-cover: "0.5rem"
  cut-tag: "0.375rem"
  cut-action: "0.75rem"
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
    rounded: "{rounded.cut-tag}"
    padding: "0 0.875rem"
    height: "{spacing.tap}"
  callout-active:
    backgroundColor: "{colors.cobalt-wash}"
    textColor: "{colors.cobalt-deep}"
  callout-badge:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0.1rem 0.45rem"
  account:
    textColor: "{colors.cobalt}"
    typography: "{typography.mark}"
    rounded: "{rounded.cut-tag}"
    height: "{spacing.tap}"
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 1.125rem"
    height: "{spacing.tap}"
  button-quiet:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 1.125rem"
    height: "{spacing.tap}"
  mode-switch:
    backgroundColor: "{colors.hover-tint}"
    rounded: "{rounded.pill}"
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
    rounded: "{rounded.cut-cover}"
    width: "min(clamp(22.5rem, 33vw, 30rem), 40vw)"
  add-stickers:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    rounded: "{rounded.cut-action}"
    height: "3.5rem"
  add-stickers-open:
    backgroundColor: "{colors.cobalt-deep}"

---

# Design System: The Tea Party

## Overview

**Creative North Star: "An abstract magazine, opened at Tea."**

A page of cream magazine paper (`#f1e8d8`) with faint cobalt ruling every 32px and one warm-red margin rule. It carries one dictionary entry, set as live text: **Tea.** as a huge, upright, cut-corner headword, "[tee] noun." with it, a thin rule, and the definition, "a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water." with "the ultimate comfort drink." on its own line. Beside it stands the sculpture: an original squat cobalt teapot and its flared cup, generated by `scripts/build-teapot.mjs`, starting bare, with a pencil's dashed orbit drawn round it on the paper.

One strong action sits beside the pot (under the set on phones): **Add stickers**, a cobalt cut-corner button. It opens the graffiti book, which holds every mark: the twenty originals and everyone's own drawings. A mark added from the book crosses onto the glaze. The three tea actions, **Tea timer**, **Join the line** and **The first five**, are paper tags on the parts of the set they belong to, or a row of buttons under Add stickers where there is no floor for tags.

The interface is quiet. "The Tea Party" is a small utility masthead, not a headline. Cobalt marks what you can act on; the warm red is the paper's margin rule; vermilion is only in the artwork. Nothing moves unless the visitor moves it.

**Key characteristics:**
- Cream ruled paper, near-black ink, editorial cobalt, one warm-red margin rule.
- One self-hosted family, Chakra Petch (400, 500, 700; latin woff2, OFL), for the entry, the masthead, Add stickers, tags and numbers. Panels and captions run in the system sans.
- A 12/8/4-track grid with an 8px unit, a content box of at most 1440px, edges `clamp(16px, 5vw, 88px)`, gaps `clamp(12px, 1.8vw, 28px)`.
- The 3D set is framed once for a full turn inside the measured free area. The camera doesn't move when the book or a panel opens.
- A still of the same pot and cup stands in while the scene loads and wherever WebGL can't run.
- Every hit area is at least 44px. Reduced motion makes everything instant and turns off scroll-to-turn.

## Colors

### Primary
- **Cobalt** (cobalt): Add stickers, the account label, badges, primary buttons, the running clock, the archive date, focus outlines, links, the placement action and the placed dot, your own place number, the masthead's three pen strokes and the pencil orbit (at 50%).
- **Deep Cobalt** (cobalt-deep): hover and active states; Add stickers while the book is open.
- **Cobalt Wash** (cobalt-wash) with **Wash Edge** (cobalt-wash-edge): hover fill of tags, the account button and preset tiles; your own row in the line; the ring around a just-published mark.

### The paper
- **Paper Field** (canvas): the page and `theme-color`. The 3D canvas is transparent over it.
- **Ruling** (ruling): faint cobalt lines on a 32px rhythm. **Margin Rule** (rule, `#a55a50`): one 1px line at 50% in the left margin, the definition's rule is ink at 55%.
- **Ink** (ink): the entry, titles and body text, and the hue of every shadow.
- **Muted** (muted): ledes, notes, bylines, times, the moderation disclosure.
- **Paper** (paper): a lighter sheet on the field: the book's pages, panel cards, tags.
- **Cream** (cream) on **Glaze** (glaze): the pot's paint on its clay; only on the book's tiles and the drawing sheet.
- **Hairline** (line), **Field Edge**, **Field Fill**, **Quiet Edge**, **Hover Tint**: borders, inputs and quiet surfaces.
- **Kiln Red** (error): field borders, validation messages and "can't be reached" messages.
- Under `prefers-contrast: more`, muted and line darken.

### Named rules
**The Glaze Is the Action Rule.** Cobalt means "you can act on this" or "this is yours", plus the pen's own marks on the paper.

**The Red Is the Paper's Rule.** The warm red belongs to the paper (the margin). It never marks a control, a state or an error. Vermilion belongs to the artwork.

**The Object Carries the Colour Rule.** Interface surfaces stay paper and hairline. Saturation belongs to the teapot and the marks.

## Typography

**Display:** Chakra Petch, self-hosted through `next/font/local` (`src/app/fonts/chakra-petch-{400,500,700}-latin.woff2`, about 10 kB each, SIL OFL), exposed as `--font-display`, with a metric-adjusted Arial fallback, then Arial Narrow and Arial. Upright only: no italics, no synthetic width.
**Body:** the system UI sans.

- **Headword** (700, `clamp(5.5rem, 50cqi, 15rem)` on phones, `clamp(7rem, 46cqi, 15rem)` from 700px, `clamp(8rem, 49cqi, 17rem)` from 1100px, `clamp(5.5rem, 34svh, 10rem)` on a phone on its side; 0.8, -0.035em): the h1 "Tea." Sized from the entry's own width (container units), so it fills its tracks at every size and never runs under the set.
- **Pronunciation** (500, `clamp(1.25rem, 0.95rem + 1.1vw, 1.875rem)`): "[tee] noun." directly under the headword.
- **Definition** (500, `clamp(1.125rem, 0.98rem + 0.62vw, 1.625rem)`/1.32, at most 34ch) under a 1px ink rule: the two sentences, the second on its own line (`<br>`), exact casing and punctuation.
- **Mark** (700, 0.875rem, 0.22em, uppercase): "The Tea Party" in the masthead, with three cobalt pen strokes after it.
- **Action** (700, 1.375rem): **Add stickers**.
- **Label** (600, 1rem): the tea tags; **book title** (700, 1.375rem, uppercase); **title** (700, 1.75rem, uppercase): panel headings.
- **Display / Clock** (700, tabular, cobalt): the running timer.
- **Body** 1rem/1.5; **body-small** 0.9375rem; **note** 0.8125rem/1.4; field labels 0.875rem 600.

The fallback is checked: with the woff2 files blocked, the entry keeps its words and line breaks and nothing scrolls sideways at 320 or 1440 (`e2e/magazine.spec.ts`).

**The Tabular Time Rule.** Every number that counts (clock, badges, places, times, page numbers) uses tabular numerals.

## Layout

**The grid.** `.tea` is a grid of equal tracks inside a centred content box: `--inset = max(--edge, (100% − 1440px) / 2)`, gaps `--gap`, rows on an 8px unit. Four tracks on phones, eight from 700px, twelve from 1100px. The stage bleeds out to the page's edges (`margin-inline: −inset`).

**Phones (under 700px).** One column in reading order: masthead, the entry, the set (`clamp(15rem, min(54svh, 78vw), 30rem)` tall), **Add stickers** full width, then the three teas as a row of buttons. `min-height`, not `height`, so large text grows the page.

**Tablets (700–1099px).** Eight tracks; the entry spans the first six, the set and its actions follow full width (`clamp(22rem, min(50svh, 78vw), 42rem)` tall). Tags float beside their parts.

**Wide (1100px and up).** One screen, `height: 100dvh`. The entry takes tracks 1–5 under the masthead; the stage takes tracks 6–12 and its canvas extends to the viewport's right and bottom edges so the cup's shadow isn't cut. **Add stickers** sits at the stage's bottom left, beside the pot. Under 600px tall the page grows and scrolls instead (the stage keeps at least 32rem).

**The open book (wide).** It takes the reading column: from the masthead to the floor, five tracks wide, exactly where the entry was (the entry is hidden while it is open, and comes back as it was). The pot, the cup, Add stickers and the three tags stay where they were: the camera doesn't refit.

**The open book (narrow).** A modal sheet over the page; see the book below.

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

Made things have cut corners, not rounded ones: Add stickers 0.75rem, tags and the account button 0.375rem, the book's cover 0.5rem, glaze tiles 0.375rem; the headword's own letterforms are cut. Panels keep 1rem corners, inputs 0.625rem; pills for panel buttons and the mode switch; circles for pins, icon buttons and the close button.

## Components

### Masthead
"The Tea Party" in small spaced caps with three cobalt pen strokes at the left; the account (cut corners, cobalt caps: "Sign in", the member's display name, or "Account" while unsure) at the right. Nothing else.

### The entry
An `<article>` labelled by the h1: **Tea.**, "[tee] noun.", the rule, the definition. Real, selectable text in reading order before the set. Its blocks are measured, so the set is framed clear of them.

### Add stickers
The one strong action: a cobalt button with cut corners, paper text in Chakra Petch 700, a sticky-note icon, 3.5rem tall (at least the 44px target at every size). Beside the pot at the stage's bottom left on wide screens, full width under the set on phones. `aria-expanded` and `aria-controls="book"`; on narrow screens also `aria-haspopup="dialog"`. Deep cobalt while the book is open; pressing it again closes the book. It is in the first HTML; without scripts it is hidden (there is no book to open). The pot's one note ("A mark on the teapot didn’t load." **Try again**) and the "Back to “title”" button sit with it.

**The flow:** Add stickers → choose an artwork → **Add to the teapot** → **On the teapot**. A guest is asked to sign in or create an account on the way, and once in, the placement carries on exactly once.

### Callout
A pin on the part (9px paper disc, 2.5px cobalt ring), a 1px cobalt hairline at 50%, and a paper tag: a real `<button>`, 44px tall, cut corners, quiet edge, soft shadow, ink label in Chakra Petch 600. Hover, focus and active fill it with cobalt wash. Placement (`src/lib/callouts.ts`) is unchanged: eight directions at 12, 24 or 40px from the pin, clearest of the sculpture, the masthead, the entry, Add stickers, the book, the panel and each other; a pure function of what is on screen. Tags clear while the pot turns and while the lid or framing glides, except the focused one. A badge (cobalt pill) carries the shared clock or "Ready" on the spout and your ordinal place on the pot.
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
- **Moderation:** for admins only, one disclosure under each mark: **Look after this mark**, opening to **Take off the teapot**, **Hide from everyone** / **Put back in the book**. Every action re-reads the role on the server; a 403 refreshes who the viewer is, so revoked controls go.
- **Around it:** "The graffiti book", **Draw** (the one primary button), the close ×, and Previous · "Page 1 of 10" · Next under a hairline. Arrow keys and Page Up/Down turn it. At the last page loaded, Next reads Loading or Try again.
- **Page turn** (`src/lib/page-turn.ts`): a leaf in six hinged pieces, 560ms; the real pages change at once underneath. A resize, the pen or reduced motion clears it.
- **Drawing:** the spread becomes one 4:3 glaze sheet. Directly beside it (directly under it on phones): Ink, Line, the current choice in words ("Cream · Marker"), Undo and Clear. Then the help line, which also says whether the draft is kept on this device ("Your drawing stays on this device until you publish it." or "This browser isn’t keeping your drawing, so publish it before you leave the page."). Then Title and **Publish to the book**. A publish whose answer was lost says "Publishing didn’t get an answer. Your drawing is kept here, and publishing again won’t make a copy."

### Marks on the pot
- **Places:** each original keeps the patch it was composed for; members' drawings share eight more, `c1`–`c8`.
- **The crossing** (`src/lib/transfer.ts`): the pot turns to the place, an exact copy of the ink lifts off the page, narrows into a ribbon and opens onto the place's outline; 720ms; the decal dries from glossy to matte in 450ms. Interrupted by any input, resize or lost context, it settles at once (`data-settled` records it once). Off screen or under reduced motion the decal is simply there.

### Panel
- One at a time, from a part or the account button. Paper card, hairline border, 1rem radius, 1.25rem padding, panel lift.
- **Size:** wide, a card in the reading column, in the book's place (the set stays where it is); the line panel keeps `min(32rem, 100dvh - 7rem)`, the timer and the first five take their own height. Stacked, a bottom sheet `min(25rem, 55dvh)` tall, one steady height so the pot above stays put. Content scrolls inside when it must, with soft scroll shadows.
- **Account card (modal at every size):** a two-way switch at the top, **Sign in** | **Create an account**, one tap apart; what was typed (username, display name) survives switching, the password does not. Short hints ("3–20 letters (a–z), numbers or _", "Shown beside your drawings.", "At least 10 characters. There’s no email, so keep it safe."). Errors sit under their field and take the focus. The submit reads **Signing in…** / **Creating your account…** with a spinner while it goes. Opened from Publish or Add to the teapot it starts on Create an account (Sign in on a device that has had an account), says why, and once signed in closes and carries on with that action. Opened from the bar it starts on Sign in.
  - **Lost answers:** a request that ran out of time (15s) or got no answer is never treated as a refusal: the page asks who it is first. If even that fails: "Not sure yet" with **Check again**. A lost admin-claim answer that left the device signed out says to sign in again and not to reuse the key.
  - **Signed in:** "Hello, Mia", what the account is for, **Sign out**; for an eligible member the **Admin key** form; for an admin, what they can do and **Go to the book**.
  - **Accounts off:** "Accounts are off" and what still works.
- **Timer:** "Start a tea now" over the four presets (each with a play mark: pressing starts it at once), then, divided by a hairline, "Or set your own time" with Minutes, Seconds and **Start**.
- **The first five:** the archive's date up front in cobalt display, then the list; the note names the business time zone's own city.
- **Errors:** every panel shows a plain Kiln Red message with **Try again** when the shared state can't be reached, and keeps showing the last good state beside it.
- **Focus:** opening moves focus to the first `[data-autofocus]` control; it moves again only for your own action; Escape and the close button return it to whatever opened the panel.

### Buttons
Pill, 2.75rem tall. Primary: cobalt, paper text. Quiet: transparent with a quiet edge. Press scales to 0.97. Busy shows a spinner (0.9s; 2.4s under reduced motion). Links are cobalt, underlined, still 2.75rem tall.

### Voice and copy
Warm, plain and brief. The page says one thing out loud: the entry for Tea. Action labels stay literal: **Add stickers**, **Tea timer**, **Join the line**, **The first five**, **Draw**, **Add to the teapot**, **Publish to the book**, **Sign in**, **Create an account**, **Look after this mark**.
- Timer, idle: "One timer for the whole party. Put the pot on and everyone here watches it count down." Running: "One pot for the whole party: every screen here counts down to 4:12. Anyone can stop it." Ready: "The pot’s ready."
- Join: "Nobody’s here yet. You could be first." / "Pull up a chair: a name is all it takes, no account."
- First five: date, then "The first to pull up a chair that day, in the order they joined the line." Empty: "The table was quiet that day. Nobody joined the line."
- Never invent people, activity or numbers; never call the first five winners or say anyone was served. No technical words on screen.

### Brand mark (favicons)
The teapot as a cream silhouette on a cobalt tile: `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`.

### Turntable interaction
Spout → timer, pot (body, lid, knob, handle) → line, cup → first five, picked with fat invisible hit volumes. Drag is 1:1; a flick coasts (325ms time constant) and any input catches it; arrows turn 15°, Home faces it forward. The cup never turns; the pot stops when input stops.

**Scroll-to-turn** (`TeapotStage`, `scrollTurn` in `src/lib/rotation.ts`). Exactly one path is live at a time:
- **The page fits the screen:** the wheel over the set turns the pot (and is kept from the page).
- **The page scrolls:** scrolling stays native; while the canvas is on screen, the distance the page actually moved (clamped to its range, so rubber-band overscroll does nothing) turns the pot at the wheel's rate, and scrolling back turns it back exactly. The wheel handler stands aside.
- Only a scroll the visitor made counts: wheel, touch, scroll keys within 600ms. A jump the page makes itself (opening a panel on a phone brings the set into view; focus returning), and anything scrolling inside the book or a panel, never turn the pot. Ctrl/⌘-wheel and pinch stay the browser's zoom.
- The yaw is kept across visibility and layout changes. Reduced motion turns scroll-to-turn off (drag and keys still turn, instantly).

## Do's and Don'ts

### Do
- **Do** keep the entry and the sculpture as the two halves of the spread: the entry first in reading order, the pot the larger field.
- **Do** keep cobalt for actionable or "yours" states, the warm red to the paper's margin, vermilion to the artwork.
- **Do** keep the entry live text, measured, so the set is framed clear of it.
- **Do** give every control a 2.75rem hit area.
- **Do** keep moderation folded into each mark's labelled disclosure.
- **Do** say plainly when the server can't be reached, keep the last good state visible, and offer Try again.
- **Do** make every motion land exactly and be instant under reduced motion.

### Don't
- **Don't** add slogans or a second statement; the entry is the only headline.
- **Don't** let type or interface cover the sculpture, its parts, the callouts or a panel.
- **Don't** use the red or vermilion in controls, states or errors.
- **Don't** add a second display family, italics or synthetic widths; panel running text stays in the system sans.
- **Don't** frame the book in a heavy cover or saturated border; it is paper on a floor.
- **Don't** treat a lost answer as a refusal, or ask someone to retry a write before checking what happened.
- **Don't** animate anything the visitor didn't start.
