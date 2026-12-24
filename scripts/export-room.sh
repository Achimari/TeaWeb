#!/bin/sh
# Rebuilds public/models/room.glb from the tea room's Blender source. Needs Blender 5.3 (BLENDER, default: the macOS app)
# and Node 24. See design/tea-editorial/tea-room/README.md.
#   sh scripts/export-room.sh            export the saved .blend and its saved bakes as they are
#   sh scripts/export-room.sh --bake     bake both textures again first (Cycles, a few minutes), and save the .blend
#   sh scripts/export-room.sh --build    rebuild the room from room_build.py, bake, and save the .blend
# Afterwards: npm test (tests/room-model.test.ts), the stoneware browser checks, and scripts/build-still.mjs.
set -e
cd "$(dirname "$0")/.."
DIR=design/tea-editorial/tea-room
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
RAW=${TMPDIR:-/tmp}/teaweb-room-raw.glb
case "$1" in
  --build) "$BLENDER" -b "$DIR/teaweb-tea-room.blend" --python "$DIR/room_build.py" -- --build --bake --save "$DIR/teaweb-tea-room.blend" --export "$RAW" ;;
  --bake)  "$BLENDER" -b "$DIR/teaweb-tea-room.blend" --python "$DIR/room_build.py" -- --bake --save "$DIR/teaweb-tea-room.blend" --export "$RAW" ;;
  *)       "$BLENDER" -b "$DIR/teaweb-tea-room.blend" --python "$DIR/room_build.py" -- --export "$RAW" ;;
esac
node scripts/optimize-room.mjs "$RAW" public/models/room.glb
