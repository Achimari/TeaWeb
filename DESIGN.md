---
name: The Tea Party
description: A small art installation you can touch. One satin-cobalt teapot and its cup stand on a warm gallery floor beside an open cream-paper graffiti book; marks drawn in the book cross onto the glaze, and a single wall label names the piece.
colors:
  canvas: "#f3f0ea"
  ink: "#16181f"
  muted: "#5d5c63"
  line: "#e2ddd3"
  paper: "#fffdf9"
  paper-under: "#eee6d6"
  cobalt: "#2140a0"
  cobalt-deep: "#172f78"
  cobalt-wash: "#e8ecf8"
  cobalt-wash-edge: "#c7d0ee"
  spray: "#df6448"
  cream: "#f6edd7"
  glaze: "#2a49ad"
  field-edge: "#8b8578"
  field-fill: "#fffefb"
  quiet-edge: "#d3cdc1"
  hover-tint: "#f1ece2"
  error: "#9a2a1d"
  muted-high-contrast: "#3d3c42"
  line-high-contrast: "#8c8478"
typography:
  headline:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(2.5rem, 1.1rem + 4.4vw, 5.25rem)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 80"
  headline-short:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(2.25rem, 1rem + 4vw, 4rem)"
    fontWeight: 800
    lineHeight: 0.86
  hint:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.35
  display:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "clamp(3.5rem, 2.5rem + 4vw, 5.25rem)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 85"
  title:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 80"
  book-title:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 80"
  place:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 750
    fontFeature: "tnum"
    fontVariation: "'wdth' 85"
  mark:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 750
    lineHeight: 1
    letterSpacing: "0.16em"
    fontVariation: "'wdth' 75"
  label:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 750
    letterSpacing: "0.06em"
    fontVariation: "'wdth' 78"
  label-compact:
    fontFamily: "Bricolage Grotesque, 'Arial Narrow', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 750
    letterSpacing: "0.06em"
    fontVariation: "'wdth' 78"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-small:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
  note:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  input: "0.625rem"
  tile: "0.75rem"
  card: "1rem"
  pill: "999px"
  round: "50%"
  cut-glaze: "0.375rem"
  cut-cover: "0.5rem"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.25rem"
  tap: "2.75rem"
  edge: "clamp(1rem, 2.4vw, 2rem)"
components:
  callout:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.cobalt}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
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
    backgroundColor: "{colors.paper}"
    textColor: "{colors.cobalt}"
    rounded: "{rounded.pill}"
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
---

# Design System: The Tea Party

## Overview

**Creative North Star: "A small installation you can touch"**

A gallery floor, warm and light. On it stands one sculpture: an original satin-cobalt teapot and its cup, generated by `scripts/build-teapot.mjs`, starting bare. Beside it lies an open graffiti book in cream paper, holding every mark: the twenty originals (a worn "ЧАЙ" stencil, "take five", "NO RUSH", "SIP SLOW / STAY LONG", a "T.P." throw-up, drips, stars, arrows) and everyone's own drawings. A mark added from the book crosses onto the clay. One wall label names the piece: **THE POT’S ON.**, with a single vermilion stroke under "ON.", and one line of instruction.

The sculpture is the anchor. On wide screens it takes the larger column, its wall label at the top; the book lies beside it in the smaller one. On phones the sculpture comes first, a little shorter than the screen, so the three tea actions and the start of the book are both in the first view.

The interface is quiet. Three small paper tags on the floor beside the spout, the lid and the cup are the controls, and at most one paper card opens from them. Cobalt, from the glaze, marks only what you can act on; vermilion, from the paint, appears exactly once in the interface (the label's stroke) and otherwise only in the artwork. Nothing moves unless the visitor moves it.

**Key characteristics:**
- Warm gallery floor, near-black ink, one cobalt action colour from the glaze, one controlled vermilion accent from the paint, cream paper.
- One self-hosted variable family (Bricolage Grotesque) for the label, titles, tags and numbers; panels and captions run in the system sans.
- One shared grid: a compact utility bar over the book and the sculpture, proportioned 4:5 on wide screens.
- The 3D set is full-bleed behind the grid, framed to one envelope for a full turn inside the measured free area.
- A still of the same pot and cup stands in while the scene loads and wherever WebGL can't run.
- Every hit area is at least 44px; reduced motion makes everything instant.

## Colors

### Primary
- **Cobalt** (cobalt): callout text and pin rings, hairlines (at 50%), badges, primary buttons, the running clock, the archive date, focus outlines, links, the placement action and the placed dot, your own place number.
- **Deep Cobalt** (cobalt-deep): hover and active text; primary button hover.
- **Cobalt Wash** (cobalt-wash) with **Wash Edge** (cobalt-wash-edge): hover fill of callouts, the account button and preset tiles; your own row in the line; the ring around a just-published mark.

### The accent
- **Spray Vermilion** (spray): the teapot's own paint. In the interface it is used once, as the underline stroke under "ON." in the wall label. It never marks a control, a state or an error. Inside the artwork (the book's tiles, the pot) it is the paint itself.

