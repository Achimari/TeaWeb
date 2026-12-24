#!/bin/sh
# Rebuilds public/models/teapot.glb from the Blender source. Needs Blender 5.3 (BLENDER, default: the macOS app) and Node 24.
#   sh scripts/export-teapot.sh            export the saved .blend as it is
#   sh scripts/export-teapot.sh --build    rebuild every part from teapot_build.py first (and save the .blend)
# Afterwards: npm test (tests/teapot-model.test.ts), the stoneware browser checks, and scripts/build-still.mjs.
set -e
cd "$(dirname "$0")/.."
DIR=design/tea-editorial/painted-stoneware/blender
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
RAW=${TMPDIR:-/tmp}/teaweb-teapot-raw.glb
node --experimental-strip-types scripts/teapot-profiles.mjs
if [ "$1" = "--build" ]; then
  "$BLENDER" -b "$DIR/teaweb-teapot.blend" --python "$DIR/teapot_build.py" -- --build --save "$DIR/teaweb-teapot.blend" --export "$RAW"
else
  "$BLENDER" -b "$DIR/teaweb-teapot.blend" --python "$DIR/teapot_build.py" -- --export "$RAW"
fi
node scripts/optimize-teapot.mjs "$RAW" public/models/teapot.glb
