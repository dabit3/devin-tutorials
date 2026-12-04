#!/bin/bash
# Records the two takes used by edit.py. Before running:
#   - setup-demo.sh ran, Devin Desktop (dark) is open full screen on the 4K virtual display (vdisplay)
#     with --remote-debugging-port=9335, /cloud-setup was sent in a local session on ~/repos/acme-legacy-billing,
#     and the Bundled plugins + Secrets cards were already sent (so the Cloud setup run card shows Sent).
#   - The Memory card is open in the side panel with cs09-test-command.md selected.
# Every click is a real, eased macOS pointer event (mouse.m); nothing is drawn on top of the footage.
set -e
cd "$(dirname "$0")"; RAW=${RAW:-~/cs09raw}; mkdir -p "$RAW"
clang -fobjc-arc -framework Foundation -framework ApplicationServices mouse.m -o /tmp/mouse
stop() { pkill -INT -f avfoundation || true; sleep 2; }

# take2: Send memory -> run card stays Sent -> Open -> per-item results -> Back to Customize > Cloud Setup
/tmp/mouse move 2900 900 0.3
VD=1 ./rec.sh "$RAW/take2.mov" & sleep 2
node go.mjs click "Send to Devin Cloud" 0 0.9; sleep 4
node go.mjs click "Open" 0 1.0; sleep 10
node go.mjs click "Back to cloud setup" 0 1.0; sleep 9
node go.mjs move "thequantexplorer/acme-legacy-billing" 0 1.0; sleep 2.5
stop

# take3: click the run in Customize > Cloud Setup, scroll to show every result
read X Y < <(/tmp/mouse pos)
VD=1 ./rec.sh "$RAW/take3.mov" & sleep 2.5
/tmp/mouse click "$X" "$Y"; sleep 2.5
/tmp/mouse move 2300 700 0.6; sleep 0.3; /tmp/mouse scroll 320 1.0; sleep 2.5
stop
