#!/bin/bash
# local-take.sh <project> <out.mp4> [seconds]: record the opening Ghostty shot on the capture display (avfoundation 1, origin X=1600).
# Needs the `drag` and `mouse` binaries (swiftc -O drag.swift -o drag; same for mouse.swift) in $TOOLS (default: this folder).
set -e
here=$(cd "$(dirname "$0")" && pwd); TOOLS=${TOOLS:-$here}; X=${X:-1600}
GO="$(mktemp -d)/go"
mkdir -p "$(dirname "$2")"
open -na /Applications/Ghostty.app --args --config-default-files=false --config-file="$here/ghostty.conf" -e "$here/local.sh" "$1" "$GO"
sleep 5
pos=$(osascript -e 'tell application "System Events" to tell process "ghostty" to return position of window 1')
px=${pos%%,*}; py=${pos##*, }
"$TOOLS/drag" $((px + 500)) $((py + 12)) $((X + 600)) 300
sleep 1
osascript -e 'tell application "System Events" to tell process "ghostty"
set frontmost to true
set value of attribute "AXFullScreen" of window 1 to true
end tell'
"$TOOLS/mouse" move 700 600 20
sleep 4
ffmpeg -hide_banner -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i 1:none -t "${3:-9}" -c:v h264_videotoolbox -b:v 30M -r 60 "$2" &
ff=$!
sleep 1.5; touch "$GO"
wait $ff
pkill -f "config-file=$here/ghostty.conf" || true   # quit this Ghostty so focus goes back to Devin for the Desktop take