### Neutral
- **Gallery Floor** (canvas): page background and `theme-color`. The 3D canvas is transparent over it.
- **Ink** (ink): the label, the mark, titles and body text, and the hue of every shadow.
- **Muted Slate** (muted): the hint, ledes, notes, bylines, times, the moderation disclosure.
- **Paper** (paper) and **Paper Under** (paper-under): the book's pages and the few sheets beneath them; panel cards, callout tags, the account button.
- **Cream** (cream) on **Glaze** (glaze): the pot's paint on its clay; only on the book's tiles and the drawing sheet.
- **Hairline** (line), **Field Edge**, **Field Fill**, **Quiet Edge**, **Hover Tint**: borders, inputs and quiet surfaces.
- **Kiln Red** (error): field borders, validation messages and "can't be reached" messages.
- Under `prefers-contrast: more`, muted and line darken.

### Named rules
**The Glaze Is the Action Rule.** Cobalt means "you can act on this" or "this is yours". Nothing else is cobalt.

**The One Stroke Rule.** Vermilion appears in the interface once, under the headline's last word. Everywhere else it belongs to the artwork.

**The Object Carries the Colour Rule.** Interface surfaces stay paper, canvas and hairline. Saturation belongs to the teapot and the marks.

## Typography

**Display:** Bricolage Grotesque, self-hosted variable woff2 (`src/app/fonts/bricolage-grotesque-latin.woff2`; weight 200–800, width 75–100%, optical size 12–96).
**Body:** the system UI sans.

- **Headline** (800, width 80%, clamp(2.5rem, 1.1rem + 4.4vw, 5.25rem), 0.86, -0.02em, uppercase, balanced): "THE POT’S ON." The one statement on the page; it is a `<p>`, not the h1. Under 640px tall: clamp(2.25rem, 1rem + 4vw, 4rem).
- **Hint** (system sans 500, 0.9375rem/1.35, muted, at most 30ch): "Turn it. Tap the spout, the pot or the cup."
- **Mark** (750, width 75%, 0.875rem, 0.16em, uppercase): the h1 "THE TEA PARTY" at the left of the utility bar.
- **Book title** (800, width 80%, 1.375rem, uppercase): "THE GRAFFITI BOOK" / "YOUR MARK".
- **Title** (800, width 80%, 1.75rem): panel headings.
- **Display / Clock** (800, width 85%, tabular, cobalt): the running timer.
- **Label** (750, width 78%, 0.9375rem, 0.06em, uppercase, cobalt): callouts and the account button; 0.875rem under 700px.
- **Place** (750, width 85%, 1.125rem, tabular): place numbers.
- **Body** 1rem/1.5; **body-small** 0.9375rem for ledes and caption titles (650); **note** 0.8125rem/1.4 for bylines, notes, times and errors; field labels 0.875rem 600.

**The Tabular Time Rule.** Every number that counts (clock, badges, places, times, page numbers) uses tabular numerals.

## Layout

**One shared grid.** `.tea` is a grid padded by `--edge` or the safe-area inset. The 3D stage sits behind it (z 0); the label, the book and the bar at z 1–2; callouts at z 2; the panel at z 3; flying ink at z 5.

**Wide (1100px and up).** One screen: `height: 100dvh`, columns `4fr 5fr` with a clamp(2rem, 4vw, 4.5rem) gap, areas `top top / book label / book .`. The utility bar spans the top; the book fills the left column's height; the wall label heads the right column and the sculpture is framed below it. The stage is absolutely positioned full-bleed, so the floor runs under everything. Under 600px tall the page grows and scrolls instead.

**Stacked (under 1100px).** Areas `top / pot / book`. The bar, then the stage at `clamp(20rem, min(62svh, 110vw + 4rem), 46rem)` with the wall label laid over its top (and measured), then the book. At 390×844 the three callouts, Draw and the first artwork are all in the first view; at 320×568 the callouts and Draw are, and everything else is one vertical scroll away. "Back to the teapot" at the foot of the book returns to the pot; after **On the teapot** or **See it there**, a "Back to “title”" button at the foot of the stage returns to that exact mark and focuses it.

