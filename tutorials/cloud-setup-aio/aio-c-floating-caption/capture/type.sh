#!/usr/bin/env bash
# Close-up of the command itself: /cloud-setup typed and sent on Devin Desktop Home at UI zoom 5
# (CSS 771x434), recorded at 3840x2160@60. edit/spec.json frames it with a fixed crop around the
# composer, then cuts to take.mkv as the scan starts. Prereqs as take.sh, but zoom 5 and Home open.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
A() { node act.mjs "$@"; }
export EVENTS=type_events.log
rm -f type_events.log
A park 700,90
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 type.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
for i in $(seq 20); do [ -s type.mkv ] && break; sleep 0.25; done; [ -s type.mkv ] || { echo "ffmpeg not recording"; exit 1; }
A mark rec_start; sleep 1.2
A click "Tip:" focus >/dev/null 2>&1 || A click 400,215 focus
sleep 0.4; A type /cloud-setup; sleep 1.0
osascript -e 'tell application "System Events" to key code 36'; A mark pick; sleep 0.8
osascript -e 'tell application "System Events" to key code 36'; A mark sent
sleep 2.5; A mark end
