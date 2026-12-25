The current image-based room uses [one WebP](../../../../public/room/oak-window.webp) behind the live set (the room study, [room-study/](room-study/): before and after captures at seven sizes in `room-study/before` and `room-study/after`, side-by-side pairs in `room-study/pairs`, the still-to-live handoff in `room-study/handoff`). The live body diameters remain 386, 157 and 165 CSS px. The background is 132,744 bytes, and the transparent stills are 35,248, 11,668 and 10,958 bytes (wide, stacked, short). The browser requests the matching still, the room image and the teapot GLB. Earlier: compare the Blender room with the first photo-based composition at [1440 × 900](photographic/1440.jpg), [390 × 844](photographic/390.jpg) and [667 × 375](photographic/667.jpg). The notes below document the earlier Blender passes.

`capture.mjs` takes the handoff screenshots and numbers at the brief's six sizes. Run it against a local server on a
throwaway database (`e2e/server.ts`): `node design/tea-editorial/tea-room/qa/capture.mjs http://localhost:3210 <dir>`.
Each size gets these screenshots: `1-rest`, `2-turn-0/90/180/270`, `3-book`, `4-lid-open` and `5-no-webgl`. The
numbers go to `numbers.json`.

- `realism-baseline/`: the audit's captures (see `../REALISM-AUDIT.md`).
- `after/`: the first room pass (December 2026), the room and the torn page with the bound book. Its "before" is
  `../../painted-stoneware/qa/blender-rebuild/after/` (the stoneware set on the plain page).
- `reader-after/`: the shared table and full-screen sticker book pass (24 December 2026), from `reader.mjs`. Before:
  `photographic/` (the closed page) and `book-before/` (the inline book and the phone sheet). See the last section.
- `realism-after/`: the realism pass (24 December 2026). The same captures plus two close-ups at rest: `1-foot` (the
  foot ring's contact on the tabletop) and `1-window` (the window's light on the reveal, sill and sash). Before:
  `realism-baseline/` and `after/`.

## First room pass: numbers

These were measured in Chromium with SwiftShader on this Mac, the same conditions as
`painted-stoneware/qa/blender-rebuild/README.md`.

| Size | tea:ready | Buffer | Turn key → frame (5×) |
| --- | ---: | ---: | --- |
| 1440×900 | 5,674 ms | 1081×900 | 208*, 51, 49, 46, 55 ms |
| 1100×700 | 3,400 ms | 776×700 | 41–55 ms |
| 820×1180 (DPR 2) | 3,140 ms | 1640×2524 | 69–186 ms |
| 390×844 (DPR 3) | 2,778 ms | 780×1718 | 44–53 ms |
| 320×568 (DPR 2) | 2,750 ms | 640×1016 | 46–61 ms |
| 667×375 (DPR 3) | 2,909 ms | 990×750 | 41–58 ms |

\* The first key at 1440 includes the first turn's shader warm-up.

- **Baseline (stoneware on the plain page):** tea:ready 6.2–6.7 s at 1440×900 and 3.7–3.8 s on the phone.
- **The tablet:** it draws the largest buffer, 4.1 MP, which is under the 4.2 MP cap and explains its slower keys.

**Bytes (raw):**
- **Models:** `room.glb` is 246,536 bytes and loads in parallel with `teapot.glb` (198,680).
- **Stills:** room-wide 26,616, room-short 8,036 and room-stacked 9,506. They replace `teapot.webp` (24,066 bytes),
  which is now unused.
- **Over the wire:** the browser receives both GLBs compressed: 134,746 for the teapot and 228,839 for the room.

**Browser checks:** magazine, stoneware, book, book-focus, line-account, HTTPS smoke, motion, recovery and audit.
123 of 125 passed in the full run. The two failures were then fixed and pass alone:
- The admin delete confirm overflowed under the next sticker.
- Try again was lost behind an ink request still in flight.

Unit tests: 146 pass.

## Realism pass: numbers

Same conditions (Chromium, SwiftShader, this Mac, a throwaway database). Belly is `data-belly`, the pot's body across
on screen; the cup ratio is `data-cup-ratio`.

