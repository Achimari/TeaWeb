# The Tea Party

One dictionary entry, **Tea.**, set like a framed dictionary print, beside an original 3D cobalt teapot and its cup on a plain off-white page. Add stickers opens a graffiti book. Leaf through the book, draw in it, and put marks on the pot for everyone to see. Scroll or drag to turn the teapot. Three parts of it are doors:

- **The spout** opens the **tea timer**: one timer shared by everyone on the site, started by an admin. Presets (green 2 min, oolong 3, black 4, herbal 5) or a custom time up to an hour.
- **The pot** opens **Join the line**: its lid lifts and tips open as the panel appears. One shared line for everyone. Anyone can see it; taking a place needs an account (sign in or create one on the way, then **Join as {name}**). Your place follows your account to every device, and you can leave.
- **The cup** opens **Last five**: up to five of the most recent people who joined the line while the last finished timer ran, newest first, with that timer's label and when it was ready.

Built with Next.js App Router, TypeScript, three.js, Zod, PostgreSQL, Prisma ORM 7 and Better Auth.

For a hosted release, follow [DEPLOY.md](DEPLOY.md).

## Run locally

You need Node.js 24 (see `.nvmrc`) and PostgreSQL 14 or newer. With Docker, `npm run db:up` starts PostgreSQL 17 on `127.0.0.1:5433` with the credentials in `.env.example`.

```bash
npm install                 # also generates Prisma Client (postinstall: prisma generate)
cp .env.example .env        # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
npm run db:up               # optional: PostgreSQL in Docker
npm run db:migrate          # prisma migrate deploy: creates the tables
npm run dev
```

Open http://localhost:3000. Open a second browser (or a private window) to be a second guest: both see the same line and the same timer, live.

There is no offline or browser-only mode. If the database can't be reached, the page says so plainly and joining and the timer are disabled until it is back.

## The object

- `public/models/teapot.glb` (≈ 199 KB, meshopt-compressed, 40.2k triangles) is exported from Blender. Its editable source is `design/tea-editorial/painted-stoneware/blender/` (`teaweb-teapot.blend` and `teapot_build.py`, which builds every part from the shared profiles); see the README there. `sh scripts/export-teapot.sh` exports the saved `.blend` (`--build` rebuilds it from the script first), then `scripts/optimize-teapot.mjs` compresses it into place. `tests/teapot-model.test.ts` checks the names, the triangle budget, the sticker slots, the cup's clearance and the lid's path.
- Cream and vermilion street-art prints are curved over the model at runtime by `src/lib/teapot-art.ts`: a hand-drawn "tea" tag, a worn "ЧАЙ" stencil, and smaller eyes, numbers, arrows, drips, strokes, and Cyrillic fragments scattered at irregular heights and angles. The body profile lives in `src/lib/body-profile.mjs` so the marks and exported clay share one shape source.
- The script builds one abstract sculpture, in a single satin cobalt glaze lit by broad soft light:
  - a smooth, full, low body whose rim turns over into a finished cream interior with tea inside
  - a separate lid assembly (`Lid`: a domed lid with a skirt that drops inside the opening, a cream-glazed underside, and a cream knob), seated on the rim with a hairline gap
  - one clean tapering spout with a rounded lip
  - one slim oval handle blended into the body as a single continuous cobalt surface, with no overlapping shell at either attachment
  - a round, handleless cup with a cream interior and tea
- The script refuses to build if the handle rises into the lid's path or if the spout or handle could hit the cup as the pot turns.
- Named nodes are the interaction contract: `Spout*` → timer, `Cup*` → Last five, everything else in `Teapot` (body, lid, knob, handle) → line. `HitSpout` and `HitSpoutTip` are invisible, deliberately fat hit volumes, so the thin spout is easy to click from any angle. `SpoutLip`, `KnobTop` and `CupRim` mark where the captions point.

### The lid