**Framing.** The free area is measured from the DOM: the bar and every `.say` (the headline and hint above, the return button below), the book on wide screens. With a sheet open on stacked screens, the set keeps to the part of the stage that stays above the sheet once the stage is scrolled to the top. The camera fits the full rotational envelope of the pot plus the cup and refits only when the lid, panel, viewport, fonts or cup placement change.

**Home view.** Yaw 0.3 rad on wide screens; -0.45 rad under 700px.

**The Fit Not Clip Rule.** Fit the screen by layout, never by hiding content. When the page overflows, it scrolls, and then the wheel scrolls the page, not the pot.

**The Book Doesn't Cover the Pot Rule.** The book and the pot are side by side or one above the other. Only ink crosses between them.

## Elevation & Depth

- **Book rest:** a 1px ink hairline at 7%, two paper sheets offset 3px and 6px beneath (paper-under with ink hairlines), and one soft shadow `0 26px 40px -26px` ink at 50%. The spine is a soft inner shade on each page's inner edge.
- **Panel lift:** `0 30px 60px -24px` ink at 35%. Under the account card, the floor's colour at 55% rises over everything behind it.
- **Callout tag:** `0 8px 18px -12px` ink at 45%: a paper tag set down on the floor.

### Scene and materials (not UI tokens)
- Renderer: NeutralToneMapping, transparent background, pixel ratio capped at 2 (1.5 on coarse pointers). It renders only when something changes.
- Light: a soft gradient studio environment, one large gentle source high left and a faint cool rim behind right; a warm key lays a soft shadow on a ShadowMaterial floor at 0.13.
- Camera: 24° FOV, looking along (0.12, 0.36, 1); position solved from the free area.
- Model (`scripts/build-teapot.mjs`): one body of revolution in satin cobalt `#2846b0` (roughness 0.46, clearcoat 0.3), cream interior and tea, a separate lid assembly, one tapering spout, one loop handle, a handleless cup.
- **Still** (`public/still/teapot.webp`, 709×437, 15 kB): the same model and cup at the wide home view on a transparent background, rendered from the running scene by `scripts/build-still.mjs`. It stands in during loading and when WebGL is unavailable, never in the tab order, decorative (`alt=""`): the buttons carry the meaning.

## Shapes

Pills for buttons, callout tags, the account button and the mode switch; circles for pins, icon buttons and the close button; 1rem for cards and the sheet; 0.75rem for preset tiles; 0.625rem for inputs. The book is a made thing, so its corners are cut, not rounded: cover 0.5rem, glaze tiles 0.375rem.

## Components

