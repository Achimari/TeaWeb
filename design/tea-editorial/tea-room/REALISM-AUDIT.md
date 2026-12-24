# TeaWeb room realism audit

The current scene has the dimensions of a real room. On screen, its strongest visual cues are a striped tabletop, a green rectangle and large dark shadows. Reframe the existing room so the eye can trace the window recess, the table edge and one believable piece of furniture. Let that window explain the light on the cobalt ceramics.

I reviewed the current local room in Chromium at 1440 × 900, 390 × 844 and 667 × 375, with the graffiti book open and with the still as a fallback. I compared the browser output with the Blender previews and build source. These captures represent the working tree. At the time of review, the public site's release identifier was `13fe16e`, and the audited room asset came from the local candidate. [Desktop](qa/realism-baseline/1440-rest.jpg) · [Phone](qa/realism-baseline/390-rest.jpg) · [Short landscape](qa/realism-baseline/667-rest.jpg) · [Book open](qa/realism-baseline/1440-book.jpg)

## What makes the current scene look artificial

| Priority | What I observed | What to change |
| --- | --- | --- |
| High | The teapot spans 63% of the turntable width at 1440 × 900 and 65% at 390 × 844. That includes the handle and spout. Its silhouette fills just 53% and 43% of the frame height, respectively. The body and lid have less visual weight than the surrounding tabletop suggests. | Increase the apparent body diameter, give the body and lid a quieter backdrop, and use the cup as a smaller counterpoint. Prioritize camera framing and cup placement while preserving ceramic proportions. |
| High | In the browser, the tabletop fills most of the scene and the highlights and shadows amplify broad, repeated orange stripes. The procedural wood stretches two patterns along one axis and uses a constant roughness. | Make the top read as a few joined oak boards. Vary the grain at board scale, resolve the front edge and its end grain, and use restrained pore detail. Keep the table lighter and quieter so cobalt stays the strongest color. |
| High | The window has a sill and recess in the model. In the actual crop, much of the upper frame is outside the viewport, and what remains beyond the frame is a nearly uniform sage panel. The exterior shader supplies a flat emission surface. | Reveal the jamb, sash and sill as separate surfaces. Give the view through the glass depth using soft layers of foliage and sky. Make the room's sun patch trace back to the same visible opening. |
| High | The chair is reduced to a cropped back rail on the right. On phone, the window and chair read as disconnected fragments. The tabletop and bright floor take up more of the view than the architecture. | Pull or turn the chair until its seat meets the back in view, or reveal the table apron and leg where the framing is tight. Show one junction between room surfaces. Let the cabinet stay in soft focus or fall outside the narrower crops. |
| High | The pot has a small, bright lid hotspot and throws an almost opaque silhouette across the control row. The room's direct and bounced light are baked, while the pot has a separate synthetic reflection environment and live shadow. The current sun directions already match. | Tune the room and live pot together. Make contact darkest directly under each foot and cast edges softer farther away. Shape the main ceramic reflection around the window and lift the shadow side with subdued room bounce. Check that the tea surface has a readable rim and reflection at mobile size. |
| Medium | The phone room layer extends 389 CSS px below the actions in the measured viewport. Some of that height is for scroll rotation. Its visible floor becomes an oversized field of light and shadow. | Preserve the rotation travel. Adjust the visible framing or decorative layer so the lower view reads as part of the room and the controls sit on a stable, legible surface. |
| Medium | The desktop split is already readable as torn paper at normal scale. On phone, the tear meets the window close to the top of the crop. In short landscape, the tear almost touches the left edge of the controls. | Preserve the hand-drawn contour and fine fibers. Recheck the window overlap and give the controls and their focus rings clearance. Keep the approved angular dictionary type and the white paper field visually calm. |
| Medium | The book is compact and works beside the room. Open at desktop width, its uniform blue rim and flat rectangular interior still read like a panel holding sticker cards. | Give the book a structural spine, offset cover boards and a visible cream text block. Use a shallow gutter shadow and slight page curvature. Keep the actual artwork and controls flat and legible. |

The room is modeled at 5 cm per Blender unit. The table is 120 × 70 cm, its top is 4 cm thick and sits 75 cm above the floor, and the chair seat is 45 cm high. The desktop camera in the measured setup is approximately 1.01 m above the floor. Start by moving furniture and adjusting the crop around these dimensions. Judge the result at the live page cameras, where the enlarged pot must clear the tear throughout its turn. [Room source and coordinates](README.md)