- The lid's shape and its single path live in `src/lib/lid.ts`, shared by the model script, the page and the tests. It lifts straight up until the skirt is clear of the opening, then tips back over its far edge and settles to lean on the rim. Closing runs the same path backwards.
- It tips over the edge toward the viewer's back left, chosen at the moment it starts to open but never over the spout or the handle (the hinge stays within 40° of the pot's sides). So the open lid is seen in profile, the interior faces the viewer, and the lid never stands above another part, at any turn of the pot.
- `tests/lid.test.ts` checks every point of the lid along the whole path stays inside the opening below the rim and clear of the handle.
- The motion is a critically damped spring: no bounce, it can be reversed at any moment from wherever it is, and it lands exactly. Switching to another part mid-way closes the lid from where it is. With reduced motion the lid is simply open.

## Type

The entry is set in Source Serif 4 (SIL OFL, licence in `src/app/fonts/`), self-hosted as two Latin files: upright 400 and bold italic 700 (for "noun."), with a metric-matched Times New Roman fallback and serif fallbacks after it. Controls and panels use the system sans. See DESIGN.md.

## Icons

`src/app/icon.svg`, `src/app/favicon.ico` (16, 32, 48px) and `src/app/apple-icon.png` (180px): the teapot as a cream silhouette on a cobalt tile. Next's metadata file conventions add the `<link>` tags.

## Interaction

- **Turn:**
  - Where the page fits the screen (wide), the mouse wheel or trackpad over the set turns the teapot through a full 360°, and nothing scrolls. A short ease smooths coarse wheel notches; large input is speed-limited so one frame cannot jump most of a turn, then motion stops exactly.
  - Dragging or swiping turns it 1:1. Let go while moving and it coasts and slows to a stop; a touch catches it.
  - With the turntable focused, Left/Right turn it in 15° steps and Home faces it forward.
  - With reduced motion (also when changed while the page is open), scroll and wheel no longer turn it; drag and keys turn it instantly and nothing coasts.
- **Framing:** `src/lib/framing.ts` finds a single camera frame that contains the full 360° turn and the fixed cup. The camera stays still during rotation, then refits when the lid, panel or viewport changes. The free area is measured from the book and the artwork's type themselves (tilts included), so neither ever overlaps the pot.
- **Choose a part:** click or tap the part itself (raycast against the model, so it works at every angle and while the lid moves), or use its button in the actions row under the set: **Tea timer**, **Join the line**, **Last five**. The row never moves while the pot turns; hovering or focusing a button shows a pin on its part, hidden while turning or when the part is behind the pot.
- **Panels:** one quiet card at a time, the same size for every part: over the resting book on wide screens, a bottom sheet under the pot otherwise. Focus moves into the panel, and Escape closes it and returns focus to the button that opened it.
- **Fit:** one safe-area-aware grid (formulas in `design/tea-editorial/painted-stoneware/LAYOUT-AND-FORM.md` and DESIGN.md). From 1055px wide and 560px tall the page is one screen with no scrolling; a phone on its side keeps the entry beside the set. Otherwise the entry comes first, then the set with its actions right under it, in the first view on phones, and the page is at least 134svh tall so its own scroll turns the pot visibly, both ways: the distance the page actually scrolls turns it, never a jump the page made itself. Where the page fits, the wheel anywhere over the spread turns it; a fitted touch layout (a phone on its side, a tablet in the wide spread) keeps 144–200px of real travel below the spread for a swipe to turn it.

### The shared tea timer

