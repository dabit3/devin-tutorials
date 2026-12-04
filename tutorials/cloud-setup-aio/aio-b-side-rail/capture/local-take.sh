#!/bin/bash
# local-take.sh <project> <out.mp4> [seconds]: record the opening Ghostty shot on the capture display (avfoundation device $SCREEN, default 1; list with `ffmpeg -f avfoundation -list_devices true -i ""`; CG origin X=1600).
# Needs the `mouse` binary (swiftc -O mouse.swift -o mouse) in $TOOLS (default: this folder).
set -e
here=$(cd "$(dirname "$0")" && pwd); TOOLS=${TOOLS:-$here}; X=${X:-1600}
GO="$(mktemp -d)/go"
mkdir -p "$(dirname "$2")"
open -na /Applications/Ghostty.app --args --config-default-files=false --config-file="$here/ghostty.conf" -e "$here/local.sh" "$1" "$GO"
sleep 5
osascript -e "tell application \"System Events\" to tell process \"ghostty\" to set position of window 1 to {$((X + 100)), 100}"
sleep 1
for i in 1 2 3; do
  osascript -e 'tell application "System Events" to tell process "ghostty"
set frontmost to true
set value of attribute "AXFullScreen" of window 1 to true
end tell' 2>/dev/null && break; sleep 1
done
"$TOOLS/mouse" move 700 600 20
sleep 4
ffmpeg -hide_banner -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "${SCREEN:-1}:none" -t "${3:-11}" -c:v h264_videotoolbox -b:v 30M -r 60 "$2" &
ff=$!
sleep 1.5; touch "$GO"
wait $ff
osascript -e 'tell application "Ghostty" to quit' || true
