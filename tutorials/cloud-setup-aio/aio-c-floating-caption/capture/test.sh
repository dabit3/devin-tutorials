#!/usr/bin/env bash
# Run page -> Test with Devin -> the cloud session's report (chat only, side panel hidden). Stops when ./stop exists.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
O=https://app.devin.ai/org/thequantexplorer
RUN=${RUN:?set RUN=csr-s-...}
W() { node web.mjs "$@"; }
osascript -e "tell application \"System Events\" to set frontmost of (first process whose unix id is $(pgrep -f 'MacOS/Google Chrome --user-data-dir=/Users/devin/aio-chrome' | head -1)) to true"
export EVENTS=test_events.log
rm -f "$EVENTS" stop
W eval "localStorage.setItem('workspace-panel-expanded', JSON.stringify('chat'))"   # session opens without the side panel
W nav "$O/customize?tab=cloud-setup&run=$RUN"; W park
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 24M -g 60 test.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
for i in $(seq 20); do [ -s test.mkv ] && break; sleep 0.25; done
W mark rec_start; sleep 3
W click "Test with Devin"; W mark click; W park
while [ ! -e stop ]; do sleep 1; done
W mark end