- There is **one timer for the whole site**, kept in the database (a single row). Only a signed-in admin can start it (`POST /api/timer` answers 401 to guests and 403 to members; the role is read from the database in the start's own transaction, so a revoked admin is refused at once). While it runs, every open page shows the same tea and the same countdown, and anyone can stop it. Everyone else sees "Only an admin can start the timer." in place of the start controls.
- **Races:** a start only succeeds while the timer is idle or finished; if two admins start at once, exactly one wins and the other gets the running timer back ("Someone else put the pot on first"). Every start and stop changes the timer's `version`, and a Stop names the version it saw, so a Stop pressed on a screen that hadn't caught up yet cannot end a newer timer.
- **Clocks:** the deadline is set by the server. Each page measures how far its own clock is from the server's (from the middle of the request) and counts down to the server deadline, so reloads, sleeping tabs and devices with wrong clocks all show the same time. At the deadline everyone sees **Ready** until someone clears it or starts the next pot.
- The Tea timer button shows the time left, or **Ready**, with the panel closed too.

### Last five

- Every start is recorded as a run (`timer_runs`, keyed by the timer's version, in the start's transaction). A stop before the deadline marks the run cancelled; clearing a finished one doesn't.
- A successful join while a run is going (from its start, inclusive, to its deadline, exclusive: the timer is Ready at its deadline) is recorded once per person per run (`timer_run_joins`, unique on run and guest key, which for a member is derived from the account). A duplicate join is not a join, so it adds nothing; a member who rejoins the next day's line in the same run, from any device, is still one person.
- `GET /api/last-five` answers with the most recent run that reached its deadline and wasn't cancelled: its label, start and deadline, and up to five names with join times, newest first (ties by insertion order). Nothing else: no guest keys. A running or cancelled run leaves the previous result; before any run has finished, `run` is null.
- These rows are apart from `queue_entries`, so the midnight rollover, a restart, the next timer or clearing it leave a finished run's result alone. The daily first-five archive (`daily_archive`, `/api/archive`) is still kept.
- An open cup reads it again when its page sees the timer go Ready, once per timer (and once more 1.5 s later if the server's clock hadn't reached the deadline yet).
- Notifications are optional and belong to each device: **Notify me on this device when it’s ready** asks for permission only when pressed, and the choice is remembered on that device only. A notification can only appear while the page is open, possibly in a background tab; there is no push service.

## The graffiti book

- **The marks:** `src/lib/graffiti.ts` holds the rules shared by the page, the API and the tests: what a drawing is, the twenty originals (permanent ids, names, places) and the eight places for members' drawings. `src/lib/graffiti-paint.ts` paints both kinds onto a canvas; the book's previews, the pot's decals and the flight between them all start there.
- **A drawing** is versioned JSON, never an image or SVG: up to 200 strokes and 4,000 points, each x, y and pressure from 0 to 1, with an ink and a line width chosen by number. The API reads at most 96 KB, then checks every value.
- **Reading:** the first page of the book arrives in the HTML. `GET /api/graffiti` returns titles, names and places, newest first, with a cursor; `GET /api/graffiti/ink` returns strokes for the drawings on show. Neither is part of `/api/state`.
- **Publishing** (`POST /api/graffiti`) carries a key made once per drawing, unique per author, so a retry after a lost answer returns the first entry. **Placing** (`PUT /api/graffiti/:id/placement`) returns the place the mark already has, if it has one. Placing, hiding and taking off share one advisory lock, and unique keys allow one place per mark and one mark per place.
- **Live:** committed changes notify `art` on the same channel and event stream as the line and the timer.
- **Members** (`src/lib/server/accounts.ts`): Better Auth with a username and password. Passwords are scrypt hashes (N=16384, r=8, p=5). Sessions are rows in PostgreSQL that end 30 days after sign-in, at sign-out, at the next sign-in on that device, or when the account becomes admin. Better Auth's own HTTP routes are not mounted. It insists on an email, so the server makes up `<username>@members.invalid`, never shown or used.
- **Admins** are checked against the database on every moderation call. DEPLOY.md explains the one-time key for the first one. They can take a mark off the pot (it stays in the book), hide it or put it back, and delete it: `DELETE /api/graffiti/:id`, under the same pot lock as placing, removes its placement and erases its strokes in one transaction, keeping the row only as a tombstone (`deleted_at`), so re-delivering the originals or a late publish retry can't bring it back. Deleting again is a no-op; the commit announces `art`, so every open page drops it.

## The shared line

- **Identity:** `POST /api/queue` needs a member session (same-origin, rate-limited; a guest gets `401 {code: 'signed-out'}`). The request body is ignored: the name is the account's display name and the place is keyed by the account, as `member_id` plus `guest_key = sha256('member:' + id)` (a database check keeps the two in step). No response contains either. Places from before accounts (`member_id` null, keyed by the old `tea_guest` cookie's hash) stay on the roster; the cookie is never issued now and never maps onto an account.
- **One place per member per day:** unique `(member_id, business_date)` and `(guest_key, business_date)` keys enforce it, so a double submit, a retry, a second tab or a second device keeps the first place and name. Joins take a short advisory lock, so the daily capacity (500, `LINE_CAPACITY`) holds even when the last places are raced for. Order is first come, first served by join time, then insertion order.
- **Leaving** uses the caller's own account (or, for a legacy place, their own cookie), never the request body, so nobody can remove someone else. Signing in or out refreshes the page's state, so the badge and panel follow the session.
- **Validation:** display names are 2–24 characters (letters in any script, numbers, spaces and `.-'’_`), with no markup or control characters, checked in the API and again by database constraints. Timer labels come from a fixed list, never free text.
- **Live updates without polling:** every write runs `pg_notify('tea_changes', …)`. Each server process keeps one `LISTEN` connection and streams a bare "changed" event to open pages over Server-Sent Events (`/api/events`); pages then fetch `/api/state` once. So the roster, the total and your place badge on the pot update within a moment of anyone joining or leaving, even with the panel closed. An idle page makes no requests at all; a slow safety-net check runs once a minute, and on returning to the tab.
- **Abuse limits:** joins and leaves (20 per 10 minutes) and timer starts and stops (30 per 10 minutes) are counted per client address in the database, so every server process shares the count. Reads are limited per process.

