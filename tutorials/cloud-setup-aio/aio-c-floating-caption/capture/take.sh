#!/usr/bin/env bash
# The real /cloud-setup pass in Devin Desktop, recorded at 3840x2160@60 on the virtual display.
# Prereqs: ./vd running; Devin Desktop 3.16.16+ started with --remote-debugging-port=9335, full screen
# on the virtual display, UI zoom 3 (CSS 1111x625), sidebar collapsed, Home on a Local session for the
# project folder. ~/.config/devin/config.json: {"version":1,"agent":{"subagent_model":"swe-2-high"},
# "read_config_from":{"cloud":false}} (Blueprint draft; no personal hooks in the chat).
# Waits are driven by the UI; edit.sh trims them. Every action is logged to events.log.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
A() { node act.mjs "$@"; }
TXT='document.body.innerText'
rm -f events.log
A park 1000,120
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 take.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
for i in $(seq 20); do [ -s take.mkv ] && break; sleep 0.25; done; [ -s take.mkv ] || { echo "ffmpeg not recording"; exit 1; }
A mark rec_start; sleep 1
A click "Tip:" focus >/dev/null 2>&1 || A click 600,330 focus
A type /cloud-se; sleep 0.8
osascript -e 'tell application "System Events" to key code 36'; sleep 0.6
osascript -e 'tell application "System Events" to key code 36'; A mark sent
A park 1000,120
A wait "$TXT.includes('Choose what to send.')" cards
A wait "$TXT.includes('Review, then send.')" blueprint_ready; sleep 2.5
A click "Send to Devin Cloud" send_plugins; A park 1000,120
A wait "$TXT.includes('Grouped by the file')" secrets_panel; sleep 1.5
A cbox ".env" pick_secrets; sleep 1.2; A park 1000,120
A click "Send to Devin Cloud" send_secrets; A park 1000,120
A wait "!$TXT.includes('Grouped by the file')" blueprint_panel; sleep 2.5
A click "Send to Devin Cloud" send_blueprint; A park 1000,120
A wait "($TXT.match(/\\bSent\\b/g)||[]).length>=3" all_sent; sleep 4
A mark end
