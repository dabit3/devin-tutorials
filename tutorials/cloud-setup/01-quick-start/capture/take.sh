#!/usr/bin/env bash
# The real Devin Desktop takes of the quick start (take.mkv, then take_b.mkv from the Blueprint step), dark theme, recorded at 3840x2160@60.
# Prereqs: virtual-display running (clang -fobjc-arc -framework Foundation -framework CoreGraphics
# virtual-display.m -o vd && ./vd &), Devin Desktop started with --remote-debugging-port=9335 and
# full screen on that display, sidebar hidden, Home open on a Local session for the project folder (~/repos/cs01f-ledger).
# UI zoom: "window.zoomLevel": 2 in ~/Library/Application Support/Devin/User/settings.json (CSS viewport
# ~1333x750), so text reads at full frame. ~/.config/devin/config.json: {"version":1,"agent":
# {"subagent_model":"swe-2-high"},"read_config_from":{"cloud":false}} (Blueprint draft; no personal hooks).
# Clicks move the real cursor (./mouse, from mouse.m: clang -framework CoreGraphics -framework
# CoreFoundation mouse.m -o mouse; needs Accessibility) and ffmpeg records it.
# Waits between steps are long on purpose; edit.py cuts them out. Run local.sh first, then web.sh and test.sh.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}   # avfoundation index of the virtual display (ffmpeg -f avfoundation -list_devices true -i "")
rm -f events.log
osascript -e 'tell application "Devin" to activate'; sleep 1
node act.mjs click 26,62; sleep 3; node act.mjs click 997,320; sleep 1   # Home, Local
node act.mjs park 1300,700
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 1 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 take.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 0.3; node act.mjs mark rec_start; sleep 2.5
node act.mjs click Prompt focus; sleep 0.6
node act.mjs type /cloud-setup; sleep 1.2
node act.mjs click 1006,446 send; node act.mjs park 1300,160; sleep 130          # scan + Blueprint draft
node act.mjs mark plugins; sleep 3                                               # all plugins start selected
node act.mjs click "Send to Devin Cloud" send_plugins; sleep 4; node act.mjs park 1100,420; sleep 20
node act.mjs mark secrets; sleep 2
for y in 260 316; do node act.mjs click 786,$y secret; sleep 1.2; done            # the two .env secrets (fake values)
sleep 1.5; node act.mjs click "Send to Devin Cloud" send_secrets; sleep 4; node act.mjs park 1100,420; sleep 20
kill -INT $FF; wait $FF || true                                                  # Blueprint step: its own take
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 1 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 take_b.mkv & FF=$!
sleep 0.3; node act.mjs mark blueprint; sleep 3
node act.mjs click "Send to Devin Cloud" send_blueprint; sleep 4; node act.mjs park 1100,420; sleep 10
node act.mjs mark end_hold; sleep 4
