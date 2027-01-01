# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

English-speaking visitors to a small, playful tea gathering. They come to leaf through a graffiti book, look at and turn an object, time a cup of tea, and take a place in the day's line. Looking needs no account; taking a place in the line, publishing a drawing or putting a mark on the teapot does. Most visits are short, on a phone or a laptop.

## Product Purpose

The Tea Party is one page at `/`: one dictionary entry, **Tea.**, set like the user's framed dictionary print, on a plain off-white page torn open onto an abstract twilight horizon, where an original 3D cobalt teapot and its cup stand on a softly lit floor. The object can be touched and turned. **Add stickers** opens the graffiti book. The book holds every mark, starting with the twenty originals; the teapot starts bare and wears the marks people put on it. Three parts of the object do three more things:
- the spout shows the one tea timer everyone shares (an admin starts it)
- the pot lets you join today's shared line (its lid lifts open as you do)
- the cup shows **Last five**: the most recent people who joined the line while the last finished timer ran

Success means a visitor remembers the teapot, sees their own drawing land on it, finds all three parts without instructions, and can join or leave the line in seconds.

## Positioning

The book and the object are the interface. You turn pages, draw, and watch the ink cross onto the glaze; you turn the teapot by scrolling, dragging or with the arrow keys, and choose its parts, rather than navigating an app. Joining the line asks for an account, once, and then one confirming press.

## Operating Context

- Desktop and phone browsers; mouse wheel, trackpad, touch and keyboard are all first-class.
- Visitors come back during the day, so a reload must restore their place in line and the running timer.
- One mode: everything is shared through the server's PostgreSQL database. Every device sees the same line and the same timer, live. If the database can't be reached, the page says so and disables joining and the timer; there is no private, browser-only fallback.

## Capabilities and Constraints

- **The graffiti book:**
  - Closed on arrival, so the entry and the teapot are what a visitor sees first. **Add stickers**, the last of the four buttons under the set, the cobalt one after the three teas, opens it at every width. There is one opener in the page.
  - The flow is Add stickers → choose an artwork → **Add to the teapot** → **On the teapot** with **See it there** beside the mark. See it there closes the reader, shows the pot and turns it the shortest way to the mark; **Back to “title”** under the entry returns to the same mark.
  - Open, it is a reader over the whole screen at every width, holding a bound book at the screen's centre: a spread of two pages W = min(free width, 1.5 × free height, 1120px), H = W / 1.5, or one bound page where two would be cramped. One sticker to a page, numbered the same at every size ("Pages 1–2 of 20" on a laptop, "Page 1 of 20" on a phone, with the originals). Newest marks first, the twenty originals at the back. The page behind keeps its scroll position and the pot its turn.
  - An empty book invites the first drawing. If the book can't be read, the page area says so with Try again; it is never a blank spread with only a page count.
  - Closing it loses nothing: the page, the mark being looked at, and any drawing (strokes, undo, title, ink and line) are there when it reopens.
  - Its first page is in the first HTML, closed; without scripts it is simply open.
  - Anyone can browse and draw (mouse, finger or pen; three inks, three lines; Undo, Clear, a title). The draft stays on the device until it is published.
  - Publishing needs an account and puts the drawing in the book. Signing in returns the visitor to the same drawing. Adding a mark works the same way: a guest who signs in or creates an account on the way gets that mark placed, exactly once.
- **Marks on the teapot:**
  - Adding a mark is a separate, deliberate action on any mark in the book, by any member. Everyone sees the same pot, on every visit.
  - Each original has the place it was composed for. There are eight more places for members' drawings; when they are taken, the drawing stays in the book and the page says the pot is full.
  - Only an admin can take a mark off the pot (it stays in the book and its place is free again), hide it from the book, or put it back in the book. Hiding also takes it off the pot. These are reversible.
  - An admin can also **delete a sticker** permanently, originals included, after a confirmation that names it: it leaves the book, the ink endpoint and the pot for everyone, at once and after a reload. Deletion survives re-delivering the originals and a late publish retry can't bring the drawing back. If the first HTML can't read the book, the page says it can't be reached instead of showing a catalogue it can't vouch for.
- **Members:** a username, a display name and a password; no email, so a lost password cannot be recovered. The first admin claims a one-time key set by whoever runs the site.
- **Places belong to accounts:** a place in the line is held by the member's account, not the browser, so it follows them to every device and two accounts sharing a browser stay independent. Places taken anonymously before December 2026 stay readable on the roster and are never handed to whoever signs in.
- **Display names:** 2–24 characters, validated in the API and in the database.
- **The line:**
  - One place per member per business day, first come first served, enforced by the database. Duplicate submits and a second device keep a single place.
  - Anyone can see who is already in today's line and Last five. A guest sees **Sign in to join**; signing in or creating an account brings them back to the line, where **Join as {name}** takes the place with the account's display name.
  - Only the place's owner can leave it. Public responses never carry account ids or keys.
  - A daily capacity limit and per-address rate limits bound abuse.
- **The business day:** the calendar date in Europe/Riga (configurable), daylight-saving time included; timestamps are stored in UTC.
- **Daily archive:**
  - At the end of each day the first five are archived and the line is cleared, transactionally and idempotently.
  - The server runs this on a five-minute schedule, plus a check on every line read and write.
