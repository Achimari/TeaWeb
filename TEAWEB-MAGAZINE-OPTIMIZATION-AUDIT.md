# TeaWeb UI, UX and optimization audit

**December 22, 2026 · Repository `9624cbe` · Live release `0700d70`**

The definition uses an oversized angular display face, the ruled background crowds the composition, and the clipped controls draw attention away from the teapot and cup. The sticker book already has the right basic interaction. The release pipeline is serving an older design because the new build failed its production dependency audit. [Live readiness](https://tea.achimari.top/api/ready) · [Failed deployment](https://github.com/Achimari/TeaWeb/actions/runs/50937150492)

## Audit score

**13/20 on the Impeccable rubric.** The original ceramic objects and the applied stickers give the interface a coherent product identity. The static detector returned zero flags. Browser and source review found ten issues, including one release blocker, six major issues and three smaller fixes.

| Dimension | Score | Evidence |
| --- | ---: | --- |
| Accessibility | 3/4 | Logical names and targets in the tested states, with reduced-motion and modal focus gaps. |
| Performance | 2/4 | Quick first paint and no idle rendering, with slow 3D startup and unnecessary fallback requests. |
| Responsive design | 3/4 | Tested layouts reflow, with primary actions pushed down on short viewports. |
| Theming | 2/4 | Tokens and coherent glaze colors, with ruled backgrounds and clipped shapes out of step with the approved visual direction. |
| Implementation integrity | 3/4 | Coherent object interactions and sticker placement, with gaps in startup behavior and browser assertions. |

## Findings and priorities

| ID | Priority | Finding | Fix and acceptance |
| --- | --- | --- | --- |
| REL-01 | P0 | The release pipeline stopped at `npm audit --omit=dev --audit-level=high`. The lockfile resolves `mysql2` to the overridden `3.24.4`. Production `/api/ready` returns 200 with line, book and accounts advertised and an older commit SHA. | Resolve the production dependency finding and run the existing release gates. Verify the approved deployed SHA from `/api/ready` and smoke-test account and admin behavior against HTTPS on staging. |
| UX-01 | P1 | The definition words and final line break match the reference. The typography diverges. At 1440 × 900 the current `Tea.` heading measures 221 px high. The same angular display face sets the pronunciation and body, and `noun.` has no italic emphasis. | Rebuild as a compact dictionary entry aligned to the reference. Set `Tea.` in a sober classic serif, `[tee]` in upright type, `noun.` in true bold italic, then one thin dark rule and two lines of upright serif body copy with natural wrapping. Keep the text selectable. |
| UX-02 | P1 | Horizontal lines, a red margin, dashed arcs and masthead slashes add competing geometry. Clipped corners on the account button, sticker opener and tea actions make ordinary controls resemble decoration. | Use a flat neutral canvas, natural model lighting and typography for structure. Remove the ruling, margin, orbit marks and ornamental slashes. Use plain button shapes with a small consistent radius and a visible focus ring. Keep cobalt for the ceramics and a clear primary action. |
| UX-03 | P1 | At 320 × 568, Add stickers starts at y=673 and the tea actions at y=737. In 667 × 375 landscape, the scene starts at y=382 and Add stickers at y=630. At 390 × 844 the opener starts at y=724. Important controls arrive late when the viewport gets short. | Reclaim space from the entry and masthead. Bring Add stickers near the sculpture and keep the three named tea actions tightly grouped. Keep the book closed on entry, easy to open, easy to dismiss, and capable of adding a chosen sticker. Preserve normal vertical reflow at high zoom. |
| MOT-01 | P1 | One full native scroll at 390 × 844 travels 20 px and turns the pot by about 5.1°. At 820 × 1180 only 8 px of scroll travel is available, equivalent to about 2.1° with the current mapping. At 1440 × 900 with reduced motion, a 200 px wheel gesture still changed yaw by about 51.4°. | Make native page scroll visibly turn the pot in both directions. Keep a separate wheel path over the scene for a fitted page, and honor reduced motion on both paths. Preserve drag and keyboard rotation, zoom gestures and independent book and panel scrolling. |
| PERF-01 | P1 | The still or title paints promptly. Interacting with the 3D object takes a median 3.29 s on desktop and 6.46 s on the throttled phone profile. The longest observed startup tasks were about 1.7 s on desktop and 1.6 s on the phone profile. | Time import, model fetch and decode, renderer setup, lighting, and the first visible frame. Reduce the measured bottlenecks while keeping the original model and its appearance. Keep the still and functional controls available during initialization. |
| PERF-02 | P1 | With WebGL disabled the fallback still requests the scene chunk and model, about 281 kB combined. The document preloads the model and the component imports the scene before it knows whether the browser can render it. | Gate the expensive path on runtime capability. Preserve a same-size still and accessible sticker and tea controls on the fallback. Record the request list with WebGL enabled and disabled. |
| PERF-03 | P2 | A settled startup issued two `/api/state` GETs and one `/api/graffiti` GET. The page already fetches the book on the server. Artwork events refresh previously loaded pages even while the book is closed. | Remove duplicate startup work where the two paths overlap. Measure the impact of deferring unopened book work while preserving server-rendered fallback, viewer-specific data and live updates. |
| A11Y-01 | P2 | Opening the desktop book retains focus on its opener as intended. Resizing across the wide-to-sheet breakpoint while it is open moves focus to the document body when the background becomes inert. Tab subsequently recovers. | When the book becomes modal, put focus in it if focus is outside. Preserve focus already inside and return focus to the opener on dismiss. Cover resize in a browser test. |
| TEST-01 | P2 | The intended font-loading, upright, weight and selectable text assertions are swallowed by an inline `//` in `e2e/magazine.spec.ts`. The reduced-motion test covers the phone path only. | Make the assertions executable and update them for the approved italic and upright styles. Exercise reduced motion on fitted desktop, visually meaningful phone and tablet rotation, short viewport reach, and breakpoint focus. |

## Design and interaction details

Use the supplied definition print as the typographic reference. Its hierarchy comes from the serif headword, compact pronunciation line, true italic emphasis and fine rule. Set the entry in one left-aligned text measure and align it to a responsive editorial grid. Give the original cobalt teapot and cup the largest visual area on a wide layout. On mobile place the entry first, then the sculpture and its actions. The physical frame in the photo is unnecessary for the web composition. [`TeaParty.tsx`](src/components/TeaParty.tsx#L119) · [`globals.css`](src/app/globals.css#L57)

> Tea.\
> [tee] ***noun.***
>
> a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water.\
> the ultimate comfort drink.

**Add stickers** is the entry point to a working feature. Keep the sequence **Add stickers → choose an artwork → Add to the teapot → On the teapot**. The opened desktop book uses the reading column and leaves the scene available. The phone sheet supports Escape, has a close button and returns focus to the opener. Keep browse and draw available to guests, and preserve the chosen artwork or draft if sign-in is required. The label and placement confirmation are useful context that should remain when ornamental text and shapes are removed. [`TeaParty.tsx`](src/components/TeaParty.tsx#L34) · [`Book.tsx`](src/components/Book.tsx#L164)

Use vertical space and grid tracks to make the parts readable. The tested visible centers of the account, sticker and tea action buttons were clickable, and the primary controls measured at least 44 px high in normal states. No horizontal overflow appeared at 1440 × 900, 1100 × 700, 820 × 1180, 390 × 844, 320 × 568, 667 × 375 or 390 × 844 with 200% root text. At large text sizes, prioritize complete content and normal page scrolling. [`globals.css`](src/app/globals.css#L100) · [WCAG reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)

For motion, the fitted wheel handler needs the reduced-motion and renderer readiness checks already relevant to native scroll. Give trackpad and wheel an appropriately normalized response, apply native user scroll once, and keep page jumps, nested scrollers and browser zoom independent. Test that the pot stays visible during a meaningful turn at typical phone and tablet viewport heights. [`TeapotStage.tsx`](src/components/TeapotStage.tsx#L244) · [`rotation.ts`](src/lib/rotation.ts) · [MDN wheel event](https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event)

### Web references

- Cambridge places the headword, the part of speech and the pronunciation before the definition. This supports a compact entry that reads in a single sequence. The user’s print supplies TeaWeb’s actual typography and wording. [Cambridge Dictionary, Tea](https://dictionary.cambridge.org/us/dictionary/english/tea)
- Loewe’s teapot exhibition gives each vessel room to be read as a sculpture. Use a generous stage and allow the cobalt glaze, cup silhouette and shadows to set the composition. [Loewe Teapots](https://www.loewe.com/apc/en/pd/stories-collection/loewe-teapots.html)
- Smithsonian Voyager pairs an explorable 3D object with visible controls. TeaWeb can use the same principle by keeping the three tea actions and Add stickers understandable even before the visitor turns the model. [Smithsonian Voyager](https://3d.si.edu/how-use-3d-viewer)

## Performance baseline

Three cold runs per profile in Chromium against the local standalone production build and a disposable PostgreSQL database. The phone profile used a 390 × 844 viewport, 150 ms RTT, 1.6 Mbps download, 0.75 Mbps upload and 4× CPU slowdown. Desktop ran at 1440 × 900 without those limits. Scroll and focus were checked separately.

| Metric | Desktop | Throttled phone |
| --- | ---: | ---: |
| Median local LCP | 68 ms, scene still | 668 ms, heading |
| Median scene `ready` | 3,287 ms | 6,458 ms |
| Scene `ready` range | 3,264–3,657 ms | 6,272–6,480 ms |
| Longest sampled task | 1,695 ms | 1,590 ms |
| Observed CLS | 0 | 0 |
| `requestAnimationFrame` calls in a 1.1 s settled idle window | 0 | 0 |

- **Transfer.** About 544 kB including document and response overhead on the sampled cold load, 366 kB of it JavaScript. The async scene chunk accounts for 166 kB transferred and about 657 kB decoded. The model transfers about 115 kB with compression and the still about 17 kB. The model file is 169 kB on disk. A successful no-WebGL fallback still paid for both 3D resources.
- **Startup cost.** A separate three-run software-WebGL probe timed studio environment preparation (PMREM) at 30–45 ms and the first `scene.render` call at 211–231 ms. These are isolated JavaScript intervals. Investigate GPU work submission, shader compilation, model decode, and the rest of the long tasks before attributing the full delay to either measured call. Preserve render-on-demand and the already light still. [`teapot-scene.ts`](src/lib/teapot-scene.ts#L82) · [`TeapotStage.tsx`](src/components/TeapotStage.tsx#L125)
- **Network and server.** Check the two state requests against initial stream connection and reconnect semantics. Use a waterfall and server timings to distinguish the server-rendered book query, the client refresh and live artwork revalidation. Verify first-open latency and that marks still appear for other clients. Preserve per-viewer cache boundaries and full-page no-script browsing. [`page.tsx`](src/app/page.tsx#L5) · [`useTeaState.ts`](src/components/useTeaState.ts#L65) · [`useGraffiti.ts`](src/components/useGraffiti.ts#L33)
- **Fonts.** Three self-hosted Chakra Petch weights transferred about 30 kB combined. The design change is an opportunity to use one efficient serif with the real styles needed and system sans for control text. Verify the active fonts after load and when font requests fail. [`layout.tsx`](src/app/layout.tsx)
- **Verification target.** Aim for at least 25% lower median 3D readiness on the matched phone profile, about 4.85 s, with stable desktop behavior. Compare long tasks and actual interaction response before and after. On no-WebGL startup expect zero scene chunk and GLB requests. Field LCP, INP and CLS require real visits and their 75th percentiles. Local lab LCP and readiness measure different moments. [Web Vitals](https://web.dev/articles/vitals)

## Production and accounts

1. A temporary lockfile-only test bumped the `mysql2` override to `3.25.0`. The same production audit command then reported zero vulnerabilities. The application uses PostgreSQL. `npm explain mysql2 --omit=dev` shows the resolved dependency through Better Auth and Prisma. The audit result establishes a release gate failure and the narrow candidate fix. Reproduce in a clean Node 24 installation and rerun the full build and HTTPS smoke tests. [`package.json`](package.json#L50) · [`deploy.yml`](.github/workflows/deploy.yml#L48) · [Published advisory and fixed version](https://github.com/advisories/GHSA-f763-mv98-7rv9)
2. The public readiness endpoint and account GET show accounts enabled. The original report about registration and admin on production still needs a controlled write-path check. This audit used read-only requests on the public site. Use HTTPS on authorized staging for register, reload, sign out, sign in, and one-time admin claim. Cover an already claimed site and require actual admin visibility for moderation. Validate the public deployed SHA after an authorized release. [`smoke-https.spec.ts`](e2e/smoke-https.spec.ts#L12) · [`DEPLOY.md`](DEPLOY.md#L82) · [Live readiness](https://tea.achimari.top/api/ready)

## Validation and limits

- The local production build and typecheck passed. All 117 unit and integration tests passed. Lint reported zero errors and one existing configuration warning. The local baseline used Node 25.2.1. The repository and CI target Node 24.
- All 30 focused Playwright tests passed across the magazine, book and HTTPS smoke suites on a disposable local database. This included guest sign-up during sticker placement, session persistence on HTTPS and admin claim. The audit ran those three browser suites and the additional manual checks above.
- Automated axe scans of representative desktop and phone page, book, registration and timer states, plus short, enlarged-text and no-WebGL states reported zero WCAG-tagged failures. Some contrast and ARIA checks required manual review. Manual checks confirmed the missing modal focus transfer described above. A WebKit phone emulation could open the book and close it with Escape, returning focus to Add stickers.
- Lab results depend on browser, GPU, and machine. A full real-device pass, load testing and current-version field data remain unmeasured. Use iOS Safari and Android Chrome for final touch, zoom, focus and graphics validation.

The implementation order and acceptance checks are in the [Claude fix prompt](CLAUDE-MAGAZINE-AUDIT-FIX-PROMPT.md).
