#!/usr/bin/env bash
# After take.sh: a 5 s hold on Devin Desktop once every Cloud Setup card reads Sent, with the empty side panel hidden
# so only the session shows (edit/lift.sh takes its last frame).
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
node act.mjs wait "(document.body.innerText.match(/\\nSent\\n/g)||[]).length>=3" all_sent
node act.mjs click "Hide tabs panel" >/dev/null 2>&1 || true; sleep 1.5
node act.mjs park 1000,120
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -t 5 -c:v h264_videotoolbox -b:v 45M -g 60 sent.mkv
