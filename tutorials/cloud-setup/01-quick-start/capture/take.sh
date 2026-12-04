#!/usr/bin/env bash
# One real take of the quick start in Devin Desktop (dark theme), recorded at 3840x2160@60.
# Prereqs: virtual-display running (clang -fobjc-arc -framework Foundation -framework CoreGraphics
# virtual-display.m -o vd && ./vd &), Devin Desktop started with --remote-debugging-port=9335 and
# full screen on that display, sidebar hidden, Home open on a Local session for the project folder.
# UI zoom: "window.zoomLevel": 2 in ~/Library/Application Support/Devin/User/settings.json (CSS viewport
# ~1333x750), so text reads at full frame. ~/.config/devin/config.json: {"version":1,"agent":
# {"subagent_model":"swe-2-high"},"read_config_from":{"cloud":false}} (Blueprint draft; no personal hooks).
# Waits between steps are long on purpose; edit.py cuts them out. Run web.sh next for the web app part.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}   # avfoundation index of the virtual display (ffmpeg -f avfoundation -list_devices true -i "")
rm -f events.log
node act.mjs park 1300,700
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 take.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 0.3; node act.mjs mark rec_start; sleep 2.5
node act.mjs click Prompt focus; sleep 0.6
node act.mjs type /cloud-setup; sleep 1.2
node act.mjs click 1006,446 send; node act.mjs park 1300,160; sleep 48
node act.mjs click "Send to Devin Cloud" send_plugins; node act.mjs park; sleep 22
for y in 261 317 425; do node act.mjs click 786,$y secret; sleep 0.45; done      # .env + ~/.claude secrets (fake values)
node act.mjs park; sleep 1.2; node act.mjs click "Send to Devin Cloud" send_secrets; node act.mjs park; sleep 20
for y in 239 295; do node act.mjs click 786,$y memory; sleep 0.45; done           # cs01-test-command.md + MEMORY.md note
node act.mjs park; sleep 1.2; node act.mjs click "Send to Devin Cloud" send_memory; node act.mjs park; sleep 14
node act.mjs click "Send to Devin Cloud" send_blueprint; node act.mjs park; sleep 12
node act.mjs mark end_hold; sleep 3