### Utility bar
The mark at the left, the account button at the right (a paper pill with a quiet edge, cobalt label caps: "SIGN IN", the member's display name, or "ACCOUNT" while unsure). Nothing else.

### Wall label
The headline and the hint, top of the sculpture's column (wide) or laid over the top of the stage (stacked). Both are `.say` blocks, so the set is framed clear of them.

### Callout
A pin on the part (9px paper disc, 2.5px cobalt ring), a 1px cobalt hairline at 50%, and a paper tag: a real `<button>`, 44px tall, pill, quiet edge, soft shadow, cobalt label caps. Hover, focus and active fill it with cobalt wash. Placement (`src/lib/callouts.ts`) is unchanged: eight directions at 12, 24 or 40px from the pin, clearest of the sculpture, the bar, every `.say`, the book, the panel and each other; a pure function of what is on screen. Tags clear while the pot turns and while the lid or framing glides, except the focused one. A badge (cobalt pill) carries the shared clock or "Ready" on the spout and your ordinal place on the pot.
- **Fallback:** while loading, or without WebGL, the still stands in the pot's place and the three tags sit as a centred row at the foot of the stage, with "This device can’t turn the teapot, so its three parts are buttons here." above them when WebGL is unavailable. The turntable leaves the tab order.

### Lid (the one authored motion)
Choosing the pot opens its lid as the panel appears; closing or switching sets it back along the same path. Lift 0.16, tip back over the far edge to 58° and settle; critically damped (rate 9/s), no bounce, reversible; instant under reduced motion.

### The graffiti book
- **The object:** cream pages lying open, a soft fold at the spine, a few sheets beneath, one soft shadow. Two marks a page; on phones one page, the fold at its left.
- **A mark:** the artwork leads: its ink on a tile of the pot's glaze. Under it, quietly, the title (650) and a line with "One of the originals" or "by …" and one action: **+ Add to the teapot** (a cobalt text action with a plus), which reads **Adding…** with a spinner while it goes, then becomes **● On the teapot** (a cobalt dot and an underlined link that turns the pot to it). A full pot answers "The teapot is full right now. Your mark is safe in the book." under the mark; a hidden mark (admins only) is faded and says "Hidden from the book"; missing ink says "This drawing didn’t load." with **Try again**. A just-published mark wears a wash-edge ring and the book says "It’s in the book. Add it to the teapot whenever you like."
- **Moderation:** for admins only, one disclosure under each mark: **Look after this mark**, opening to **Take off the teapot**, **Hide from everyone** / **Put back in the book**. Every action re-reads the role on the server; a 403 refreshes who the viewer is, so revoked controls go.
- **Around it:** "The graffiti book", **Draw** (the one primary button), and Previous · "Pages 1–2 of 10" · Next. Arrow keys and Page Up/Down turn it. At the last page loaded, Next reads Loading or Try again.
- **Page turn** (`src/lib/page-turn.ts`): a leaf in six hinged pieces, 560ms; the real pages change at once underneath. A resize, the pen or reduced motion clears it.
- **Drawing:** the spread becomes one 4:3 glaze sheet. Directly beside it (directly under it on phones): Ink, Line, the current choice in words ("Cream · Marker"), Undo and Clear. Then the help line, which also says whether the draft is kept on this device ("Your drawing stays on this device until you publish it." or "This browser isn’t keeping your drawing, so publish it before you leave the page."). Then Title and **Publish to the book**. A publish whose answer was lost says "Publishing didn’t get an answer. Your drawing is kept here, and publishing again won’t make a copy."

### Marks on the pot
- **Places:** each original keeps the patch it was composed for; members' drawings share eight more, `c1`–`c8`.
- **The crossing** (`src/lib/transfer.ts`): the pot turns to the place, an exact copy of the ink lifts off the page, narrows into a ribbon and opens onto the place's outline; 720ms; the decal dries from glossy to matte in 450ms. Interrupted by any input, resize or lost context, it settles at once (`data-settled` records it once). Off screen or under reduced motion the decal is simply there.

### Panel
- One at a time, from a part or the account button. Paper card, hairline border, 1rem radius, 1.25rem padding, panel lift.
- **Size:** wide, a 24rem card laid over the book (the book fades to 0.45 and rests); the line panel keeps `min(32rem, 100dvh - 7rem)`, the timer and the first five take their own height. Stacked, a bottom sheet `min(25rem, 55dvh)` tall, one steady height so the pot above stays put. Content scrolls inside when it must, with soft scroll shadows.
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
Warm, plain and brief. The page says one thing out loud, "THE POT’S ON.", and one instruction. Action labels stay literal: **Tea timer**, **Join the line**, **The first five**, **Draw**, **Add to the teapot**, **Publish to the book**, **Sign in**, **Create an account**, **Look after this mark**.
- Timer, idle: "One timer for the whole party. Put the pot on and everyone here watches it count down." Running: "One pot for the whole party: every screen here counts down to 4:12. Anyone can stop it." Ready: "The pot’s ready."
- Join: "Nobody’s here yet. You could be first." / "Pull up a chair: a name is all it takes, no account."
- First five: date, then "The first to pull up a chair that day, in the order they joined the line." Empty: "The table was quiet that day. Nobody joined the line."
- Never invent people, activity or numbers; never call the first five winners or say anyone was served. No technical words on screen.

### Brand mark (favicons)
The teapot as a cream silhouette on a cobalt `#2140a0` tile: `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`.

### Turntable interaction
Spout → timer, pot (body, lid, knob, handle) → line, cup → first five, picked with fat invisible hit volumes. Wheel turns the pot (only when the page doesn't scroll); drag is 1:1; a flick coasts (325ms time constant) and any input catches it; arrows turn 15°, Home faces it forward. Reduced motion: instant turns, no coast.

## Do's and Don'ts

### Do
- **Do** keep the sculpture the anchor: the larger column on wide screens, first on phones.
- **Do** keep cobalt for actionable or "yours" states only, and vermilion to the one stroke.
- **Do** make every block of label type a measured `.say`.
- **Do** give every control a 2.75rem hit area.
- **Do** keep moderation folded into each mark's labelled disclosure.
- **Do** say plainly when the server can't be reached, keep the last good state visible, and offer Try again.
- **Do** make every motion land exactly and be instant under reduced motion.

### Don't
- **Don't** bring back slogans, stickers or a second statement; one headline only.
- **Don't** let type or interface cover the sculpture, its parts, the callouts or a panel.
- **Don't** use vermilion in controls, states or errors.
- **Don't** add a second display family or set running text in the display face.
- **Don't** frame the book in a heavy cover or saturated border; it is paper on a floor.
- **Don't** treat a lost answer as a refusal, or ask someone to retry a write before checking what happened.
- **Don't** animate anything the visitor didn't start.
