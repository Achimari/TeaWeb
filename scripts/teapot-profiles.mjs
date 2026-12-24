// The shared shape numbers the Blender build reads: the body profile the stickers bend around (src/lib/body-profile.mjs)
// and the lid the page lifts (src/lib/lid.ts). Blender authors everything else. Writes
// design/tea-editorial/painted-stoneware/blender/profiles.json; scripts/export-teapot.sh runs it first.
import { writeFileSync } from 'node:fs';
import { BODY_PROFILE, RIM_Y } from '../src/lib/body-profile.mjs';
import { HANDLE_REACH, KNOB_PROFILE, LID_HINGE, LID_PROFILE, OPENING_R } from '../src/lib/lid.ts';

const out = 'design/tea-editorial/painted-stoneware/blender/profiles.json';
writeFileSync(out, `${JSON.stringify({ BODY_PROFILE, RIM_Y, LID_PROFILE, KNOB_PROFILE, OPENING_R, HANDLE_REACH, LID_HINGE }, null, 1)}\n`);
console.log(out);