Measured in the local Chromium build with the pot at rest, lid closed and book closed. Body diameter and silhouette come from the stage's live geometry measurements. All dimensions below are in CSS pixels.

| Browser viewport | Turntable frame | Pot silhouette | Pot body diameter | Cup diameter | Top of controls |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 | 866 × 554 | 548 × 294 | 339 | 197 | y 727 |
| 1100 × 700 | 576 × 369 | 362 × 194 | 224 | 130 | y 534 |
| 820 × 1180 | 556 × 445 | 362 × 193 | 224 | 136 | y 888 |
| 390 × 844 | 355 × 284 | 230 × 123 | 142 | 86 | y 642 |
| 320 × 568 | 288 × 190 | 178 × 95 | 110 | 64 | y 479 |
| 667 × 375 | 401 × 172 | 219 × 119 | 135 | 81 | y 259 |

Use the body diameter to judge the size gain. The full bounds are for checking that the wider spout and handle, open lid and cup stay inside the visible room and clear of controls. The desktop target in the prompt is 390–407 CSS px. The 390 px phone target is 156–163 CSS px. Short landscape has less vertical headroom, so the 667 px target is 145–149 CSS px.

## Real references and what to borrow

| Reference | Detail to study | Application in TeaWeb |
| --- | --- | --- |
| [Guest House No. 16, Norm Architects](https://normcph.com/project/guest-house-no-16/) | The dining room's bay window ties the furniture placement to a garden view. The interior photographs show joined surfaces and subdued differences between painted plaster, trim and wood. | Model one ordinary domestic window and give it enough space in frame to explain the light. Use a restrained wall and trim palette. |
| [Forest Retreat, Norm Architects](https://normcph.com/project/forest-retreat/) | The close-up with the cup, oak block and woven chair shows wood texture scaling across different pieces. Bright daylight changes gradually across the wood and floor. | Use physical grain scale, a clearly joined chair and soft shadow transitions around the teapot. |
| [Sandbjerg Residence, Norm Architects](https://normcph.com/project/sandbjerg-residence/) | The dining room photographs show how window divisions, wall texture and furniture silhouettes establish depth even in a quiet interior. | Keep one recognizable frame, a trim or wall return, and a furniture silhouette where the UI crop can actually show them. |
| [The Rabbit Hole Organic Tea Bar, Matt Woods Design](https://www.archdaily.com/780223/the-rabbit-hole-matt-woods-design) | Dave Wheeler's photographs show ceramic objects, reclaimed oak and real daylight in a tea venue. | Keep the material relationship between tea ware and wood. Adapt it to a smaller home interior. |
| [Oak Wood Planks, Poly Haven](https://polyhaven.com/a/oak_wood_planks) | A CC0 scanned 1.2 m wood sample with separate diffuse, roughness and normal data. | Use it to calibrate grain and board width. If used in Blender, bake only the required appearance into the exported room textures. |
| [Basic Book Repair for Libraries, South Central Kansas Library System](https://www.ebrpl.com/wp-content/uploads/2025/04/Basic-Book-Repair-for-Libraries__South-Central-Kansas-Library-System-__13p.pdf#page=6) | The construction diagrams identify the text block, spine, hinge and the cover that projects past the pages. | Build the graffiti book's silhouette from these edges. Keep cloth and paper texture secondary to the sticker artwork. |

## Implementation priorities

1. Compare neutral clay previews from the same three camera crops. Approve the actual table contact, chair silhouette, window jamb and sill before working on grain or lighting.
2. Tune one window, its sun patch, soft fill and the pot's reflection together. Compare a matched Blender viewport and browser capture before choosing any exposure change. If the production atlas remains display-referred, keep its display transform out of the runtime material and state how the pot is tone mapped alongside it. [Blender color management](https://docs.blender.org/manual/en/4.5/render/color_management.html)
3. Keep the room inexpensive. Today's room is 246,536 bytes and 2,446 triangles. The separate pot asset is 198,680 bytes. The responsive stills are about 27 kB, 8 kB and 10 kB. Use those as measured baselines and compare repeated page-ready and first-frame timings on the same device profile. The room and pot currently load together before the first live frame, so check the still on a slow load and when the room request fails. [Room budget and export](README.md)
4. Evaluate the live page with the book closed and open, and during a full pot turn. The room should stay still, the pot and cup should read first, and the paper edge should never intersect the definition, the ceramics or a control.

[Copy-paste Claude implementation prompt](../../../CLAUDE-TEA-ROOM-REALISM-PROMPT.md)
