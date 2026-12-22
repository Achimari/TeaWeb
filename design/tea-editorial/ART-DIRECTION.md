# The Tea Party editorial concept

## Current direction: the framed Tea. print (December 2026)

The user's framed **Tea.** dictionary print replaces this document's typography, paper and marks; the rest (the pottery, the spread's placement, the sticker flow, scroll and rotation) still applies. Set the entry as the print does: **Tea.** in a compact, quiet serif with visible serifs; "[tee]" upright with "***noun.***" in true bold italic; one fine dark rule under that line; the definition in a readable upright serif, its second sentence on a new line. Keep it flat: real text, no effects. The page is plain white or a barely warm off-white with dark type; drop the ruled paper, the red margin, the pencil orbit and the masthead's pen strokes, and let spacing, the grid and the pottery's own shadows compose it, with the sculpture as the first focus. Controls are ordinary rectangles with one modest radius. The physical frame in the photo is not part of the web page. DESIGN.md records the implemented values (Source Serif 4, `#fbfaf7`).

The sections below are the original direction, kept for context.

A digital art magazine opened to a dictionary entry. **TEA** and its definition use strict, upright lettering with cut corners. A sculptural cobalt teapot and a smaller cup carry the scene. The **Add stickers** button next to the teapot opens the graffiti book, where visitors choose artwork and apply it to the pot.

Paper Power's splash image supplies the paper grain, pale horizontal rules, muted red margin and coloured pencil gestures. The splash in the Desktop export matches the editable `assets/brand/splash.png` in the Paper Power project. The teapot, cup and page composition are original TeaWeb concepts.

## Starter assets

| File | Purpose |
| --- | --- |
| [magazine-desktop-angular.png](magazine-desktop-angular.png) | Wide composition with cut-corner type, a dictionary column and an explicit Add stickers action beside the ceramic set. |
| [magazine-mobile-angular.png](magazine-mobile-angular.png) | Portrait composition with the same typography and a visible Add stickers button directly after the ceramic set. |
| [ceramic-model-sheet.png](ceramic-model-sheet.png) | Profile and three-quarter views of the teapot and cup. Use this for the intended silhouette, surface and proportions. |
| [ceramic-study.glb](ceramic-study.glb) | Editable-model study exported from the script below. The broad cobalt body, ribbon loop, separate lid and flared cup can be inspected from any angle in a GLB viewer. |
| [ceramic-study-preview.webp](ceramic-study-preview.webp) | A browser render of the actual draft geometry. |
| [build-ceramic-study.mjs](build-ceramic-study.mjs) | Rebuilds the draft GLB with `node design/tea-editorial/build-ceramic-study.mjs` from the TeaWeb root. |

The images are art direction for editable HTML, CSS and geometry. Use the approved definition below in place of the sample text in the images. The 195 kB GLB has about 40,300 triangles and was loaded and rendered at two angles in Chromium. The final model still needs continuous handle and spout joins, interactive hit volumes, the scene's decal fit, and finer glaze lighting and grain.

## Tea copy

**Tea.**

[tee] noun.

a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water.\
the ultimate comfort drink.

Transcribed from the user's approved reference. Keep the two sentences together, with the second beginning on a new line. A thin rule between the pronunciation and the body gives the entry its dictionary structure. (Superseded: set it as the framed print does, above.)

## Typography and placement

- **Display and definition.** (Superseded by the framed print, above.) Start with Chakra Petch Bold for the large headword and Chakra Petch Regular or Medium for the definition, pronunciation and noun label. Use upright, chamfered glyphs throughout the entry and keep the approved casing and punctuation. [Chakra Petch specimen](https://fonts.google.com/specimen/Chakra%2BPetch)
- **Grid.** Start with 12, 8 and 4 equal tracks for wide, tablet and phone layouts. Use `edge = clamp(16px, 5vw, 88px)`, `gap = clamp(12px, 1.8vw, 28px)` and a centered content width capped around `1440px`. For `N` tracks, derive `track = (contentWidth - (N - 1) × gap) / N`. The start of track `k` is `(k - 1) × (track + gap)` inside the content box. Let CSS Grid express that geometry and use an 8 px spacing rhythm for rows. Tune the values to the rendered text and sculpture.
- **Wide.** Let the headword extend from the left over about five tracks. Set the full short definition in the left column. Start the sculpture region around column five, with the cup in its lower-right quadrant. Place **Add stickers** at the lower edge of the stage or beside the teapot so its purpose is obvious.
- **Tablet.** Give the headword and pronunciation the top row. Use a split below it while the scene and definition fit their useful measures. When space tightens, run the definition first, then the stage and actions.
- **Phone.** Masthead, oversized `Tea.`, pronunciation, full short definition, sculpture, **Add stickers**, then the three tea actions. At 390×844, make the sticker action and the tea controls easy to reach. At 320 px or with enlarged text, retain the reading order and allow vertical scroll.
- **Colour and marks.** (Superseded: a plain neutral page, no ruling or marks.) Begin with paper `#f1e8d8`, ink `#18181c`, editorial cobalt `#263b84` and a subdued warm-red rule `#a55a50`. Carry the notebook rhythm through a few faint lines. Use pen marks on empty paper, and set interactive labels in upright type with a visible focus treatment.

## Sticker flow

Treat the graffiti book as the sticker picker. **Add stickers** opens the current book directly on its existing page of artwork. Each available mark has **Add to the teapot**. When placement is confirmed, show **On the teapot** and offer the existing route to see it in the scene. Browse and Draw remain available inside the book. Sign-in, if required for a write, returns to the selected sticker and resumes the intended action once. Keep the existing close, reopen, draft and moderation behavior.

## Scroll and rotation

The teapot turns around its vertical axis as the visitor scrolls. Scroll back to turn it the other way. On a stage that fits in the viewport, keep wheel and trackpad rotation over the object. On a scrollable page, let the page move naturally and use the actual scroll movement while the stage is visible to drive the turn. The cup stays beside the pot. Keep drag and keyboard rotation available, and give reduced-motion users those explicit controls in place of scroll-driven animation.

## Image generation set

Generated with the built-in ImageGen tool. The angular desktop and phone studies revise the earlier Paper Power-inspired compositions. The ceramic sheet defines the pot, cup and materials across views.

- **Desktop magazine.** Compose a landscape study on warm ruled paper. Set the dictionary entry in strict upright cut-corner type. Place the ceramic set on the right and a visible **Add stickers** button beside it.
- **Phone magazine.** Reflow the same angular typography and exact ceramic set into a portrait four-track feature. Put **Add stickers** directly below the pot, with the three tea actions nearby.
- **Ceramic model sheet.** Show the same squat cobalt pot in side and raised three-quarter views and the matching flared cup at two angles on a neutral background. Make the ribbon loop, hollow spout, separate disc lid, cream pebble knob, cup foot, ivory inner wall and amber tea easy to inspect. Use consistent proportions, no labels and no surrounding page art.