| Size | Belly before → after | Brief's target | Cup ratio | tea:ready | Turn key → frame |
| --- | ---: | ---: | ---: | ---: | --- |
| 1440×900 | 339 → 386 px (+14%) | 390–407 | 0.512 | 6,278 ms* | 223†, 48–55 ms |
| 1100×700 | 261 px | | 0.512 | 3,559 ms | 160†, 41–53 ms |
| 820×1180 (DPR 2) | 239 px | | 0.515 | 3,205 ms | 286†, 43–154 ms |
| 390×844 (DPR 3) | 142 → 157 px (+11%) | 156–163 | 0.515 | 2,815 ms | 333†, 46–57 ms |
| 320×568 (DPR 2) | 126 px | | 0.513 | 2,800 ms | 45–51 ms |
| 667×375 (DPR 3) | 135 → 148 px (+10%) | 145–149 | 0.509 | 3,066 ms | 41–57 ms |

\* The first page load after the server starts (`tea:capable` at 2,181 ms against 110–280 ms elsewhere); from
`tea:capable` to ready it is 4.1 s. † The first key includes the first turn's shader warm-up.

- **Desktop is 4px short of 390.** The set reaches past the frame into the room (`--lift`, `--reach-left`,
  `--reach-right`); at 1440×900 it is held by the tear on the left and by the cup's clearance from the screen's edge on
  the right. The cup stands at the closest point that clears the pot's sweep, so there is no more width to take
  without the spout crossing the cup or the cup leaving the screen.
- **The phone's room layer** now ends 36px under the actions, where a second, turned tear returns the paper (it ran
  389px past them before).
- **Bytes (raw):** `room.glb` 267,184 (first pass 246,536; 247,398 over the wire), 2,726 triangles. Stills: wide
  31,170, short 8,986, stacked 10,396 (510×706, was 510×1059).
- **Slow room** (room.glb held back 6 s): the still shows at once at the frame's place and the page is ready when the
  room arrives (11.7 s at 1440×900, 9.6 s at 390×844); no errors. **Failed room** (the request aborted): the set is ready
  without it (4.0 s and 3.5 s), it turns, and `data-room` reads false over the plain shaded field; no errors.
- **The still builder** now captures the canvas through CDP past the viewport's edges. Element screenshots scrolled
  the page to reach a canvas taller than the viewport, which turned the pot and slid the sticky stage under the crop
  (the stacked still had 138px of blank paper on top).

**Browser checks:** all 14 spec files pass: magazine, stoneware, book, book-focus, line-account, HTTPS smoke, motion,
recovery, audit, panels, shared, account, composition and layout (127 + 11 + 49 tests over three runs). Signed-in-only
joining is covered by line-account (a guest is refused on the server, an expired session too); the admin-only timer,
Last five and permanent sticker deletion by audit; Last five's recovery by panels. One test bound changed: with the cup set back, up to a quarter of the frame (at least 56px) may show as tabletop
under the resting set, since the lowest point of the full turn is the handle swinging forward. The full-turn test
still checks that every pose clears the actions and the masthead.

Unit tests: 146 pass. Typecheck clean; lint has only the existing warning in `prisma.config.ts`.

## The shared table and the full-screen sticker book (24 December 2026)

`reader.mjs` takes this pass's captures on a throwaway database:
`node design/tea-editorial/tea-room/qa/reader.mjs http://localhost:3300 <dir>`. At each of the seven sizes it shoots
`1-closed`, `2-reader`, `3-drawing`, `4-mid-turn` (a leaf held at 230ms), `5-placed` (confirmed beside the mark),
`6-see-it-there` (the reader closed, the pot turned to the mark) and `7-back-to-the-mark`; at 1440×900 and 390×844 also
the no-WebGL fallback, reduced motion, 200% text, a long display name and title, and a failed ink request. The
geometry goes to `geometry.json`.

Before and after: [1440 closed](photographic/1440.jpg) → [after](reader-after/1440x900-1-closed.jpg), [1440 open](book-before/1440.jpg) → [after](reader-after/1440x900-2-reader.jpg);
[390 closed](photographic/390.jpg) → [after](reader-after/390x844-1-closed.jpg), [390 open](book-before/390.jpg) → [after](reader-after/390x844-2-reader.jpg);
[667 open](book-before/667.jpg) → [after](reader-after/667x375-2-reader.jpg).