- **Last five (the cup):** up to five of the most recent distinct people who successfully joined the line between the last finished timer's start and its deadline, newest first, with that timer's label and the time it was ready (business time zone). The running timer, or one stopped before its deadline, leaves the previous result showing; a finished run nobody joined shows an empty list for that run; before any timer has finished it says so. The result is stored with the timer's run, so a restart, the next timer, clearing it or the midnight rollover can't erase it. It shows names and times only. Never called winners; nothing implies anyone was served. The daily first-five archive is still kept and served at `/api/archive` for anything that reads it.
- **The tea timer:** one timer for the whole site, owned by the server, not by whoever started it. Only a signed-in admin may start it (the role is read from the database on every start) while it is idle or finished; everyone sees the countdown and Ready, and anyone may stop or clear it. Simultaneous starts: one wins, the rest get the running timer. A Stop only ends the timer it was pressed for. At the deadline everyone sees Ready until it is cleared or the next pot starts. Each device counts down to the server's deadline against its measured clock offset.
- **Notifications:** optional and local to each device; permission is asked only when the visitor presses the button.
- Hosting, the database setup and the limits are recorded in `DEPLOY.md`.

## Brand Commitments

- Name: The Tea Party.
- Composition: the user's framed **Tea.** dictionary print is the current typographic brief (December 2026): a quiet serif headword, "[tee]" upright with "noun." in true bold italic, one fine dark rule, an upright serif definition, on a plain neutral page. One dictionary entry, set in Source Serif 4, faces one sculptural object. `design/tea-editorial/ART-DIRECTION.md` keeps the pottery and the spread's placement; its ruled paper and angular type are retired.
- The words are fixed: **Tea.** / [tee] ***noun.*** / a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water. / the ultimate comfort drink.
- The teapot and cup are original: modelled in Blender from a script (`design/tea-editorial/painted-stoneware/blender/teapot_build.py`) after `design/tea-editorial/ceramic-model-sheet.png` and the blue collage, with no stock models, scans or downloaded assets.

## Evidence on Hand

- The background is CSS only (two gradients, `globals.css`). The earlier oak-window photograph (`public/room/oak-window.webp`, no longer requested) and the Blender room, its bakes and previews are kept for comparison and documented in `design/tea-editorial/tea-room/`.
- `public/models/teapot.glb` and its editable source, `design/tea-editorial/painted-stoneware/blender/` (the `.blend`, the build script and clay and glaze previews); `scripts/export-teapot.sh` rebuilds the GLB.
- There are no real members, testimonials or usage figures. The line starts empty; do not invent any.

## Voice

Loud on the artwork, plain in the panels. The page's one statement is the dictionary entry for Tea. The marks themselves carry the rest of the voice. Action labels stay literal and instantly understandable: Add stickers, Tea timer, Join the line, Last five. Panels are warm and clear ("Nobody’s here yet. You could be first." "One timer for the whole party." "The pot’s ready."). The shared timer never implies one visitor owns it. No technical words on screen, no invented people or activity, and nothing that suggests the last five were served. DESIGN.md has the full copy.

## Product Principles

1. The book and the object are the interface. The entry and the sculpture come first, and the book opens when asked for. The entry is loud, but it never covers the sculpture or its parts; the open book is its own layer over the whole screen, and closing it gives the page back exactly as it was.
2. Nothing moves unless the visitor moves it: no idle animation. The lid opens because the visitor chose the pot; a flicked turn coasts to a stop; a page turns and ink crosses to the pot because the visitor asked.
3. Ask for as little as possible, as late as possible: an account only at the moment of joining, publishing or placing, and then straight back to what the visitor was doing.
4. Be honest: one shared line and one shared timer, a real archive, and a plain error when the server is away.
5. Fit the screen through layout, not clipping: the camera has one steady frame that contains a full turn, so the set does not pulse or crop as it moves. Accessibility wins when they conflict.

## Accessibility & Inclusion

- Every part of the object has an equivalent labelled button, usable by keyboard and screen reader, and a still of the pot stands in where 3D can't run. The turntable turns with the arrow keys and Home. Scrolling also turns it: the wheel over the set when the page fits the screen, or the page's own native scroll when it doesn't (never both, never a jump the page made itself, never a scroll inside the book or a panel). Ctrl-wheel and pinch stay zoom.
- Visible focus, 44px hit areas, and a deliberately fat hit volume on the thin spout. The three tea actions sit in one stable row under the set and never move while it turns; hovering or focusing one shows a pin on its part.
- The entry is real, selectable text in reading order; "Tea." is the page's heading, and its font has a metric-matched fallback.
- Form errors are tied to their fields; joining, leaving and a ready timer are announced.
- **Add stickers** is a real button. At every width the book is a modal dialog named "The graffiti book": it takes the focus, keeps Tab and Shift+Tab inside it, makes the page behind inert and gives the focus back to what opened it. Sign-in and a delete confirmation are layers above it. Escape closes whichever layer is on top: the confirmation, then the account card, then the book. Without scripts the book is simply open in the page's flow.
- The book turns with labelled buttons and the arrow keys. Freehand drawing needs a pointer; browsing, choosing and placing any mark does not. Every preview is named by its title and author.
- Reduced motion makes turns instant, removes coasting, panel and book animation, page turns and the ink's flight, turns off scroll- and wheel-to-turn, and shows the lid already open.
- At high zoom or on very short screens the page scrolls rather than hiding controls.
