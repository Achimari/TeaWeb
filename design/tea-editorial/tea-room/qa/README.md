# Tea room QA

`capture.mjs` takes the handoff screenshots and numbers at the brief's six sizes. Run it against a local server on a
throwaway database (`e2e/server.ts`): `node design/tea-editorial/tea-room/qa/capture.mjs http://localhost:3210 <dir>`.
Each size gets these screenshots: `1-rest`, `2-turn-0/90/180/270`, `3-book`, `4-lid-open` and `5-no-webgl`. The
numbers go to `numbers.json`.

- `realism-baseline/`: the audit's captures (see `../REALISM-AUDIT.md`).
- `after/`: the first room pass (December 2026), the room and the torn page with the bound book. Its "before" is
  `../../painted-stoneware/qa/blender-rebuild/after/` (the stoneware set on the plain page).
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