### Daily archive and reset

- The business day is the calendar date in **Europe/Riga** (`BUSINESS_TIMEZONE`), daylight-saving time included; timestamps are stored in UTC.
- Closing a day archives its first five into `daily_archive` and clears it, in one transaction, under an advisory lock, with a primary key on `(business_date, position)`, so concurrent or repeated runs can neither erase nor duplicate results.
- It runs on a schedule inside the server (every five minutes, from `src/instrumentation.ts`), and at the start of every line read and write, so a missed run changes nothing.
- If fewer than five people joined, only they are archived. A day with nobody shows an honest empty state.

## Database (PostgreSQL + Prisma ORM 7)

- Schema: `prisma/schema.prisma` (the line: `queue_entries`, `daily_archive`, `shared_timer`, `timer_runs`, `timer_run_joins`, `rate_limits`; members: `users`, `sessions`, `accounts`, `verifications`; the book: `artworks`, `placements`, `admin_claims`). Migrations: `prisma/migrations/`; rules Prisma's schema language can't express (CHECK constraints, the timer's single row) are in the migration SQL. CLI configuration: `prisma7.config.ts`.
- Prisma Client is generated into `src/generated/prisma` (not committed) by `npm install` and `npx prisma generate`, and talks to PostgreSQL through the `@prisma/adapter-pg` driver adapter. Versions are pinned: `prisma`, `@prisma/client` and `@prisma/adapter-pg` 7.10.0, `pg` 8.23.1. Two of the Prisma CLI's own dependencies (`mysql2`, `deepmerge-ts`) are pinned through `overrides` to patched releases: `mysql2` 3.25.0, the first release outside GHSA-f763-mv98-7rv9 (≤ 3.24.6), so `npm audit --omit=dev --audit-level=high` passes. Neither is used at runtime: the app talks only to PostgreSQL.
- Commands for this Prisma version:
  - `npx prisma migrate deploy` (`npm run db:migrate`): apply pending migrations. Use this in production.
  - `npx prisma migrate dev --name <change>` (`npm run db:migrate:dev`): after editing the schema, locally only.
  - `npx prisma generate`: regenerate the client.
- All database access is in `src/lib/server/store.ts` (line and timer), `graffiti-store.ts` (book and pot) and `accounts.ts` (members); the API routes are in `src/app/api/`.

### Moving an existing Supabase line

`scripts/import-from-supabase.mjs` copies today's line and the archive from an old Supabase database into the new one. It only reads from Supabase, never changes it, and skips rows that are already there. See DEPLOY.md.

## Checks

```bash
npm test           # timer and clock offset, rotation, lid, framing, business day (DST), validation, request origin, guest tokens, and the store against PostgreSQL
npm run typecheck
npm run lint
npm run build
npm run test:e2e   # browser checks against the production build (needs TEST_DATABASE_URL, like the store tests; run after npm run build)
```

`npm run test:e2e` (Playwright 1.63, Chromium; first time: `npx playwright install chromium`) starts the standalone server on port 3210 and checks, at 1440×900, 390×844 and 320×568: that opening and closing each panel restores the same composition (pins and actions within 2px), through repeated cycles, panel switches, closing mid-transition, a turned pot, a resize while open, and reduced motion; no sideways scrolling; the short-phone timer sheet; panel layouts; the line visible before joining; focus never moved by other people's changes; and, with two isolated browsers, the shared line, the shared timer, a stale stop and the archive date. `e2e/book.spec.ts` covers the book: the first HTML, drawing as a guest and registering with the drawing intact, publishing and placing seen by a second browser, a failed publish retried, the flight interrupted, idle afterwards and repeated without holding GPU memory, reduced motion, no WebGL, phones, and the admin's work. `account.spec.ts` covers the account card (focus, limits, lost answers, sign-out, the admin claim), `recovery.spec.ts` failed and late answers, `motion.spec.ts` page turns, flights and memory, `layout.spec.ts` every size down to 320px and text at 200%, and `stoneware.spec.ts` the grid's formulas at 17 sizes (thresholds included), a safe-area inset, a full turn inside the frame with the lid shut and open, and the still without WebGL.

The browser checks never touch the site's own database. `e2e/server.ts` creates one named `tea_e2e_…` on the server in `TEST_DATABASE_URL`, applies the migrations and drops it when the run ends; `tests/helpers/database.ts` refuses any other name.

`tests/store.test.ts`, `graffiti-store.test.ts` and `auth.test.ts` run against a real PostgreSQL: each creates a throwaway database on the server in `TEST_DATABASE_URL`, applies the Prisma migrations, and drops it afterwards. The first covers two guests seeing one ordered line, duplicate and concurrent joins, the capacity under a race, leaving only your own place, rollover at Riga midnight (including concurrent rollovers), the end of daylight-saving time, an empty day, simultaneous timer starts, a stale stop, Ready at the deadline, and rate limits shared across processes. CI provides PostgreSQL as a service container.

### Startup

The page marks each step of the 3D startup (`tea:capable`, `tea:imported`, `tea:environment`, `tea:model`, `tea:first-render`, then `tea:ready` once that frame is on screen and the still gives way, and `tea:input` at the first turn the visitor makes; see DevTools › Performance). An inline check in `layout.tsx` starts the model download while the HTML parses, and only where WebGL 2 works (three.js renders with WebGL 2 only, and both checks ask for it); without it neither the model nor three.js is fetched, and the still stays with its note in flow beneath it (270 kB in all instead of 546 kB). Opening the page asks for `/api/state` once, when the live stream opens, and reads the book only from the first HTML. Measured on 22 December 2026 (production build, headless Chromium with SwiftShader, three cold loads, median): desktop 1440×900 ready in 2.28 s (was 2.84 s); phone 390×844 with 150 ms RTT, 1.6/0.75 Mbps and 4× CPU ready in 5.66 s (was 6.27 s). Those figures marked `tea:ready` before the first frame; from 23 December it follows `tea:first-render`.

Render scale (23 December 2026, 390×844 at DPR 3, a 200px touch swipe, Chromium on an Apple-silicon GPU): the 2× buffer (710×468) held p50 16.7 ms / p95 18.1 ms per frame through the gesture, the same as the old 1.5× buffer (532×351: 16.7 / 18.4 ms), so the cap is now 2× on every pointer. That is a laptop GPU standing in for a phone: confirm on a physical mid-range Android and iPhone.

## Known limits

- Rate limits are keyed on the first `X-Forwarded-For` address. Behind Caddy (which replaces any client-sent value) that is the real visitor; exposed without such a proxy, the limits could be dodged. The daily capacity still bounds the line.
- Live updates need one long-lived connection per open page (to the Node server) and one `LISTEN` connection per server process (to PostgreSQL). A proxy that buffers responses would delay the events; pages then fall back to the once-a-minute check.
