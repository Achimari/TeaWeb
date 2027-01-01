# TeaWeb | An abstract twilight horizon behind the tea set

Implement a new background and matching light for the live teapot and cup at `/` in `/Users/achimari/Desktop/TeaWeb`. Start with the current working tree. Read `AGENTS.md`, `DESIGN.md`, `PRODUCT.md` and the relevant project skills. This brief supersedes the photographic room direction. Preserve the user's dictionary print, torn-paper composition, painted pottery, full-screen sticker book and four simple buttons.

## Art direction

Imagine the tea set standing on a continuous, softly lit surface at the edge of twilight. An arc of pale blue light curves behind the pot into deep ink blue. The light is warmer toward the handle and cooler toward the cup. Keep the most luminous part of the arc behind the shoulder and spout so the cobalt silhouette reads immediately. The lower surface should be quiet enough for the shadows and buttons to carry the composition.

Use the dark upper field as negative space. Give the viewer a sense of space through the curve and the falloff of the light. Keep the scene free of stars, planets, nebula textures, orbit lines, lens flares, floating objects and extra animation. The teapot is the subject. Keep the paper side clean and bright.

## Visual references and prepared previews

- Study the narrow atmospheric layers and the gradual falloff into darkness in NASA's orbital sunset. Use the curved transition and a restrained version of its colors. [NASA, Sunset from the International Space Station](https://science.nasa.gov/earth/earth-observatory/sunset-from-the-international-space-station-44267/)
- Study the faint light on the shaded side of the Moon. Use this idea for a soft blue return on the ceramic's shadow side so details remain visible. [NASA, Earthshine](https://science.nasa.gov/earth/earth-observatory/earthshine-83782/)
- Look at how a gradual change of tone gives a flat print apparent depth. Keep the light shape broad and legible. [MoMA, James Turrell's Alta from First Light](https://www.moma.org/collection/works/160116)
- Study the relationship of light, sculpture and visitor-controlled rotation. The viewer should be able to read the shape of the object through the entire turn. [AM Digital Studio, MARMO](https://amdigitalstudio.com/en/work/marmo)

Open the current [oak-window scene](design/tea-editorial/tea-room/qa/room-study/after/1440x900-rest.png) and the prepared browser studies at [1440 × 900](design/tea-editorial/tea-room/qa/abstract-study/1440x900.webp), [390 × 844](design/tea-editorial/tea-room/qa/abstract-study/390x844.webp) and [667 × 375](design/tea-editorial/tea-room/qa/abstract-study/667x375.webp). The studies use temporary CSS with the real live set. They demonstrate the background only. The brown foot shadows, long cast shadows and window reflections in them are from the existing renderer and need the lighting pass below. Use the screenshots as references, never as runtime textures.

## 1. Build the background

In `src/app/globals.css`, simplify the current `.room` and `.room::before` treatment. Keep the existing room bounds, clipping, transparent canvas, transparent stills, stacking order and pointer behavior. Replace the oak image and its crop rules with one static field in the same layer. Use a solid fallback and two CSS gradients. The following is the exact starting composition of the three browser previews, with temporary overrides removed.

```css
.room {
  background-color: #607a9c;
}

.room::before {
  content: "";
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 75% 52% at 25% 51%,
      #fff1d2aa, #eddfcf4a 30%, transparent 76%),
    radial-gradient(ellipse 125% 100% at 52% 125%,
      #40557c 22%, #6b85ab 50%, #b4d2ec 78%, #cbe0ed 84%,
      #a5c5e1 86%, #6086b7 89%, #334c7b 93%, #16274b 98%,
      #0b142d 100%);
}
```

- Remove the old photo-specific sizing, position, garden and sill rules. Check all media queries for `--room-h`, `--room-x`, `--room-y`, `--room-wall` and `--room-floor`. Keep the actual layout rules around them. The background must fill the exposed region without requesting `/room/oak-window.webp` or `/models/room.glb`. Keep the earlier art available for comparison.
- The brighter ridge of the second gradient reaches roughly 41% of the room height at its center. Use that as a starting point. At 320 × 568 the study places the upper handle and spout against dark navy. Raise or broaden the lighter transition there. At 1440 × 500 check that the arc still frames both vessels. Tune the ellipse's center and radii with a small number of layout variables where needed.
- Check the physical book, account and tea panels for contrast against the new scene. Preserve the page's vertical desktop tear and both stacked tears. Give the paper edge enough separation from the dark area without a bright outline. Verify the small Sign in control and the cobalt Add stickers button on the darker field, including hover and focus.
- Keep the horizon fixed while the pot turns. Use the same field behind the loading still, live canvas and no-WebGL still. The fallback note adds height, so inspect its effect on the horizon. Keep the peak of the arc near the same part of the pottery when the note appears. Keep scroll, drag, keyboard and reduced motion behavior.

## 2. Make the glaze and shadows belong to the new light

The current `src/lib/teapot-scene.ts` draws a four-pane garden in `casement()` and a textile highlight in `curtain()`, then uses a warm oak bounce in `studio()`. The shadow receiver already fits the turning set. Work from that implementation.

1. Replace the room-specific environment with a simple studio of colored light. Keep the existing PMREM workflow and transparent WebGL canvas. Use a dark blue upper hemisphere, a cool blue return from below and one broad, soft, pale source behind and to the left. Retain the warmer edge near the handle. Build this in linear light and inspect the browser output under the existing tone mapping. Remove the casement and textile imagery and dispose of the corresponding resources. [Three.js PMREMGenerator](https://threejs.org/docs/pages/PMREMGenerator.html)
2. Keep the body deep cobalt and the cyan shapes, yellow lines and sticker art readable. Make the highlights on the lid, handle, spout and tea read as one source. Use a soft elongated reflection rather than a square pane. Check the upright and open lid, a bare pot and a pot with a real sticker at several angles. Preserve the current glaze, foot rings, ink mapping, wet-to-dry behavior and raycast targets.
3. Keep the weight at the feet. Retune `tableShadow()` and `contact()` for a cool surface, starting with a deep blue-gray shadow such as `#172340`. Keep the darkest contact within a few pixels of each foot. Make the distant shadow softer and lighter so it does not dominate the lower half of the scene. The preview's long, straight spout shadow is especially visible behind the buttons. Try a steeper light direction and a faster distance fade. Keep a single directional shadow, with its source aligned to the pale light on the left.
4. If the light direction changes, update the shared `SUN` in `src/lib/framing.ts` and use the same vector for the key, `shadowFloor()` and `shadowFrustum()`. Keep the receiver fitted to the entire sweep, cup and moving lid. Verify no straight cutoff, floating feet or detached shadows. Preserve shadow softness across desktop and coarse-pointer maps.
5. Keep the camera and pottery size established by the current layout. The projected body was 386 CSS px at 1440 × 900, 157 at 390 × 844, 165 at 667 × 375 and 126 at 320 × 568. Use `data-belly` and `data-camera` to verify these, rather than changing the model to suit the background. Preserve on-demand rendering and the current pixel budget. Keep the scene quiet when idle.

## 3. Verify and deliver

- Write focused regression checks before implementation. Update `e2e/room.spec.ts` to test the new field instead of photo landmarks. Keep its camera projection and check that both feet sit on the lighter lower region and that the curve spans the entire room. Verify the background stays fixed through a turn, with the lid open, and during the still-to-live handoff. Update the network and style assertions in `e2e/stoneware.spec.ts` to check the gradients and zero room asset requests. Retain the existing shadow coverage and model checks.
- Compare the current room and new composition in Chromium and WebKit at 1440 × 900, 1100 × 700, 820 × 1180, 390 × 844, 320 × 568, 667 × 375 and 1440 × 500. Check first view, a full turn, lid open, sticker placement, book and panel states, 200% text and no WebGL. Inspect the handle and spout against the dark sky at normal size and as a thumbnail. Check both foot contacts at higher resolution.
- Regenerate the three transparent stills with `scripts/build-still.mjs` after the lighting is final. Check the fallback crop, context loss and visual handoff with `design/tea-editorial/tea-room/qa/ceramic-render/handoff.mjs`. Compare first render and input latency on the same hardware using `design/tea-editorial/tea-room/qa/ceramic-render/capture.mjs`. Confirm that the gradients and lighting introduce no continuous animation or new external requests.
- Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and the relevant Playwright checks on disposable data, including room, stoneware, actions, magazine, motion, composition and book. Preserve signed-in joining, admin-only timer start, Last five for the last completed timer and the current sticker permissions.
- Update the relevant design notes and deliver the local implementation, desktop and mobile before/after screenshots, and a short report of the checks and any remaining visual issues.
