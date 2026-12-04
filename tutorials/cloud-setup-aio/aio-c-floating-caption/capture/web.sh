#!/usr/bin/env bash
# Devin Cloud shots: run page, plugin detail, secrets, Blueprint steps. One recording, cut later from web_events.log.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
O=https://app.devin.ai/org/thequantexplorer
RUN=${RUN:?set RUN=csr-s-...}
W() { node web.mjs "$@"; }
front() { osascript -e "tell application \"System Events\" to set frontmost of (first process whose unix id is $(pgrep -f 'MacOS/Google Chrome --user-data-dir=/Users/devin/aio-chrome' | head -1)) to true"; }
rm -f web_events.log
front; W nav "$O/customize?tab=cloud-setup&run=$RUN"; W park
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 web.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
for i in $(seq 20); do [ -s web.mkv ] && break; sleep 0.25; done
W mark rec_start; sleep 1
W mark run; sleep 4.5
W nav "$O/customize?tab=plugins"; W click 851,121; sleep 0.6; W type acme-status-page; sleep 1.5; W park
W mark plugin_list; sleep 2
W click 254,231; sleep 2.5; W park
W mark plugin; sleep 5
W nav "$O/settings/secrets?tab=personal&q=EN"
W scroll 300; sleep 1; W scroll 300; W park
W mark secrets; sleep 4.5
W nav "$O/settings/environment/blueprints/thequantexplorer/acme-status-page"; W scroll 345; sleep 1.5; W scroll 345; sleep 0.5; W park
W mark blueprint; sleep 5
W mark end