| Size | Book (px) | Centre (px) | Pages shown | Place | First action in view | Belly (px) |
|---|---|---|---|---|---|---|
| 1440×900 | 1120×746 | 720, 450 | 2 | Pages 1–2 of 20 | yes | 386 |
| 1100×700 | 835×556 | 550, 350 | 2 | Pages 1–2 of 20 | yes | 261 |
| 820×1180 | 784×522 | 410, 590 | 2 | Pages 1–2 of 20 | yes | 239 |
| 390×844 | 370×513 | 195, 422 | 1 | Page 1 of 20 | yes | 157 |
| 320×568 | 300×416 | 160, 284 | 1 | Page 1 of 20 | yes | 126 |
| 667×375 | 255×354 | 334, 188 | 1 | Page 1 of 20 | yes | 163 |
| 1440×500 | 717×478 | 720, 250 | 2 | Pages 1–2 of 20 | yes | 208 |

The book is centred to the pixel at every size (the brief allows 8px). Without WebGL and with reduced motion the book
is the same; at 200% text it turns to one page: 458×636 at 1440×900 and 316×438 at 390×844, still centred. The first
spread with the originals is "Tea, no rush" and "Чай, sip slow", pages 1–2 of 20; a phone shows page 1 of 20.

- **667×375 belly is 163px**, against the brief's 148. The slimmer strip gives the short frame back height the old two
  rows of controls took; the frame formula is unchanged.
- **Add stickers at 320×568** is in the strip's second row, one short scroll down. Keeping the pot's size there
  leaves no room for it in a 568px first view.
- **200% text on a phone:** the single page scrolls inside the book to reach its caption and action, and the page
  number at its foot sits over the caption as it scrolls past (`390x844-x-200-reader.jpg`).
- **Without WebGL** there is no See it there: the still can't show marks, so the placement is confirmed beside the
  mark and the focus stays on that confirmation.
- **The stills were not rebuilt:** the ceramic framing and lighting are unchanged; only the room's crop changed.

**Browser checks:** all 16 spec files, 201 tests, on a throwaway database: 200 pass. The one failure is
`account.spec.ts` "claiming the admin key keeps Escape working…", at the step where a mark the admin hides should leave
the other visitor's open book within 5s. It fails the same way at the last commit (3 of 4 runs there, 2 of 3 here), so
it is an existing race in the book's live refresh (`useGraffiti.refresh`), not this pass. Unit tests: 151 pass
(`tests/book-reader.test.ts` adds the reader's size and paging). Typecheck and build clean; lint has only the existing
warning in `prisma.config.ts`.

### Follow-up: Add stickers joins the strip, How it works goes

Add stickers is now the strip's fourth text action, after the three teas (so reading and tab order match what shows),
and the How it works masthead action and its panel are removed. Phones set the four in two even columns; a short
landscape screen keeps them on one line, spread evenly, so the 667×375 belly stays 163px. The painted arrow went with
the old opener. `reader-after/` was captured again after this change; the reader's geometry is unchanged.

**Optimization audit (local production build, 1440×900 and 390×844, with and without WebGL):**

- The room photo (`public/room/`) was never committed, so the live site answered 404 for it: committed with this change.
- The room, the stills and the model were served `max-age=0`, so every visit asked for them again: now an hour fresh,
  then a day served from cache while it checks (`next.config.ts`).
- The room photo, a CSS background and the largest paint on a wide screen, is now preloaded in the first HTML.
- A re-fit of the same size (the fonts settling) no longer reallocates the WebGL drawing buffer.
- Checked and left: three.js and the model load only where WebGL works; the scene draws only on demand; one `/api/state`
  at start; zod (36 kB gzipped) is used by the sign-in and draw forms; CLS is 0 with WebGL and 0.019 without it.

**Browser checks after the follow-up:** 201 tests, 200 pass; the one failure is the same admin/hide live-refresh race.
